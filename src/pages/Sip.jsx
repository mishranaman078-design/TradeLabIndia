import { useMemo, useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { FUNDS, FUND_MAP, FUND_GROUPS } from '../data/funds.js'
import { getNav, getNavHistory, getNavChange } from '../services/marketData.js'
import { sipView, sipSchedule, SIP_LIMITS } from '../store/engine.js'
import { inr, signedInr, pct, num, r2, inrShort } from '../lib/format.js'
import { addMonths, addDays, fmtDate, fmtShort, fmtMonthYear } from '../lib/dates.js'
import { PageHeader, DataStamp } from '../components/Layout.jsx'
import { Card, StatCard, Change, PL, Empty } from '../components/ui.jsx'
import { Label } from '../components/InfoTip.jsx'
import { AreaChart, LineChart, SERIES_COLORS } from '../components/Charts.jsx'
import Icon from '../components/Icons.jsx'
import Modal from '../components/Modal.jsx'

const DURATIONS = [3, 6, 12, 18, 24, 36, 48, 60]
const AMOUNTS = [500, 1000, 2000, 5000, 10000, 25000]
const tabs = [['start', 'Discover & start', 'repeat'], ['portfolio', 'My SIPs', 'briefcase'], ['calc', 'SIP Calculator', 'target']]

const FUND_RANGES = [['6M', 182, 3], ['1Y', 365, 7], ['3Y', 1095, 14], ['ALL', 4000, 21]]
const STEP_NAMES = ['Choose a fund', 'Plan your SIP', 'Review and start']

function FundPanel({ fund, simDate, onNext }) {
  const [rk, setRk] = useState('1Y')
  const [, days, step] = FUND_RANGES.find((r) => r[0] === rk)
  const hist = useMemo(() => getNavHistory(fund.id, simDate, days, step), [fund.id, simDate, days, step])
  const nav = getNav(fund.id, simDate)
  const chg = hist.length > 1 ? ((hist[hist.length - 1].value - hist[0].value) / hist[0].value) * 100 : 0
  return (
    <aside className="fund-panel" id="fund-panel" data-testid="fund-panel">
      <div className="fp-head">
        <span className="tag warn">Illustrative demo fund</span>
        <h3 id="fund-panel-name">{fund.name}</h3>
        <div className="fp-tags"><span className="tag">{fund.category}</span><span className="tag">{fund.group}</span><span className="tag risk"><Label term="risk-level">Risk: {fund.risk}</Label></span></div>
      </div>
      <div className="nav-hero" data-tour="sip-nav" id="sip-nav">
        <div><span className="k"><Label term="nav">Current NAV (illustrative)</Label></span><b id="fund-panel-nav">{inr(nav, 4)}</b><small>price of 1 unit</small></div>
        <div className="r"><span className="k">{rk} change</span><Change value={chg} /></div>
      </div>
      <div className="ranges small" role="group" aria-label="NAV period">
        {FUND_RANGES.map(([k]) => <button key={k} className={`rng ${rk === k ? 'on' : ''}`} aria-pressed={rk === k} onClick={() => setRk(k)}>{k}</button>)}
      </div>
      <AreaChart points={hist} height={230} fmtX={(d, full) => (full ? fmtDate(d) : rk === '6M' ? fmtShort(d) : fmtMonthYear(d))} fmtY={(v) => '₹' + v.toFixed(v < 100 ? 1 : 0)} fmtTip={(v) => inr(v, 4)} label={`${fund.name} NAV, ${rk}`} />
      <p className="fp-blurb">{fund.blurb}</p>
      <p className="tiny">NAV history is sample data for learning, not a real fund's record. Past performance does not guarantee future returns.</p>
      <button id="btn-sip-next" data-testid="btn-sip-next" className="btn primary lg block" onClick={onNext}>Continue with this fund <Icon name="arrowRight" size={16} /></button>
    </aside>
  )
}

function StartSip() {
  const { data, act, notifyTrade, setSipTab, toast } = useApp()
  const [step, setStep] = useState(1)
  const [fundId, setFundId] = useState('TLBC')
  const [fq, setFq] = useState('')
  const [fg, setFg] = useState('All')
  const [fs, setFs] = useState('name')
  const [monthly, setMonthly] = useState('5000')
  const [months, setMonths] = useState('12')
  const [start, setStart] = useState(data.simDate)
  const [err, setErr] = useState('')
  const fund = FUND_MAP[fundId]
  const fundList = useMemo(() => {
    const RISK = { Low: 0, 'Low to Moderate': 1, Moderate: 2, 'Moderately High': 3, High: 4, 'Very High': 5 }
    const t = fq.trim().toLowerCase()
    const arr = FUNDS.filter((f) => (fg === 'All' || f.group === fg) && (!t || `${f.name} ${f.category} ${f.group} ${f.risk}`.toLowerCase().includes(t)))
      .map((f) => ({ ...f, nav: getNav(f.id, data.simDate), y1: getNavChange(f.id, data.simDate, 365) }))
    const by = { name: (a, b) => a.name.localeCompare(b.name), 'ret-desc': (a, b) => b.y1 - a.y1, 'ret-asc': (a, b) => a.y1 - b.y1, 'risk-asc': (a, b) => RISK[a.risk] - RISK[b.risk] || a.name.localeCompare(b.name), 'risk-desc': (a, b) => RISK[b.risk] - RISK[a.risk] || a.name.localeCompare(b.name) }[fs]
    return arr.sort(by)
  }, [fq, fg, fs, data.simDate])
  const minD = addMonths(data.simDate, -SIP_LIMITS.pastMonths)
  const maxD = addMonths(data.simDate, SIP_LIMITS.futureMonths)
  const amt = Number(monthly)
  const nMonths = Number(months)
  const okAmt = Number.isInteger(amt) && amt >= SIP_LIMITS.minAmount && amt <= SIP_LIMITS.maxAmount
  const startNav = getNav(fundId, start || data.simDate)
  const units1 = okAmt ? Math.round((amt / startNav) * 1000) / 1000 : 0
  const dates = start ? sipSchedule(start, nMonths) : []
  const dueNow = dates.filter((d) => d <= data.simDate).length

  const validate = () => {
    if (!okAmt) return `Monthly amount must be a whole number between ${inr(SIP_LIMITS.minAmount, 0)} and ${inr(SIP_LIMITS.maxAmount, 0)}.`
    if (!start || start < minD || start > maxD) return `Choose a start date between ${fmtDate(minD)} and ${fmtDate(maxD)}.`
    if (dueNow * amt > data.cash) return `A start date in the past charges ${dueNow} instalment${dueNow > 1 ? 's' : ''} right away (${inr(dueNow * amt)}), more than your balance of ${inr(data.cash)}. Choose a later date or smaller amount.`
    return ''
  }
  const toStep = (n) => { setErr(''); setStep(n); document.getElementById('sip-form')?.scrollIntoView({ block: 'start', behavior: 'smooth' }) }
  const next2 = () => { const e = validate(); if (e) return setErr(e); toStep(3) }
  const begin = () => {
    const e = validate()
    if (e) return setErr(e)
    const r = act.startSip({ fundId, monthly: amt, months: nMonths, startDate: start })
    if (!r.ok) { setErr(r.message); return notifyTrade(r) }
    toast({ type: 'success', title: `SIP started in ${fund.name}`, message: r.stats.done ? `${r.stats.done} instalment${r.stats.done > 1 ? 's' : ''} invested so far.` : `First instalment on ${fmtDate(start)}.` })
    setSipTab('portfolio')
  }
  return (
    <div className="sip-start" data-tour="sip-form" id="sip-form">
      <ol className="stepper" aria-label="Start a SIP in three steps">
        {STEP_NAMES.map((n, i) => (
          <li key={n} className={step === i + 1 ? 'cur' : step > i + 1 ? 'done' : ''} aria-current={step === i + 1 ? 'step' : undefined}>
            <button type="button" disabled={step <= i + 1} onClick={() => toStep(i + 1)} id={`sip-step-${i + 1}`}><span>{step > i + 1 ? <Icon name="check" size={13} strokeWidth={3} /> : i + 1}</span>{n}</button>
          </li>
        ))}
      </ol>

      {step === 1 && (
        <div className="sip-pick">
          <Card className="fund-picker" title="Discover demo mutual funds" right={<span className="tag warn">Illustrative demo funds</span>}>
            <div className="fund-tools">
              <label className="search"><Icon name="search" size={16} />
                <input id="fund-search" data-testid="fund-search" type="search" placeholder={`Search ${FUNDS.length} demo funds`} value={fq} onChange={(e) => setFq(e.target.value)} />
              </label>
              <div className="chips scroll" role="group" aria-label="Fund type">
                {['All', ...FUND_GROUPS].map((g) => <button key={g} type="button" className={`chip ${fg === g ? 'on' : ''}`} aria-pressed={fg === g} onClick={() => setFg(g)}>{g}</button>)}
              </div>
              <div className="sel-row">
                <label>Sort by
                  <select id="fund-sort" value={fs} onChange={(e) => setFs(e.target.value)}>
                    <option value="name">Name A to Z</option>
                    <option value="ret-desc">1-year change: high to low</option>
                    <option value="ret-asc">1-year change: low to high</option>
                    <option value="risk-asc">Risk: low to high</option>
                    <option value="risk-desc">Risk: high to low</option>
                  </select>
                </label>
                <small className="muted count" id="fund-count" aria-live="polite">{fundList.length} of {FUNDS.length} funds</small>
              </div>
            </div>
            <div className="picked" id="fund-picked" data-testid="fund-picked"><Icon name="check" size={14} /> <span>Selected: <b>{fund.name}</b> · {fund.category} · Risk: {fund.risk}</span><button id="btn-sip-continue-top" className="btn primary sm picked-next" onClick={() => toStep(2)}>Continue <Icon name="arrowRight" size={14} /></button></div>
            <div className="funds" role="radiogroup" aria-label="Mutual funds">
              {fundList.length === 0 && <p className="muted">No funds match. Try another word or type.</p>}
              {fundList.map((f) => (
                <button key={f.id} role="radio" aria-checked={fundId === f.id} id={`fund-${f.id}`} data-testid={`fund-${f.id}`} className={`fund ${fundId === f.id ? 'on' : ''}`} onClick={() => setFundId(f.id)}>
                  <span className="f-top"><b>{f.name}</b>{fundId === f.id && <Icon name="check" size={16} />}</span>
                  <small>{f.category} · Risk: {f.risk}</small>
                  <span className="f-nav">NAV {inr(f.nav, 4)} <Change value={f.y1} /> <em>1Y</em></span>
                  <span className="f-blurb">{f.blurb}</span>
                </button>
              ))}
            </div>
            <p className="muted sm"><Icon name="info" size={13} /> These funds are fictional, made for this simulator. They are not real products and cannot be invested in.</p>
          </Card>
          <FundPanel fund={fund} simDate={data.simDate} onNext={() => toStep(2)} />
        </div>
      )}

      {step === 2 && (
        <Card className="plan-card" title={`Plan your SIP in ${fund.short} Fund`} right={<button className="linkbtn" onClick={() => toStep(1)}>Change fund</button>}>
          <div className="form-grid">
            <label className="field">Monthly investment (₹)
              <input id="sip-amount" data-testid="sip-amount" type="number" min={SIP_LIMITS.minAmount} max={SIP_LIMITS.maxAmount} step="100" value={monthly} onChange={(e) => { setMonthly(e.target.value); setErr('') }} />
              <div className="chips">{AMOUNTS.map((a) => <button key={a} type="button" className={`chip ${amt === a ? 'on' : ''}`} onClick={() => { setMonthly(String(a)); setErr('') }}>{inr(a, 0)}</button>)}</div>
            </label>
            <label className="field">Investment duration
              <select id="sip-months" data-testid="sip-months" value={months} onChange={(e) => setMonths(e.target.value)}>
                {DURATIONS.map((d) => <option key={d} value={d}>{d} months{d >= 12 ? ` (${d / 12} yr${d > 12 ? 's' : ''})` : ''}</option>)}
              </select>
            </label>
            <label className="field">SIP start date
              <input id="sip-start" data-testid="sip-start" type="date" min={minD} max={maxD} value={start} onChange={(e) => { setStart(e.target.value); setErr('') }} />
              <small className="muted">Today in TradeLab is {fmtDate(data.simDate)}. Past dates show how a SIP would have done.</small>
            </label>
          </div>
          <div className="nav-box">
            <div className="nav-calc">
              <div><span><Label term="nav">NAV on start date</Label></span><b>{inr(startNav, 4)}</b><small>price of 1 unit</small></div>
              <div className="op">×</div>
              <div><span>Your instalment</span><b>{okAmt ? inr(amt, 0) : '—'}</b><small>÷ NAV = units</small></div>
              <div className="op">=</div>
              <div className="hl"><span><Label term="units">Units you get</Label></span><b id="sip-units-preview">{okAmt ? num(units1, 3) : '—'}</b><small>in the 1st instalment</small></div>
            </div>
            <p className="muted sm">Next month the NAV will be different, so the same {okAmt ? inr(amt, 0) : 'amount'} buys more units if the NAV falls and fewer if it rises. That is the idea behind a SIP.</p>
          </div>
          <div className="summary-strip">
            <div><span>Instalments</span><b>{nMonths}</b></div>
            <div><span>Total commitment</span><b>{okAmt ? inr(amt * nMonths, 0) : '—'}</b></div>
            <div><span>Ends around</span><b>{dates.length ? fmtDate(dates[dates.length - 1]) : '—'}</b></div>
            <div><span>Charged today</span><b>{okAmt ? inr(dueNow * amt, 0) : '—'}</b></div>
          </div>
          {err && <div className="form-err" role="alert" id="sip-error"><Icon name="alert" size={16} /> {err}</div>}
          <div className="step-btns">
            <button id="btn-sip-back" className="btn ghost lg" onClick={() => toStep(1)}><Icon name="arrowLeft" size={16} /> Back</button>
            <button id="btn-sip-next" data-testid="btn-sip-next" className="btn primary lg" onClick={next2}>Review <Icon name="arrowRight" size={16} /></button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card className="plan-card" title="Review your virtual SIP">
          <dl className="kv big review" id="sip-review">
            <div><dt>Fund</dt><dd>{fund.name}</dd></div>
            <div><dt>Category</dt><dd>{fund.category} · Risk: {fund.risk}</dd></div>
            <div><dt>Monthly instalment</dt><dd>{inr(amt)}</dd></div>
            <div><dt>Duration</dt><dd>{nMonths} months ({inr(amt * nMonths, 0)} in total)</dd></div>
            <div><dt>First instalment on</dt><dd>{fmtDate(start)}</dd></div>
            <div><dt>NAV on that day</dt><dd>{inr(startNav, 4)} → {num(units1, 3)} units</dd></div>
            <div className="sum"><dt>Charged right now</dt><dd>{inr(dueNow * amt)}</dd></div>
            <div><dt>Wallet balance after</dt><dd>{inr(data.cash - dueNow * amt)}</dd></div>
          </dl>
          <p className="muted sm">Each month the instalment buys units at that day's NAV. This is virtual money. Returns are estimates and are not guaranteed.</p>
          {err && <div className="form-err" role="alert" id="sip-error"><Icon name="alert" size={16} /> {err}</div>}
          <div className="step-btns">
            <button id="btn-sip-back" className="btn ghost lg" onClick={() => toStep(2)}><Icon name="arrowLeft" size={16} /> Back</button>
            <button id="btn-start-sip" data-testid="btn-start-sip" className="btn primary lg" onClick={begin}><Icon name="play" size={14} /> Confirm and start virtual SIP</button>
          </div>
        </Card>
      )}
    </div>
  )
}

function SipCard({ sip }) {
  const { data, act, toast, notifyTrade } = useApp()
  const [open, setOpen] = useState(false)
  const [ask, setAsk] = useState(null)
  const v = sip
  const series = useMemo(() => {
    const done = v.instalments.filter((i) => i.status === 'done')
    if (!done.length) return null
    const labels = []; const invested = []; const value = []
    let d = done[0].date
    while (d <= data.simDate) {
      let u = 0; let inv = 0
      for (const i of done) if (i.date <= d) { u += i.units; inv += i.amount }
      labels.push(d); invested.push(inv); value.push(r2(u * getNav(v.fundId, d)))
      d = addDays(d, 7)
    }
    if (labels[labels.length - 1] !== data.simDate) {
      const u = done.reduce((a, i) => a + i.units, 0)
      labels.push(data.simDate); invested.push(done.reduce((a, i) => a + i.amount, 0)); value.push(r2(u * getNav(v.fundId, data.simDate)))
    }
    return labels.length > 1 ? { labels, invested, value } : null
  }, [v, data.simDate])
  const statusLbl = { active: 'Active', paused: 'Paused', cancelled: 'Cancelled', completed: 'Completed', redeemed: 'Redeemed' }[v.status]
  const doAct = (kind) => {
    const r = kind === 'redeem' ? act.redeem(v.id) : act.sipStatus(v.id, kind)
    setAsk(null)
    if (!r.ok) return notifyTrade(r)
    toast({ type: 'success', title: { pause: 'SIP paused', resume: 'SIP resumed', cancel: 'SIP cancelled', redeem: `Redeemed ${inr(r.value)} to your wallet` }[kind], message: kind === 'pause' ? 'Instalments falling due while paused are skipped.' : kind === 'cancel' ? 'No more instalments will be charged. Your units stay invested until you redeem.' : undefined })
  }
  return (
    <div className="sipcard" data-testid={`sip-${v.id}`}>
      <div className="sip-head">
        <div><h3>{v.fundName}</h3><small>{v.fund.category} · {inr(v.monthly, 0)} / month · {v.months} months · started {fmtDate(v.startDate)}</small></div>
        <span className={`status ${v.status}`}>{statusLbl}</span>
      </div>
      <div className="sip-stats">
        <div><span>Total invested</span><b>{inr(v.invested)}</b></div>
        <div><span>Current value</span><b>{inr(v.value)}</b></div>
        <div><span><Label term="units">Units</Label></span><b>{num(v.units, 3)}</b></div>
        <div><span><Label term="nav">Current NAV</Label></span><b>{inr(v.nav, 4)}</b></div>
        <div><span><Label term="est-returns">Estimated P/L</Label></span><b><PL value={v.pl}>{signedInr(v.pl)}</PL> <Change value={v.plPct} /></b></div>
        <div><span>Instalments</span><b>{v.done} of {v.months} done{v.skipped ? ` · ${v.skipped} skipped` : ''}{v.missed ? ` · ${v.missed} missed` : ''}</b></div>
      </div>
      <div className="progress" aria-label={`${v.done} of ${v.months} instalments done`}><i style={{ width: `${(v.done / v.months) * 100}%` }} /></div>
      {v.nextDate && v.status === 'active' && <small className="muted">Next instalment: {fmtDate(v.nextDate)}</small>}
      {series && (
        <div className="sip-chart">
          <div className="legend-inline"><span><i style={{ background: SERIES_COLORS.invested }} />Amount invested</span><span><i style={{ background: SERIES_COLORS.value }} />Current value</span></div>
          <LineChart labels={series.labels} height={190} label="SIP invested amount versus value" fmtX={(d, full) => (full ? fmtDate(d) : fmtShort(d))} xTicks={4}
            series={[{ name: 'Invested', values: series.invested, color: SERIES_COLORS.invested, dash: '5 4' }, { name: 'Value', values: series.value, color: SERIES_COLORS.value, area: true }]} />
        </div>
      )}
      <div className="sip-actions">
        {v.status === 'active' && <button className="btn sm ghost" data-testid="sip-pause" onClick={() => doAct('pause')}><Icon name="pause" size={13} /> Pause</button>}
        {v.status === 'paused' && <button className="btn sm primary" data-testid="sip-resume" onClick={() => doAct('resume')}><Icon name="play" size={12} /> Resume</button>}
        {(v.status === 'active' || v.status === 'paused') && <button className="btn sm danger-ghost" data-testid="sip-cancel" onClick={() => setAsk('cancel')}><Icon name="x" size={13} /> Cancel SIP</button>}
        {v.units > 0 && <button className="btn sm ghost" data-testid="sip-redeem" onClick={() => setAsk('redeem')}>Redeem all units</button>}
        <button className="btn sm ghost" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Hide' : 'Show'} instalment history</button>
      </div>
      {open && (
        <div className="table-scroll">
          <table className="rtable compact">
            <thead><tr><th>#</th><th>Date</th><th>Status</th><th className="num"><Label term="nav">NAV</Label></th><th className="num">Units bought</th><th className="num">Amount</th></tr></thead>
            <tbody>
              {v.instalments.map((i) => (
                <tr key={i.n}>
                  <td data-label="#">{i.n}</td><td data-label="Date">{fmtDate(i.date)}</td>
                  <td data-label="Status"><span className={`ist ${i.status}`}>{i.status}</span></td>
                  <td className="num" data-label="NAV">{i.nav ? inr(i.nav, 4) : '—'}</td>
                  <td className="num" data-label="Units bought">{i.units ? num(i.units, 3) : '—'}</td>
                  <td className="num" data-label="Amount">{i.amount ? inr(i.amount) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={!!ask} onClose={() => setAsk(null)} title={ask === 'cancel' ? 'Cancel this SIP?' : 'Redeem all units?'}
        footer={<><button className="btn ghost" onClick={() => setAsk(null)}>Not now</button><button className="btn danger" data-testid="btn-confirm-sip-action" data-autofocus onClick={() => doAct(ask)}>{ask === 'cancel' ? 'Cancel SIP' : 'Redeem'}</button></>}>
        {ask === 'cancel'
          ? <p>No more instalments will be charged. Your {num(v.units, 3)} units stay invested at the current NAV until you redeem them.</p>
          : <p>You will receive about <b>{inr(v.value)}</b> ({num(v.units, 3)} units × {inr(v.nav, 4)}) in your virtual wallet. This also ends the SIP. Estimated gain/loss on this SIP: <b>{signedInr(v.pl)}</b>.</p>}
      </Modal>
    </div>
  )
}

function SipPortfolio() {
  const { data, summary: m, setSipTab } = useApp()
  const views = useMemo(() => data.sips.map((s) => sipView(data, s)), [data])
  const units = views.reduce((a, x) => a + x.units, 0)
  const plPct = m.sipPaid ? (m.sipPL / m.sipPaid) * 100 : 0
  // all SIPs together: money put in versus what the units are worth (redeemed SIPs are left out)
  const perf = useMemo(() => {
    const done = views.filter((v) => v.status !== 'redeemed').flatMap((v) => v.instalments.filter((i) => i.status === 'done').map((i) => ({ ...i, fundId: v.fundId })))
    if (!done.length) return null
    const labels = []; const invested = []; const value = []
    const at = (d) => {
      let inv = 0; let val = 0
      for (const i of done) if (i.date <= d) { inv += i.amount; val += i.units * getNav(i.fundId, d) }
      labels.push(d); invested.push(inv); value.push(r2(val))
    }
    let d = done.map((i) => i.date).sort()[0]
    while (d <= data.simDate) { at(d); d = addDays(d, 7) }
    if (labels[labels.length - 1] !== data.simDate) at(data.simDate)
    return labels.length > 1 ? { labels, invested, value } : null
  }, [views, data.simDate])
  return (
    <div data-tour="sip-portfolio" id="sip-portfolio">
      <div className="stat-grid four">
        <StatCard id="sip-total-invested" label={<Label term="sip-instalment">Total invested</Label>} icon="wallet" value={inr(m.sipPaid)} sub={`${views.length} SIP${views.length === 1 ? '' : 's'} · ${m.activeSips} active`} />
        <StatCard id="sip-current-value" label="Current value" icon="chart" value={inr(m.sipValue)} sub="Units × latest NAV" />
        <StatCard id="sip-pl" accent={m.sipPL > 0 ? 'up' : m.sipPL < 0 ? 'down' : ''} label={<Label term="est-returns">Estimated profit/loss</Label>} icon="trend" value={<PL value={m.sipPL}>{signedInr(m.sipPL)}</PL>} sub={pct(plPct) + ' · not guaranteed'} />
        <StatCard id="sip-units" label={<Label term="units">Accumulated units</Label>} icon="layers" value={num(units, 3)} sub="Across all SIPs" />
      </div>
      {perf && (
        <Card title="How your SIPs are doing" id="sip-performance" right={<span className="muted sm">All SIPs together</span>}>
          <div className="legend-inline"><span><i style={{ background: SERIES_COLORS.invested }} />Amount invested</span><span><i style={{ background: SERIES_COLORS.value }} />Current value</span></div>
          <LineChart labels={perf.labels} height={240} label="All SIPs: invested amount versus value" fmtX={(d, full) => (full ? fmtDate(d) : fmtShort(d))} xTicks={5}
            series={[{ name: 'Invested', values: perf.invested, color: SERIES_COLORS.invested, dash: '5 4' }, { name: 'Value', values: perf.value, color: SERIES_COLORS.value, area: true }]} />
        </Card>
      )}
      {views.length === 0 ? (
        <Card><Empty icon="repeat" title="No SIPs yet" text="Start a SIP to see your invested amount, units, current value and every instalment here." action={<button className="btn primary" onClick={() => setSipTab('start')}>Start your first SIP</button>} /></Card>
      ) : (
        <div className="sip-list">{[...views].reverse().map((v) => <SipCard key={v.id} sip={v} />)}</div>
      )}
    </div>
  )
}

function Calculator() {
  const [mo, setMo] = useState(5000)
  const [yrs, setYrs] = useState(10)
  const [rate, setRate] = useState(12)
  const calc = useMemo(() => {
    const i = rate / 100 / 12
    const fv = (n) => (i === 0 ? mo * n : mo * ((Math.pow(1 + i, n) - 1) / i) * (1 + i))
    const years = Array.from({ length: yrs + 1 }, (_, y) => y)
    return { years, invested: years.map((y) => mo * y * 12), value: years.map((y) => r2(fv(y * 12))), fv: fv(yrs * 12) }
  }, [mo, yrs, rate])
  const invested = mo * yrs * 12
  const gain = calc.fv - invested
  return (
    <div className="grid-1-2">
      <Card title="SIP calculator" id="sip-calculator">
        <p className="muted sm">Experiment with numbers. The real simulator uses NAV data. This calculator uses an assumed steady yearly return.</p>
        <div className="slider"><label htmlFor="calc-mo">Monthly investment <b>{inr(mo, 0)}</b></label><input id="calc-mo" type="range" min="500" max="100000" step="500" value={mo} onChange={(e) => setMo(+e.target.value)} /></div>
        <div className="slider"><label htmlFor="calc-yrs">Duration <b>{yrs} year{yrs > 1 ? 's' : ''}</b></label><input id="calc-yrs" type="range" min="1" max="30" step="1" value={yrs} onChange={(e) => setYrs(+e.target.value)} /></div>
        <div className="slider"><label htmlFor="calc-rate">Assumed yearly return <b>{rate}%</b></label><input id="calc-rate" type="range" min="1" max="30" step="0.5" value={rate} onChange={(e) => setRate(+e.target.value)} /></div>
        <div className="warn-box"><Icon name="alert" size={15} /> Returns are estimates and are not guaranteed. Real markets go up and down.</div>
      </Card>
      <Card title="Estimated growth">
        <div className="calc-out">
          <div><span>Amount invested</span><b id="calc-invested">{inr(invested, 0)}</b></div>
          <div><span><Label term="est-returns">Estimated returns</Label></span><b className="up" id="calc-gain">{inr(gain, 0)}</b></div>
          <div className="hl"><span>Estimated total value</span><b id="calc-total">{inr(calc.fv, 0)}</b></div>
        </div>
        <div className="legend-inline"><span><i style={{ background: SERIES_COLORS.invested }} />Amount invested</span><span><i style={{ background: SERIES_COLORS.value }} />Estimated value</span></div>
        <LineChart labels={calc.years} height={240} fmtX={(y) => `Yr ${y}`} label="Estimated SIP growth" xTicks={Math.min(6, yrs + 1)}
          series={[{ name: 'Invested', values: calc.invested, color: SERIES_COLORS.invested, dash: '5 4' }, { name: 'Estimated value', values: calc.value, color: SERIES_COLORS.value, area: true }]} />
        <p className="tiny">Formula: monthly amount × [((1 + r)ⁿ − 1) ÷ r] × (1 + r), where r = yearly return ÷ 12 and n = months. This is the power of <Label term="compound-interest">compounding</Label>.</p>
      </Card>
    </div>
  )
}

function Explainer() {
  return (
    <section className="sip-explain" data-tour="sip-explainer" id="sip-explainer" aria-labelledby="sip-what">
      <div className="se-copy">
        <h2 id="sip-what">What is a SIP?</h2>
        <p>A <b>Systematic Investment Plan</b> lets you invest a small, fixed amount in a mutual fund <b>every month</b>, instead of putting in a big amount once. Each instalment buys <b>units</b> of the fund at that day's price (the <b>NAV</b>).</p>
      </div>
      <ol className="se-points">
        <li><span><Icon name="calendar" size={20} /></span><b>Invest regularly</b><p>Same amount, same date every month. No need to time the market.</p></li>
        <li><span><Icon name="layers" size={20} /></span><b>Buy more when prices dip</b><p>A lower NAV means your money buys more units. A higher NAV buys fewer.</p></li>
        <li><span><Icon name="trend" size={20} /></span><b>Let time do the work</b><p>Over many months your units add up and can grow. Returns are never guaranteed.</p></li>
      </ol>
    </section>
  )
}

export default function Sip() {
  const { data, sipTab, setSipTab } = useApp()
  return (
    <div className="page">
      <PageHeader title="SIP Investment" sub="Practise investing a fixed amount every month in a demo mutual fund."><DataStamp date={data.simDate} compact /></PageHeader>
      <div className="notice"><Icon name="info" size={15} /> <span><b>Demo funds.</b> The TradeLab funds are illustrative, not real investable products. NAV values are sample data.</span></div>
      <Explainer />
      <div className="tabbar" role="tablist">
        {tabs.map(([k, l, ic]) => (
          <button key={k} id={`sip-tab-${k}`} role="tab" aria-selected={sipTab === k} className={sipTab === k ? 'on' : ''} onClick={() => setSipTab(k)}><Icon name={ic} size={15} /> {l}{k === 'portfolio' && data.sips.length > 0 ? <em>{data.sips.length}</em> : null}</button>
        ))}
      </div>
      {sipTab === 'start' && <StartSip />}
      {sipTab === 'portfolio' && <SipPortfolio />}
      {sipTab === 'calc' && <Calculator />}
    </div>
  )
}
