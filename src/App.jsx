import { lazy, Suspense, useEffect } from 'react'
import { useApp } from './store/AppContext.jsx'
import Layout from './components/Layout.jsx'
import Toasts from './components/Toasts.jsx'
import Auth from './pages/Auth.jsx'
import Tour from './components/Tour.jsx'
import PracticePanel from './components/PracticePanel.jsx'
import { WelcomeModal, TourComplete } from './components/Onboarding.jsx'

// Pages load on demand, so the login screen does not download code for screens you have not opened yet.
const loaders = {
  home: () => import('./pages/Home.jsx'),
  stocks: () => import('./pages/Stocks.jsx'),
  stock: () => import('./pages/StockDetail.jsx'),
  portfolio: () => import('./pages/Portfolio.jsx'),
  sip: () => import('./pages/Sip.jsx'),
  transactions: () => import('./pages/Transactions.jsx'),
  learn: () => import('./pages/Learn.jsx'),
  help: () => import('./pages/Help.jsx'),
  profile: () => import('./pages/Profile.jsx'),
}
const PAGES = Object.fromEntries(Object.entries(loaders).map(([k, load]) => [k, lazy(load)]))

export default function App() {
  const { data, page, toasts, dismiss } = useApp()
  const Page = PAGES[page] || PAGES.home
  // once you are logged in, quietly fetch the other pages in the background so moving around feels instant
  useEffect(() => {
    if (!data) return
    const t = setTimeout(() => Object.values(loaders).forEach((load) => load()), 600)
    return () => clearTimeout(t)
  }, [!!data])
  return (
    <>
      {data ? (
        <Layout>
          <div key={page} className="page-anim"><Suspense fallback={<div className="page-loading" aria-busy="true" />}><Page /></Suspense></div>
          <PracticePanel />
        </Layout>
      ) : (
        <Auth />
      )}
      {data && <WelcomeModal />}
      {data && <TourComplete />}
      {data && <Tour />}
      <Toasts toasts={toasts} dismiss={dismiss} />
    </>
  )
}
