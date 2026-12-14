import { Routes, Route, useLocation } from 'react-router'
import { Analytics } from '@vercel/analytics/react'
import Home from './pages/Home'
import QuotePage from './pages/QuotePage'
import ProviderPage from './pages/ProviderPage'
import Header from './sections/Header'
import Footer from './sections/Footer'

export default function App() {
  // The quote chat is a full-screen page of its own, without the site chrome.
  const path = useLocation().pathname
  const bare = path === '/' || path === '/quote'
  return (
    <div className="min-h-screen bg-white">
      {!bare && <Header />}
      <main>
        <Routes>
          <Route path="/" element={<QuotePage />} />
          <Route path="/home" element={<Home />} />
          <Route path="/quote" element={<QuotePage />} />
          <Route path="/provider" element={<ProviderPage />} />
        </Routes>
      </main>
      {!bare && <Footer />}
      <Analytics />
    </div>
  )
}
