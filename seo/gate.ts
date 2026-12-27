import { estimate } from '@/lib/estimate';
import type { Answers } from '@/data/services';
import type { Range } from '@/data/pricing';
import evidence from './data/evidence.json';
import approved from './data/approved.json';

export interface Claim {
  id: string;
  topic: string;
  subject: string;
  statement: string;
  low: number | null;
  high: number | null;
  unit: string;
  url: string;
  publisher: string;
  scope: 'suburb' | 'auckland' | 'nz';
  gst: 'incl' | 'excl' | 'unstated' | 'na';
  pageDate: string;
  /** The checker's word, or a person's after a manual review. Only "pass" can reach a page. */
  status: 'pass' | 'manual_review' | 'reject';
  reason: string;
}

/** A kind of job with a price: `key` is the topic its sources are filed under. */
export interface Job {
  key: string;
  label: string;
  /** Answers for the quote tool, so the page and the tool can never show two prices. */
  answers?: Answers;
  range?: Range;
  unit?: string;
}

export interface PricedJob extends Job {
  price: Range;
  sources: Claim[];
  /** Companies whose own price overlaps ours. */
  backers: number;
}

const claims = evidence.claims as Claim[];
const GST = 1.15;
/** Two companies have to back a price before we print it. */
const ENOUGH = 2;

/** A checked fact, or a stop: a page can't use one that didn't pass. */
export function fact(id: string): Claim {
  const c = claims.find((x) => x.id === id);
  if (c?.status !== 'pass') throw new Error(`${id} is ${c?.status ?? 'missing'}: it can't go on a page`);
  return c;
}

/** Checked facts about one suburb. */
export const factsFor = (suburb: string) => claims.filter((c) => c.topic === suburb && c.status === 'pass');

/** Sister companies that quote each other's figures count once. */
const owner = (c: Claim) => (c.publisher.startsWith('Superior ') ? 'Superior' : c.publisher);

/** The price the quote tool gives, with every checked source for that job, also the ones that disagree with us. */
export function priced(job: Job): PricedJob {
  const price = job.range ?? estimate(String(job.answers!.category), job.answers!)!.range;
  const sources = claims.filter((c) => c.topic === job.key && c.status === 'pass' && c.low !== null && c.high !== null);
  const agree = sources.filter((c) => {
    const times = c.gst === 'excl' ? GST : 1;
    return c.low! * times <= price[1] && c.high! * times >= price[0];
  });
  return { ...job, price, sources, backers: new Set(agree.map(owner)).size };
}

export const backed = (job: PricedJob) => job.backers >= ENOUGH;

export interface Verdict {
  /** In Google: enough data, and the owner said yes to this page. */
  index: boolean;
  why: string[];
}

export function judge(url: string, jobs: PricedJob[], suburbFacts: number, homes: number | null): Verdict {
  const why: string[] = [];
  const good = jobs.filter(backed).length;
  if (good < 2) why.push(`only ${good} prices with ${ENOUGH} checked sources, 2 needed`);
  if (homes === null) why.push('no census numbers');
  if (!suburbFacts) why.push('no checked fact about this suburb');
  if (!(approved as string[]).includes(url)) why.push('not approved by the owner yet');
  return { index: !why.length, why };
}
