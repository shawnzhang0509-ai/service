import { Link, useLocation } from 'react-router';
import { Globe } from 'lucide-react';
import Logo from '@/sections/Logo';
import { useLanguage } from '@/context/LanguageContext';

/**
 * One bar for every page. On a phone there is room for one link: quote or tradie, whichever this page is not.
 * The max-[350px] classes are for a small iPhone with Display Zoom on, 320 px wide.
 */
export default function Header() {
  const { lang, setLang, t } = useLanguage();
  const path = useLocation().pathname;
  const quoting = path === '/' || path === '/quote';
  const customer = quoting || path === '/home';
  const link = 'items-center rounded-full px-2 sm:px-3 text-sm font-medium text-gray-700 hover:bg-gray-100 min-h-10';

  return (
    <header className="sticky top-0 z-40 shrink-0 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4">
        <Link to="/home" className="flex min-h-10 items-center gap-2 whitespace-nowrap font-bold text-gray-900 max-[350px]:text-sm">
          <Logo /> NZ Trade Hub
        </Link>
        <nav className="flex items-center gap-1 whitespace-nowrap">
          <Link to="/home#services" className={`hidden md:flex ${link}`}>{t('nav_services')}</Link>
          <Link to="/home#faq" className={`hidden md:flex ${link}`}>{t('nav_faq')}</Link>
          {path !== '/provider' && (
            <Link to="/provider" className={`${customer ? 'flex' : 'hidden md:flex'} ${link}`}>{t('nav_provider')}</Link>
          )}
          {!quoting && (
            <Link
              to="/"
              className={`${customer ? 'hidden md:flex' : 'flex'} min-h-10 items-center rounded-full bg-teal-600 px-3 text-sm font-semibold text-white hover:bg-teal-700 sm:px-4`}
            >
              {t('nav_quote')}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'zh' : 'en')}
            aria-label={t('lang_switch')}
            className="flex min-h-10 items-center gap-1.5 rounded-full bg-gray-100 px-3 text-sm font-semibold text-gray-700 hover:bg-gray-200 max-[350px]:px-2"
          >
            <Globe className="h-4 w-4 max-[374px]:hidden" aria-hidden /> {t('lang_other')}
          </button>
        </nav>
      </div>
    </header>
  );
}
