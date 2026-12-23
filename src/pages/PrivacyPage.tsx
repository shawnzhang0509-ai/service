import { useLanguage } from '@/context/LanguageContext';
import { usePageHead } from '@/hooks/use-page-head';
import { EMAIL } from '@/data/site';
import type { TKey } from '@/i18n/translations';

const PARTS: [TKey, ...TKey[]][] = [
  ['privacy_what', 'privacy_what_1', 'privacy_what_2'],
  ['privacy_why', 'privacy_why_1'],
  ['privacy_who', 'privacy_who_1'],
  ['privacy_where', 'privacy_where_1', 'privacy_where_2'],
  ['privacy_browser', 'privacy_browser_1', 'privacy_browser_2'],
];

export default function PrivacyPage() {
  const { t } = useLanguage();
  usePageHead(t('title_privacy'), '/privacy');
  const h2 = 'mt-8 text-xl font-bold text-gray-900';
  const p = 'mt-2 text-base leading-relaxed text-gray-700';

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:py-14">
      <h1 className="text-[28px] font-bold leading-tight text-gray-900 sm:text-4xl">{t('title_privacy')}</h1>
      <p className="mt-3 text-lg leading-relaxed text-gray-800">{t('privacy_intro')}</p>
      {PARTS.map(([title, ...lines]) => (
        <section key={title}>
          <h2 className={h2}>{t(title)}</h2>
          {lines.map((line) => <p key={line} className={p}>{t(line)}</p>)}
        </section>
      ))}
      <h2 className={h2}>{t('privacy_rights')}</h2>
      <p className={p}>{t('privacy_rights_1')} <a href={`mailto:${EMAIL}`} className="inline-block font-medium text-teal-700 underline">{EMAIL}</a></p>
      <p className={p}>{t('privacy_rights_2')} <a href="https://www.privacy.org.nz" className="font-medium text-teal-700 underline">privacy.org.nz</a></p>
    </div>
  );
}
