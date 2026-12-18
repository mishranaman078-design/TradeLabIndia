import { useApp } from '../store/AppContext.jsx'
import { START_CAPITAL } from '../store/engine.js'
import { inr } from '../lib/format.js'
import { Label } from '../components/InfoTip.jsx'
import Icon from '../components/Icons.jsx'

/* Decorative illustrations. They are pictures, not data. */
function StockArt() {
  const pts = [[0, 128], [36, 116], [72, 122], [108, 94], [144, 102], [180, 70], [216, 82], [252, 48], [288, 58], [324, 28], [360, 38], [400, 14]]
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join('')
  const candles = [[40, 118, 18, 1], [90, 112, 22, 0], [140, 92, 20, 1], [190, 78, 24, 1], [240, 64, 20, 0], [290, 52, 22, 1], [340, 36, 20, 1]]
  return (
    <svg viewBox="0 0 400 170" className="art" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="artG1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#19d38a" stopOpacity=".34" /><stop offset="1" stopColor="#19d38a" stopOpacity="0" /></linearGradient>
      </defs>
      {[34, 68, 102, 136].map((y) => <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="rgba(148,170,214,.12)" strokeDasharray="3 5" />)}
      <path d={`${line}L400,170L0,170Z`} fill="url(#artG1)" />
      {candles.map(([x, y, h, up], i) => (
        <g key={i} opacity=".85" className="art-candle" style={{ animationDelay: `${0.4 + i * 0.08}s` }}>
          <line x1={x} x2={x} y1={y - 8} y2={y + h + 8} stroke={up ? '#19d38a' : '#ff5c70'} strokeWidth="1.6" />
          <rect x={x - 6} y={y} width="12" height={h} rx="2" fill={up ? '#19d38a' : '#ff5c70'} />
        </g>
      ))}
      <path d={line} fill="none" stroke="#7bf0c1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" pathLength="1" className="art-line" />
      <circle cx="400" cy="14" r="5" fill="#19d38a" className="art-pulse" />
    </svg>
  )
}
function SipArt() {
  const bars = [22, 30, 38, 50, 60, 74, 88, 104]
  const curve = bars.map((h, i) => `${i ? 'L' : 'M'}${30 + i * 48},${150 - h * 1.28 - 8}`).join('')
  return (
    <svg viewBox="0 0 400 170" className="art" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="artG2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7f9bff" stopOpacity=".9" /><stop offset="1" stopColor="#7f9bff" stopOpacity=".25" /></linearGradient>
      </defs>
      {[34, 68, 102, 136].map((y) => <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="rgba(148,170,214,.12)" strokeDasharray="3 5" />)}
      {bars.map((h, i) => (
        <rect key={i} x={14 + i * 48} y={150 - h} width="32" height={h} rx="6" fill="url(#artG2)" className="art-bar" style={{ animationDelay: `${i * 0.08}s` }} />
      ))}
      <path d={curve} fill="none" stroke="#f5b942" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 7" />
      <path d={curve} fill="none" stroke="#19d38a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" pathLength="1" className="art-line" />
      <circle cx="30" cy="150" r="0" />
      <g className="art-pulse"><circle cx={30 + 7 * 48} cy={150 - 104 * 1.28 - 8} r="6" fill="#19d38a" /></g>
      <text x="14" y="164" className="art-cap">Month 1</text><text x="386" y="164" textAnchor="end" className="art-cap">Month 8</text>
    </svg>
  )
}

