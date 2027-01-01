import { useEffect } from 'react'
import { Outlet, Routes, Route, useLocation, useNavigationType } from 'react-router'
import { Analytics } from '@vercel/analytics/react'
import Home from './pages/Home'
import QuotePage from './pages/QuotePage'
import ProviderPage from './pages/ProviderPage'
import PrivacyPage from './pages/PrivacyPage'
import NotFoundPage from './pages/NotFoundPage'
import Header from './sections/Header'
import Footer from './sections/Footer'

function Page() {
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <Header />
      <main className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  )
}

/** The names on brain's 网站访问 card. */
const PAGES: Record<string, string> = { '/': '问报价', '/quote': '问报价', '/home': '首页', '/provider': '师傅入驻', '/privacy': '隐私政策' }

export default function App() {
  const { hash, key, pathname } = useLocation()
  const how = useNavigationType()

  // A link opens its page at the top, or at the part it points to. Back and forward keep their place.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else if (how !== 'POP') window.scrollTo(0, 0)
  }, [key, hash, how])

  useEffect(() => {
    window.seen?.({ page: PAGES[pathname.replace(/(.)\/$/, '$1')] ?? '找不到的页面' })
  }, [pathname])

  return (
    <>
      <Routes>
        {/* The quote chat fills the screen: it carries the header itself and has no footer. */}
        <Route path="/" element={<QuotePage />} />
        <Route path="/quote" element={<QuotePage />} />
        <Route element={<Page />}>
          <Route path="/home" element={<Home />} />
          <Route path="/provider" element={<ProviderPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      <Analytics />
    </>
  )
}
