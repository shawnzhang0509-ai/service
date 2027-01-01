import type { ReactNode } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import Logo from '@/sections/Logo';
import { EMAIL } from '@/data/site';
import { getService } from '@/data/services';
import { estimate } from '@/lib/estimate';
import { fact } from './gate';
import type { Claim } from './gate';
import { SITE, descriptionOf, structured, titleOf } from './page-data';
import type { PageData } from './page-data';
import { money, trades } from './trades';
import type { Note } from './trades';

const CENSUS = 'https://datafinder.stats.govt.nz/';
const COUNCIL = 'https://data-aucklandcouncil.opendata.arcgis.com/';
const LICENCE = 'https://creativecommons.org/licenses/by/4.0/';

const GST: Record<Claim['gst'], string> = { incl: 'including GST', excl: 'plus GST', unstated: 'GST not stated', na: '' };

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener" className="font-medium text-teal-800 underline underline-offset-2 hover:text-teal-600">{children}</a>
);

/** The sources of a note. Asking for one that didn't pass its check stops the build. */
const From = ({ ids = [] }: { ids?: string[] }) => {
  const links = new Map(ids.map(fact).map((c) => [c.url, c.publisher.replace(/^New Zealand Legislation \((.*)\)$/, '$1')]));
  return links.size ? (
    <span className="mt-1 block text-sm text-gray-600">
      Source: {[...links].map(([url, who], i) => <span key={url}>{i > 0 && ', '}<Out href={url}>{who}</Out></span>)}
    </span>
  ) : null;
};

const H2 = ({ children }: { children: ReactNode }) => <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">{children}</h2>;

const Notes = ({ items }: { items: Note[] }) => (
  <ul className="mt-5 grid gap-5 md:grid-cols-2 md:gap-x-10">
    {items.map((n) => (
      <li key={n.text}>
        {n.head && <h3 className="text-lg font-semibold text-gray-900">{n.head}</h3>}
        <p className="mt-0.5 text-base leading-relaxed text-gray-700">{n.text}</p>
        <From ids={n.from} />
      </li>
    ))}
  </ul>
);

const Row = ({ label, sub, price }: { label: string; sub?: string; price: string }) => (
  <li className="flex min-h-[60px] items-center justify-between gap-3 py-2.5">
    <span className="min-w-0 leading-snug">
      <span className="block text-[17px] font-medium text-gray-900">{label}</span>
      {sub && <span className="block text-sm text-gray-600">{sub}</span>}
    </span>
    <span className="whitespace-nowrap text-[17px] font-bold tabular-nums text-teal-800">{price}</span>
  </li>
);

function Quote({ p, title }: { p: PageData; title: string }) {
  const t = trades[p.trade];
  return (
    <a
      href={`/?category=${t.service}&from=${p.url}`}
      className="flex flex-col gap-4 rounded-3xl bg-teal-600 p-5 text-white hover:bg-teal-700 sm:flex-row sm:items-center sm:justify-between sm:p-7"
    >
      <span>
        <span className="block text-xl font-bold">{getService(t.service)!.emoji} {title}</span>
        <span className="mt-1 block text-base text-teal-50">A few taps, no sign-up. You see a rough price straight away.</span>
      </span>
      <span className="flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-6 text-lg font-bold text-teal-800">
        See my price <ArrowRight className="h-5 w-5" aria-hidden />
      </span>
    </a>
  );
}

const Chips = ({ title, links }: { title: string; links: { url: string; label: string }[] }) => links.length ? (
  <section>
    <h2 className="text-xl font-bold text-gray-900">{title}</h2>
    <ul className="mt-3 flex flex-wrap gap-2.5">
      {links.map((l) => (
        <li key={l.url}>
          <a href={l.url} className="flex min-h-11 items-center rounded-full border border-gray-300 bg-white px-4 text-base font-medium text-gray-800 hover:border-teal-500">{l.label}</a>
        </li>
      ))}
    </ul>
  </section>
) : null;

