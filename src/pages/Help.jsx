import { useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { FAQ } from '../data/learn.js'
import { GLOSSARY } from '../data/glossary.js'
import { PageHeader } from '../components/Layout.jsx'
import { Card } from '../components/ui.jsx'
import Icon from '../components/Icons.jsx'
import ResetModal from '../components/ResetModal.jsx'
import { PRACTICE_TASKS } from '../data/practice.js'

const TABS = [['start', 'How to use TradeLab'], ['stock', 'Stock trading tutorial'], ['sip', 'SIP tutorial'], ['faq', 'FAQ'], ['glossary', 'Glossary']]
const Steps = ({ items }) => <ol className="steps">{items.map(([t, d], i) => <li key={i}><span>{i + 1}</span><div><b>{t}</b><p>{d}</p></div></li>)}</ol>

export default function Help() {
  const { data, act, go, startTour, helpTab: tab, setHelpTab: setTab, toast } = useApp()
  const [g, setG] = useState('')
  const [reset, setReset] = useState(false)
  const done = PRACTICE_TASKS.filter((t) => data.practice.done[t.id]).length
  const terms = Object.values(GLOSSARY).filter((x) => !g || (x.term + x.text).toLowerCase().includes(g.toLowerCase())).sort((a, b) => a.term.localeCompare(b.term))
  return (
    <div className="page">
      <PageHeader title="Help Centre" sub="Tutorials, answers and a glossary. Revisit anything, any time." />
      <div className="help-cards">
        <Card className="hc" id="help-tour"><Icon name="sparkle" size={22} /><h3>Welcome tour</h3><p>A 12-step guided walk through the real TradeLab screens.</p><button id="btn-restart-tour" className="btn primary" onClick={startTour}>Restart Welcome Tour</button></Card>
        <Card className="hc" id="help-practice" data-tour="help-practice"><Icon name="target" size={22} /><h3>Practice mode</h3><p>Learn by doing: 6 small tasks with instant feedback. {data.practice.active ? `${done} of ${PRACTICE_TASKS.length} done.` : ''}</p>
          <button id="btn-start-practice" className="btn ghost" onClick={() => { act.practiceStart(); go('stocks') }}>{data.practice.active ? 'Restart practice' : 'Start practice mode'}</button></Card>
        <Card className="hc" id="help-reset"><Icon name="refresh" size={22} /><h3>Reset demo account</h3><p>Start fresh with ₹10,00,000 and no holdings.</p><button className="btn danger-ghost" onClick={() => setReset(true)}>Reset account</button></Card>
      </div>
      <div className="tabbar" role="tablist">{TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} id={`help-tab-${k}`} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'start' && (
        <Card title="How to use TradeLab">
          <Steps items={[
            ['Check your wallet', 'The Home page shows your ₹10,00,000 virtual capital and available balance. My Portfolio has the full profit and loss.'],
            ['Explore companies', 'In Stock Market, search for a company and open it to see its large price chart. Add favourites to your watchlist.'],
            ['Place a virtual trade', 'Enter a quantity, press Buy Shares and confirm. The money is deducted from your virtual balance.'],
            ['Start a SIP', 'In SIP Investment pick a demo fund, a monthly amount, a duration and a start date.'],
            ['Move time forward', 'Use "Next trading day" and "+1 month" at the top. Prices change and SIP instalments are invested automatically.'],
            ['Review your results', 'My Portfolio, My SIPs and Transactions show what you own and how it performed.'],
          ]} />
        </Card>
      )}
      {tab === 'stock' && (
        <Card title="Stock trading tutorial">
          <Steps items={[
            ['Open Stock Market', 'Click "Stock Market" in the menu. You will see a list of companies with their price and day change.'],
            ['Find a company', 'Type in the search box, for example "Reliance". Click the company to open its own page with the price chart.'],
            ['Read the price', 'The big number is one share\'s price. ▲ green means it rose since yesterday, ▼ red means it fell.'],
            ['Buy', 'Keep "Buy" selected, enter a quantity, check the total, press Buy Shares and confirm.'],
            ['Track', 'Open My Portfolio to see your average price, current value and profit/loss.'],
            ['Sell', 'Choose Sell, enter a quantity up to what you own and confirm. Proceeds go back to your wallet.'],
          ]} />
          <button className="btn primary" onClick={() => go('stocks')}>Go to Stock Market</button>
        </Card>
      )}
      {tab === 'sip' && (
        <Card title="SIP investment tutorial">
          <Steps items={[
            ['Open SIP Investment', 'Click "SIP Investment" and stay on the "Discover & start" tab.'],
            ['Choose a fund', 'Step 1: pick one of the 86 demo funds (search or filter by type). Its page shows the NAV (price per unit) and a history chart.'],
            ['Set amount and time', 'Step 2: choose the monthly amount, the duration and a start date. The box shows how many units your first instalment buys.'],
            ['Review and start', 'Step 3: check the summary and press "Confirm and start virtual SIP". The first instalment is invested on the start date.'],
            ['Watch it grow', 'Move the market date forward. Each month a new instalment buys units at that month\'s NAV.'],
            ['Manage it', 'In My SIPs you can pause, cancel, redeem units and read every instalment.'],
          ]} />
          <button className="btn primary" onClick={() => go('sip', { tab: 'start' })}>Go to SIP Investment</button>
        </Card>
      )}
      {tab === 'faq' && (
        <Card title="Frequently asked questions">
          <div className="faq">{FAQ.map((f, i) => <details key={i}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
        </Card>
      )}
      {tab === 'glossary' && (
        <Card title="Financial terms glossary">
          <label className="search"><Icon name="search" size={16} /><input id="glossary-search" type="search" placeholder="Search a term" value={g} onChange={(e) => setG(e.target.value)} /></label>
          <dl className="gloss">{terms.map((t) => <div key={t.term}><dt>{t.term}</dt><dd>{t.text}</dd></div>)}{terms.length === 0 && <p className="muted">No matching term.</p>}</dl>
        </Card>
      )}
      <ResetModal open={reset} onClose={() => setReset(false)} />
    </div>
  )
}
