import { useApp } from './store/AppContext.jsx'
import Layout from './components/Layout.jsx'
import Toasts from './components/Toasts.jsx'
import Auth from './pages/Auth.jsx'
import Home from './pages/Home.jsx'
import Stocks from './pages/Stocks.jsx'
import StockDetail from './pages/StockDetail.jsx'
import Profile from './pages/Profile.jsx'
import Portfolio from './pages/Portfolio.jsx'
import Sip from './pages/Sip.jsx'
import Transactions from './pages/Transactions.jsx'
import Learn from './pages/Learn.jsx'
import Help from './pages/Help.jsx'
import Tour from './components/Tour.jsx'
import PracticePanel from './components/PracticePanel.jsx'
import { WelcomeModal, TourComplete } from './components/Onboarding.jsx'

const PAGES = { home: Home, stocks: Stocks, stock: StockDetail, portfolio: Portfolio, sip: Sip, transactions: Transactions, learn: Learn, help: Help, profile: Profile }

export default function App() {
  const { data, page, toasts, dismiss } = useApp()
  const Page = PAGES[page] || Home
  return (
    <>
      {data ? (
        <Layout>
          <div key={page === 'stock' ? 'stock' : page} className="page-anim"><Page /></div>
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