export function Main({ p }: { p: PageData }) {
  const t = trades[p.trade];
  const s = p.home;
  const people = s.people.toLocaleString('en-NZ');
  return (
    <main className="flex-1">
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-6 sm:pt-12">
        <p className="text-sm font-medium text-gray-600"><a href="/home#services" className="underline underline-offset-2">Services</a> / {t.name} / {s.name}</p>
        <h1 className="mt-2 max-w-2xl text-[30px] font-bold leading-tight text-gray-900 sm:text-5xl sm:leading-tight">{t.cost} in {s.name}</h1>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-gray-700">
          Rough prices for Auckland, including GST, and what changes them for homes in {s.name}. We found no price list for {s.name} alone, so these are the same across the city.
        </p>

        <ul className="mt-5 divide-y divide-gray-200 rounded-2xl border border-gray-200 px-4 shadow-sm sm:px-6">
          {p.jobs.map((j) => <Row key={j.key} label={j.label} sub={j.unit} price={money(j.price)} />)}
        </ul>
        <p className="mt-3 text-base font-medium text-gray-900">Estimate only. The {t.worker}'s own quote is the price that counts.</p>
        <p className="text-sm text-gray-600">Prices checked {p.updated}.</p>

        <details className="group mt-2">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-base font-medium text-teal-800 [&::-webkit-details-marker]:hidden">
            Where these prices come from <ChevronDown className="h-5 w-5 transition group-open:rotate-180" aria-hidden />
          </summary>
          <p className="mt-1 max-w-2xl text-base text-gray-700">Our estimates come from comparing prices that companies and guides publish. These are the ones we checked, including those that differ from ours.</p>
          {p.jobs.map((j) => (
            <div key={j.key} className="mt-4">
              <h3 className="font-semibold text-gray-900">{j.label}</h3>
              <ul className="mt-1 space-y-1.5 text-[15px] leading-relaxed text-gray-700">
                {j.sources.map((c) => (
                  <li key={c.id}>
                    <Out href={c.url}>{c.publisher}</Out>: {money([c.low!, c.high!])}, {GST[c.gst]}{c.scope === 'nz' && ', all of New Zealand'}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </details>

        <div className="mt-6"><Quote p={p} title={`Get a price for your ${s.name} home`} /></div>
      </div>

      <section className="bg-gray-50">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
          <H2>Homes in {s.name}</H2>
          <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-gray-700">
            {people} people live here. {s.house}% of homes are separate houses and {s.joined}% are units, terraces or apartments. {s.rented}% of households don't own their home.
          </p>
          {p.notes.map((n) => (
            <div key={n.text} className="mt-4 max-w-2xl"><p className="text-[17px] leading-relaxed text-gray-700">{n.text}</p><From ids={n.from} /></div>
          ))}
          {t.sizes && (
            <>
              <h3 className="mt-7 text-lg font-semibold text-gray-900">{t.sizes.title}</h3>
              <ul className="mt-2 divide-y divide-gray-200 rounded-2xl border border-gray-200 bg-white px-4 sm:px-6">
                {t.sizes.rows.map((r) => (
                  <Row
                    key={r.label}
                    label={r.label}
                    sub={`${r.beds.reduce((sum, b) => sum + s.beds[b], 0)}% of homes in ${s.name}`}
                    price={money(estimate(t.service, r.answers)!.range)}
                  />
                ))}
              </ul>
              <p className="mt-2 text-sm text-gray-600">Prices by size are worked out by our quote tool. Estimate only.</p>
            </>
          )}
          <p className="mt-5 text-sm leading-relaxed text-gray-600">
            Home numbers: <Out href={CENSUS}>Stats NZ, 2023 Census</Out>{s.character >= 10 && <>; special character areas: <Out href={COUNCIL}>Auckland Council</Out></>}, worked out by us, <Out href={LICENCE}>CC BY 4.0</Out>. Counts these census areas: {s.areas.join(', ')}.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <H2>What changes the price</H2>
        <Notes items={t.factors(s)} />
        <p className="mt-5 text-base leading-relaxed text-gray-700">In a hurry? A same-day, evening or weekend visit usually costs more. If it can wait, say so.</p>
      </section>

      <section className="bg-amber-50">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
          <H2>Before you say yes</H2>
          <Notes items={t.rules} />
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
        <H2>Common questions</H2>
        <div className="mt-3 divide-y divide-gray-200">
          {t.faq(s).map((f) => (
            <details key={f.head} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 text-[17px] font-medium text-gray-900 [&::-webkit-details-marker]:hidden">
                {f.head} <ChevronDown className="h-5 w-5 shrink-0 text-gray-400 transition group-open:rotate-180" aria-hidden />
              </summary>
              <div className="pb-4 text-base leading-relaxed text-gray-700">{f.text}<From ids={f.from} /></div>
            </details>
          ))}
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-8 px-4 pb-12">
        <Quote p={p} title="What would yours cost?" />
        <Chips title={`Other jobs in ${s.name}`} links={p.others} />
        <Chips title={`${t.cost} nearby`} links={p.near} />
      </div>
    </main>
  );
}

export default function Page({ p }: { p: PageData }) {
  const url = `${SITE}/${p.url}`;
  return (
    <html lang="en-NZ">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
        <title>{titleOf(p)}</title>
        <meta name="description" content={descriptionOf(p)} />
        {!p.index && <meta name="robots" content="noindex" />}
        <link rel="canonical" href={url} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="NZ Trade Hub" />
        <meta property="og:title" content={titleOf(p)} />
        <meta property="og:description" content={descriptionOf(p)} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={`${SITE}/og.jpg`} />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="stylesheet" href={p.css} />
        {/* "<" escaped, so no text can close the tag */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured(p)).replace(/</g, '\\u003c') }} />
        <script defer src="/_vercel/insights/script.js" />
        <script defer src="/seen.js" data-page={p.url} />
      </head>
      <body>
        <div className="flex min-h-dvh flex-col bg-white">
          <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
            <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4">
              <a href="/home" className="flex min-h-10 items-center gap-2 whitespace-nowrap font-bold text-gray-900"><Logo /> NZ Trade Hub</a>
              <a href={`/?category=${trades[p.trade].service}&from=${p.url}`} className="flex min-h-10 items-center whitespace-nowrap rounded-full bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700">See my price</a>
            </div>
          </header>
          <Main p={p} />
          <footer className="border-t border-gray-200 bg-gray-50">
            <div className="mx-auto max-w-5xl px-4 pb-[max(env(safe-area-inset-bottom),32px)] pt-8 text-[15px] text-gray-600">
              <p className="flex items-center gap-2 text-base font-bold text-gray-900"><Logo /> NZ Trade Hub</p>
              <nav className="mt-2 flex flex-wrap gap-x-6">
                {[['/', 'Get a price'], ['/home', 'About'], ['/provider', 'For tradies'], ['/privacy', 'Privacy']].map(([to, label]) => (
                  <a key={to} href={to} className="flex min-h-11 items-center font-medium text-gray-700 hover:text-teal-700">{label}</a>
                ))}
              </nav>
              <p className="mt-2 text-sm">
                Spotted a mistake? <a href={`mailto:${EMAIL}`} className="inline-flex min-h-11 items-center underline">{EMAIL}</a>
              </p>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
