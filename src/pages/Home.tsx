import { Link } from 'react-router';
import { ArrowRight, ChevronDown, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { usePageHead } from '@/hooks/use-page-head';
import { services } from '@/data/services';
import { estimate, priceText } from '@/lib/estimate';
import type { TKey } from '@/i18n/translations';

const STEPS: [TKey, TKey][] = [['how_1', 'how_1_sub'], ['how_2', 'how_2_sub'], ['how_3', 'how_3_sub']];
const FAQ: [TKey, TKey][] = [
  ['faq_1', 'faq_1_a'], ['faq_2', 'faq_2_a'], ['faq_3', 'faq_3_a'], ['faq_4', 'faq_4_a'], ['faq_5', 'faq_5_a'], ['faq_6', 'faq_6_a'],
];

export default function Home() {
  const { t } = useLanguage();
  usePageHead(t('title_home'), '/home');

  return (
    <>
      <section className="relative isolate overflow-hidden bg-teal-900">
        <img src="/hero.webp" alt="" fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-teal-950/90 via-teal-950/75 to-teal-900/60 sm:to-teal-900/20" />
        <div className="mx-auto max-w-5xl px-4 py-12 sm:py-24">
          <h1 className="max-w-xl break-keep text-[32px] font-bold leading-tight text-white sm:text-5xl sm:leading-tight">{t('hero_title')}</h1>
          <p className="mt-3 max-w-lg break-keep text-[17px] leading-relaxed text-teal-50 sm:text-lg">{t('hero_sub')}</p>
          <Link to="/" className="mt-6 inline-flex min-h-14 items-center gap-2 rounded-2xl bg-white px-7 text-lg font-bold text-teal-800 shadow-lg hover:bg-teal-50">
            {t('hero_cta')} <ArrowRight className="h-5 w-5" aria-hidden />
          </Link>
        </div>
      </section>

      <section id="services" className="mx-auto max-w-5xl scroll-mt-14 px-4 py-10 sm:py-16">
        <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">{t('home_prices')}</h2>
        <p className="mt-1.5 text-base text-gray-600">{t('home_prices_sub')}</p>
        <ul className="mt-5 grid gap-2.5 md:grid-cols-2 md:gap-3">
          {services.map((s) => {
            const price = s.sample && estimate(s.id, s.sample.answers);
            return (
              <li key={s.id}>
                <Link
                  to={`/?category=${s.id}`}
                  className="flex min-h-[76px] items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm transition hover:border-teal-500 active:bg-teal-50"
                >
                  <span className="text-[28px] leading-none" aria-hidden>{s.emoji}</span>
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="block text-[17px] font-semibold text-gray-900">{t(s.name)}</span>
                    <span className="block text-sm text-gray-600">{t(s.sample?.label ?? 'home_other')}</span>
                  </span>
                  {price && <span className="whitespace-nowrap font-bold tabular-nums text-teal-800 sm:text-[17px]">{priceText(price, t)}</span>}
                  <ChevronRight className="h-5 w-5 shrink-0 text-gray-400 max-[350px]:hidden" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="bg-gray-50">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:py-16">
          <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">{t('how_title')}</h2>
          <ol className="mt-5 grid gap-5 md:grid-cols-3">
            {STEPS.map(([title, sub], i) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-600 text-lg font-bold text-white" aria-hidden>{i + 1}</span>
                <span>
                  <span className="block text-lg font-semibold text-gray-900">{t(title)}</span>
                  <span className="block text-base text-gray-600">{t(sub)}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl scroll-mt-14 px-4 py-10 sm:py-16">
        <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">{t('faq_title')}</h2>
        <div className="mt-3 divide-y divide-gray-200">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 text-[17px] font-medium text-gray-900 [&::-webkit-details-marker]:hidden">
                {t(q)} <ChevronDown className="h-5 w-5 shrink-0 text-gray-400 transition group-open:rotate-180" aria-hidden />
              </summary>
              <p className="pb-4 text-base leading-relaxed text-gray-700">{t(a)}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="px-4 pb-12 sm:pb-16">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 rounded-3xl bg-teal-50 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{t('home_tradie')}</h2>
            <p className="mt-1 text-base text-gray-700">{t('home_tradie_sub')}</p>
          </div>
          <Link to="/provider" className="flex min-h-[52px] shrink-0 items-center justify-center rounded-2xl border border-teal-600 bg-white px-7 text-[17px] font-semibold text-teal-800 hover:bg-teal-100">
            {t('home_tradie_cta')}
          </Link>
        </div>
      </section>
    </>
  );
}
