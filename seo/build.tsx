/**
 * Writes the price pages and the sitemap into dist, after vite build. Same data in, same pages out: no AI here.
 *   npm run pages
 */
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import evidence from './data/evidence.json';
import pages from './data/pages.json';
import suburbs from './data/suburbs.json';
import { backed, factsFor, judge, priced } from './gate';
import { local } from './local';
import Page, { Main } from './Page';
import { SITE } from './page-data';
import type { PageData } from './page-data';
import { trades } from './trades';
import type { Suburb } from './trades';

/** Two pages for the same job that share more of their text than this are one page to Google. */
const TOO_ALIKE = 0.8;
/** The pages of the site itself. */
const SITE_PAGES = ['/', '/home', '/provider', '/privacy'];

const all = suburbs.suburbs as Record<string, Suburb>;
const css = '/assets/' + readdirSync('dist/assets').find((f) => f.endsWith('.css'));
const updated = new Date(evidence.read).toLocaleDateString('en-NZ', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const verdicts = Object.fromEntries(pages.map((url) => {
  const [trade, suburb] = url.split('/');
  if (!trades[trade] || !all[suburb]) throw new Error(`${url}: no such trade or suburb`);
  const jobs = trades[trade].jobs.map(priced);
  return [url, judge(url, jobs, factsFor(suburb).length && (local[url] ?? []).length, all[suburb].homes)];
}));

function data(trade: string, suburb: string): PageData {
  const url = `${trade}/${suburb}`;
  // a page in Google never points at one that isn't
  const live = (to: string) => verdicts[to] && (verdicts[to].index || !verdicts[url]?.index);
  return {
    url,
    trade,
    suburb,
    home: all[suburb],
    jobs: trades[trade].jobs.map(priced).filter(backed),
    notes: local[url] ?? [],
    updated,
    index: !!verdicts[url]?.index,
    css,
    others: Object.entries(trades).filter(([id]) => id !== trade).map(([id, t]) => ({
      url: live(`${id}/${suburb}`) ? `/${id}/${suburb}` : `/?category=${t.service}&from=${url}`,
      label: t.name[0].toUpperCase() + t.name.slice(1),
    })),
    near: all[suburb].near.filter((s) => live(`${trade}/${s}`)).map((s) => ({ url: `/${trade}/${s}`, label: all[s].name })),
  };
}

/** Runs of five words, the usual measure for near-copies. */
function shingles(trade: string, suburb: string) {
  const words = renderToStaticMarkup(<Main p={data(trade, suburb)} />).replace(/<[^>]+>/g, ' ').toLowerCase().match(/[\p{L}\d$%,.]+/gu)!;
  return new Set(words.slice(4).map((_, i) => words.slice(i, i + 5).join(' ')));
}

function alike(a: Set<string>, b: Set<string>) {
  const both = [...a].filter((x) => b.has(x)).length;
  return both / (a.size + b.size - both);
}

const report = ['page,in_google,priced_jobs,checked_suburb_facts,most_alike,most_alike_share,why_not'];
for (const url of pages) {
  const [trade, suburb] = url.split('/');
  // against every suburb, also the ones with no page yet
  const mine = shingles(trade, suburb);
  const [twin, share] = Object.keys(all).filter((s) => s !== suburb)
    .map((s) => [s, alike(mine, shingles(trade, s))] as const).sort((a, b) => b[1] - a[1])[0];
  const v = verdicts[url];
  if (share > TOO_ALIKE) {
    v.index = false;
    v.why.push(`${Math.round(share * 100)}% the same as ${trade}/${twin}`);
  }
  report.push([url, v.index ? 'yes' : 'no', data(trade, suburb).jobs.length, factsFor(suburb).length, twin, share.toFixed(2), v.why.join('; ')].join(','));
}
for (const url of pages) {
  const [trade, suburb] = url.split('/');
  mkdirSync(`dist/${url}`, { recursive: true });
  writeFileSync(`dist/${url}/index.html`, '<!doctype html>' + renderToStaticMarkup(<Page p={data(trade, suburb)} />));
}

const entries = [...SITE_PAGES.map((p) => `  <url><loc>${SITE}${p}</loc></url>`),
  ...pages.filter((u) => verdicts[u].index).map((u) => `  <url><loc>${SITE}/${u}</loc><lastmod>${evidence.read}</lastmod></url>`)];
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`);
writeFileSync('node_modules/.seo/report.csv', report.join('\n') + '\n');
console.log(report.join('\n'));