export default function Home() {
  const { data, summary: m, go, startTour, act } = useApp()
  const first = data.profile.name.split(' ')[0]
  const tourDone = data.onboarding.tourDone
  const options = [
    {
      id: 'stocks', title: 'Practise Stock Trading', cls: 'stock', art: <StockArt />, tour: 'home-stocks',
      text: 'Explore the stock market, buy and sell virtual shares, and understand how stock prices move.',
      btn: 'Explore Stock Market', onGo: () => go('stocks'),
    },
    {
      id: 'sip', title: 'Practise SIP Investing', cls: 'sip', art: <SipArt />, tour: 'home-sip',
      text: 'Learn how Systematic Investment Plans work and practise investing monthly in virtual mutual funds.',
      btn: 'Explore SIP Investment', onGo: () => go('sip', { tab: 'start' }),
    },
  ]
  return (
    <div className="page home">
      <section className="hero">
        <div className="hero-copy" data-tour="home-hero" id="home-hero">
          <span className="eyebrow">Hello, {first}</span>
          <h1>Welcome to TradeLab!</h1>
          <p className="hero-sub">Your virtual investment playground. Learn, practise and grow your investing knowledge without risking real money.</p>
          <div className="hero-cta">
            {!tourDone && <button id="btn-start-tour-banner" data-testid="tour-banner" className="btn primary lg" onClick={startTour}><Icon name="play" size={14} /> Take the 2-minute tour</button>}
            <button id="btn-practice-home" className="btn ghost lg" onClick={() => { act.practiceStart(); go('stocks') }}><Icon name="target" size={16} /> {data.practice.active ? 'Continue Practice Mode' : 'Try Practice Mode'}</button>
          </div>
        </div>
        <aside className="wallet" data-tour="wallet-card" id="wallet-card" aria-label="Virtual wallet">
          <div className="wallet-top"><span className="wallet-ic"><Icon name="wallet" size={18} /></span><span className="wallet-title"><Label term="virtual-money">Your virtual wallet</Label></span></div>
          <div className="wallet-row">
            <span>Total virtual capital</span>
            <b id="wallet-capital">{inr(START_CAPITAL)}</b>
          </div>
          <div className="wallet-row big" id="stat-cash" data-testid="stat-cash">
            <span className="stat-label"><Label term="available-balance">Available balance</Label></span>
            <b className="stat-value">{inr(m.cash)}</b>
          </div>
          <button id="link-portfolio" className="wallet-link" onClick={() => go('portfolio')}>View detailed portfolio <Icon name="arrowRight" size={14} /></button>
        </aside>
      </section>

      <section aria-labelledby="options-h" data-tour="home-options" id="home-options">
        <h2 id="options-h" className="sec-title">What would you like to practise?</h2>
        <div className="options">
          {options.map((o) => (
            <article key={o.id} className={`option ${o.cls}`} id={`card-${o.id}`} data-testid={`card-${o.id}`} data-tour={o.tour} onClick={o.onGo}>
              <div className="option-art">{o.art}</div>
              <div className="option-body">
                <h3>{o.title}</h3>
                <p>{o.text}</p>
                <button className="btn primary lg" id={`btn-explore-${o.id}`} onClick={(e) => { e.stopPropagation(); o.onGo() }}>{o.btn} <Icon name="arrowRight" size={16} /></button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="learn-band" id="home-learn" data-tour="home-learn" aria-labelledby="learn-h">
        <span className="learn-ic"><Icon name="grad" size={26} /></span>
        <div>
          <h2 id="learn-h">New to Investing?</h2>
          <p>Not sure where to start? Learn the basics of stocks, mutual funds, SIPs and investment terminology.</p>
        </div>
        <button className="btn ghost lg" id="btn-start-learning" onClick={() => go('learn')}>Start Learning <Icon name="arrowRight" size={16} /></button>
      </section>

      <section aria-labelledby="steps-h" className="getting-started" id="home-steps">
        <h2 id="steps-h" className="sec-title">Getting started takes three steps</h2>
        <ol className="gs-steps">
          <li><span className="gs-n">1</span><span className="gs-ic"><Icon name="wallet" size={22} /></span><b>Receive ₹10 lakh in virtual money</b><p>It is already in your wallet. It is pretend money, so nothing you try can cost you anything real.</p></li>
          <li><span className="gs-n">2</span><span className="gs-ic"><Icon name="repeat" size={22} /></span><b>Choose stock trading or SIP investing</b><p>Buy and sell shares of listed companies, or invest a fixed amount every month in a demo fund.</p></li>
          <li><span className="gs-n">3</span><span className="gs-ic"><Icon name="trend" size={22} /></span><b>Track your profits and losses</b><p>Watch your investments rise and fall, and learn why. Your portfolio shows every gain and loss.</p></li>
        </ol>
      </section>
    </div>
  )
}
