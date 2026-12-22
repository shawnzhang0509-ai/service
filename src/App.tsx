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

export default function App() {
  const { hash, key } = useLocation()
  const how = useNavigationType()

  // A link opens its page at the top, or at the part it points to. Back and forward keep their place.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else if (how !== 'POP') window.scrollTo(0, 0)
  }, [key, hash, how])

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
