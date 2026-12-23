import { Link } from 'react-router';
import { useLanguage } from '@/context/LanguageContext';
import { usePageHead } from '@/hooks/use-page-head';

export default function NotFoundPage() {
  const { t } = useLanguage();
  usePageHead(t('title_missing'), '/');
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center sm:py-28">
      <p className="text-5xl" aria-hidden>🔍</p>
      <h1 className="mt-4 text-[28px] font-bold leading-tight text-gray-900">{t('missing_title')}</h1>
      <p className="mt-2 text-base text-gray-600">{t('missing_body')}</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link to="/" className="flex min-h-[52px] items-center justify-center rounded-2xl bg-teal-600 px-8 text-[17px] font-semibold text-white hover:bg-teal-700">{t('nav_quote')}</Link>
        <Link to="/home" className="flex min-h-[52px] items-center justify-center rounded-2xl border border-gray-300 px-8 text-[17px] font-semibold text-gray-800 hover:bg-gray-50">{t('nav_services')}</Link>
      </div>
    </div>
  );
}
