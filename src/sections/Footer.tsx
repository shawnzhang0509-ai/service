import { Link } from 'react-router';
import Logo from '@/sections/Logo';
import { useLanguage } from '@/context/LanguageContext';
import { EMAIL } from '@/data/site';
import type { TKey } from '@/i18n/translations';

const LINKS: [string, TKey][] = [
  ['/', 'nav_quote'], ['/home#services', 'nav_services'], ['/home#faq', 'nav_faq'], ['/provider', 'nav_provider'], ['/privacy', 'nav_privacy'],
];

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-gray-200 bg-gray-50">
      <div className="mx-auto max-w-5xl px-4 pb-[max(env(safe-area-inset-bottom),32px)] pt-8 text-[15px] text-gray-600">
        <p className="flex items-center gap-2 text-base font-bold text-gray-900"><Logo /> NZ Trade Hub</p>
        <p className="mt-2">{t('footer_line')}</p>
        <nav className="mt-2 flex flex-wrap gap-x-6">
          {LINKS.map(([to, label]) => (
            <Link key={to} to={to} className="flex min-h-11 items-center font-medium text-gray-700 hover:text-teal-700">{t(label)}</Link>
          ))}
        </nav>
        <p className="mt-2 text-sm">
          <a href={`mailto:${EMAIL}`} className="inline-flex min-h-11 items-center underline">{EMAIL}</a>
          <span className="block">© {new Date().getFullYear()} NZ Trade Hub</span>
        </p>
      </div>
    </footer>
  );
}
