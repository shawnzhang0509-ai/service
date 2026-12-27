import { EMAIL } from '@/data/site';
import type { PricedJob } from './gate';
import { money, trades } from './trades';
import type { Note, Suburb } from './trades';

export const SITE = 'https://www.nztradehub.com';

export interface PageData {
  url: string;
  trade: string;
  suburb: string;
  home: Suburb;
  jobs: PricedJob[];
  notes: Note[];
  /** "27 December 2026" */
  updated: string;
  index: boolean;
  css: string;
  /** Pages that exist, to link to. */
  others: { url: string; label: string }[];
  near: { url: string; label: string }[];
}

export const titleOf = (p: PageData) => `${trades[p.trade].cost} in ${p.home.name}, Auckland (${p.updated.slice(-4)})`;

/** Google cuts it at about 160 characters. */
export function descriptionOf(p: PageData) {
  const [job] = p.jobs;
  return `${trades[p.trade].cost} in ${p.home.name}: ${job.label.toLowerCase()} about ${money(job.price)}${job.unit ? ` ${job.unit}` : ''} including GST. See what changes the price and get a free estimate.`;
}

export function structured(p: PageData) {
  const t = trades[p.trade];
  const us = { '@type': 'Organization', '@id': `${SITE}/#us`, name: 'NZ Trade Hub', url: `${SITE}/`, email: EMAIL, logo: `${SITE}/apple-touch-icon.png` };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      us,
      {
        '@type': 'Service',
        name: `Free ${t.name} price estimate in ${p.home.name}`,
        serviceType: t.name,
        url: `${SITE}/${p.url}`,
        provider: { '@id': us['@id'] },
        areaServed: { '@type': 'Place', name: `${p.home.name}, Auckland, New Zealand` },
      },
      {
        '@type': 'FAQPage',
        mainEntity: t.faq(p.home).map((f) => ({ '@type': 'Question', name: f.head, acceptedAnswer: { '@type': 'Answer', text: f.text } })),
      },
    ],
  };
}
