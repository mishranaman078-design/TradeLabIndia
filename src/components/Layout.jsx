import { useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { getDataSource } from '../services/marketData.js'
import { fmtDate } from '../lib/dates.js'
import Icon, { Logo } from './Icons.jsx'
import Modal from './Modal.jsx'
import InfoTip from './InfoTip.jsx'

export const NAV = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'stocks', label: 'Stock Market', icon: 'chart', group: 'Practise' },
  { id: 'sip', label: 'SIP Investment', icon: 'repeat', group: 'Practise' },
  { id: 'portfolio', label: 'My Portfolio', icon: 'briefcase', group: 'My money' },
  { id: 'transactions', label: 'Transactions', icon: 'list', group: 'My money' },
  { id: 'learn', label: 'TradeLab Academy', icon: 'grad', group: 'Learn' },
  { id: 'help', label: 'Help Centre', icon: 'help', group: 'Learn' },
  { id: 'profile', label: 'Profile & Settings', icon: 'settings', footer: true },
]
const MAIN_NAV = NAV.filter((n) => !n.footer)
const MOBILE_MAIN = ['home', 'stocks', 'sip', 'portfolio']
const MOBILE_MORE = ['transactions', 'learn', 'help', 'profile']
// the company detail page belongs to the Stock Market section
const activeId = (page) => (page === 'stock' ? 'stocks' : page)

export function DataStamp({ date, compact }) {
  const src = getDataSource()
  const simulated = date > src.asOf
  return (
    <span className="stamp" title={src.notice} data-testid="data-stamp">
      <Icon name="clock" size={13} />
      {simulated ? `Simulated sample data · ${fmtDate(date)}` : `${src.name} · close of ${fmtDate(src.asOf)}`}
      {!compact && <em>not live</em>}
    </span>
  )
}

export function PageHeader({ title, sub, children }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="page-head-r">{children}</div>}
    </div>
  )
}

function MarketBar() {
  const { data, act, toast, marketDate } = useApp()
  const step = (fn, label) => {
    const r = fn()
    if (!r.ok) return toast({ type: 'error', title: 'Cannot move forward', message: r.message })
    const st = r.stats
    const bits = []
    if (st.done) bits.push(`${st.done} SIP instalment${st.done > 1 ? 's' : ''} invested`)
    if (st.missed) bits.push(`${st.missed} missed (low balance)`)
    if (st.skipped) bits.push(`${st.skipped} skipped (paused)`)
    toast({ type: 'info', title: `${label}: now ${fmtDate(r.date)}`, message: bits.join(' · ') || 'Prices and portfolio values have been updated.' })
  }
  return (
    <div className="marketbar" data-tour="market-bar">
      <div className="mb-date">
        <span className="mb-k">Market date <InfoTip term="day-change" /></span>
        <b data-testid="market-date">{marketDate}</b>
      </div>
      <div className="mb-btns">
        <button id="btn-next-day" className="btn sm ghost" onClick={() => step(act.nextDay, 'Next trading day')}><Icon name="play" size={12} /> Next trading day</button>
        <button id="btn-next-month" className="btn sm ghost" onClick={() => step(act.nextMonth, '+1 month')}><Icon name="calendar" size={13} /> +1 month</button>
      </div>
      <DataStamp date={data.simDate} />
    </div>
  )
}

export default function Layout({ children }) {
  const { data, page, go, logout } = useApp()
  const [more, setMore] = useState(false)
  const initials = data.profile.name.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase()
  const active = activeId(page)
  const cur = NAV.find((n) => n.id === active)
  let lastGroup = null
  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Main navigation">
        <div className="brand"><Logo /><div><b>TradeLab</b><span>Virtual investing</span></div></div>
        <nav data-tour="main-nav" id="main-nav">
          {MAIN_NAV.map((n) => {
            const head = n.group && n.group !== lastGroup ? <div className="nav-group" key={`g-${n.group}`}>{n.group}</div> : null
            lastGroup = n.group || lastGroup
            return (
              <span key={n.id} className="nav-item-wrap">
                {head}
                <a href={`#${n.id}`} data-tour={`nav-${n.id}`} id={`nav-${n.id}`} className={active === n.id ? 'active' : ''} aria-current={active === n.id ? 'page' : undefined}
                  onClick={(e) => { e.preventDefault(); go(n.id) }}>
                  <Icon name={n.icon} /> <span>{n.label}</span>
                </a>
              </span>
            )
          })}
        </nav>
        <div className="side-foot">
          <div className="edu"><Icon name="shield" size={15} /> Educational simulator. No real money.</div>
          <a href="#profile" id="nav-profile" data-tour="nav-profile" className={`usercard ${active === 'profile' ? 'active' : ''}`} aria-current={active === 'profile' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go('profile') }}>
            <div className="avatar">{initials}</div>
            <div className="ucol"><b>{data.profile.name}</b><span>Profile &amp; Settings</span></div>
            <Icon name="settings" size={16} />
          </a>
          <button id="btn-logout" className="linkbtn" onClick={logout}><Icon name="logout" size={14} /> Log out</button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="top-brand"><Logo size={28} /><b>TradeLab</b></div>
          <div className="top-title">{cur?.label}</div>
          <MarketBar />
        </header>
        <main id="content">{children}</main>
        <footer className="disclaimer">
          <Icon name="shield" size={15} />
          <p><b>Disclaimer:</b> TradeLab is an educational simulator. It does not execute real trades, move real money or provide financial advice. Prices are sample data, not live market prices. Returns shown are estimates and are not guaranteed.</p>
        </footer>
      </div>

      <nav className="bottomnav" aria-label="Mobile navigation" data-tour="main-nav">
        {MOBILE_MAIN.map((id) => {
          const n = NAV.find((x) => x.id === id)
          return (
            <a key={id} href={`#${id}`} data-tour={`mnav-${id}`} id={`mnav-${id}`} className={active === id ? 'active' : ''} onClick={(e) => { e.preventDefault(); setMore(false); go(id) }}>
              <Icon name={n.icon} size={21} /><span>{n.label.replace('SIP Investment', 'SIP').replace('Stock Market', 'Stocks').replace('My Portfolio', 'Portfolio')}</span>
            </a>
          )
        })}
        <button className={MOBILE_MORE.includes(active) || more ? 'active' : ''} onClick={() => setMore((m) => !m)} aria-expanded={more} id="btn-more"><Icon name="more" size={21} /><span>More</span></button>
      </nav>
      {more && (
        <div className="more-sheet" onClick={() => setMore(false)}>
          <div onClick={(e) => e.stopPropagation()}>
            {MOBILE_MORE.map((id) => {
              const n = NAV.find((x) => x.id === id)
              return <button key={id} id={`more-${id}`} className={active === id ? 'on' : ''} onClick={() => { setMore(false); go(id) }}><Icon name={n.icon} /> {n.label}</button>
            })}
            <button onClick={logout}><Icon name="logout" /> Log out ({data.profile.name.split(' ')[0]})</button>
          </div>
        </div>
      )}
    </div>
  )
}
