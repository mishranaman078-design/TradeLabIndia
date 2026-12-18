import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { STOCK_MAP } from '../data/stocks.js'
import { getDayChange, get52Week, getVolatility, getDayRange, getStockBars, CHART_RANGES, getDataSource } from '../services/marketData.js'
import { holdingsView } from '../store/engine.js'
import { inr, inrCr, num, signedInr } from '../lib/format.js'
import { fmtDate } from '../lib/dates.js'
import { Card, Change, PL, Empty } from '../components/ui.jsx'
import { Label } from '../components/InfoTip.jsx'
import { DataStamp } from '../components/Layout.jsx'
import PriceChart, { ChartSkeleton, ChartEmpty } from '../components/PriceChart.jsx'
import Icon from '../components/Icons.jsx'
import Modal from '../components/Modal.jsx'

export function TradePanel({ stock }) {
  const { data, act, notifyTrade, side, setSide, go } = useApp()
  const [qty, setQty] = useState('1')
  const [err, setErr] = useState('')
  const [confirm, setConfirm] = useState(false)
  const price = getDayChange(stock.symbol, data.simDate).price
  const owned = data.holdings[stock.symbol]?.qty || 0
  const q = Number(qty)
  const valid = Number.isInteger(q) && q >= 1
  const total = valid ? Math.round(q * price * 100) / 100 : 0
  const maxBuy = Math.floor(data.cash / price)
  const isBuy = side === 'buy'
  useEffect(() => { setErr('') }, [side, stock.symbol, qty])
  const check = () => {
    if (!valid) return setErr('Enter a whole number of shares (1 or more).')
    if (isBuy && total > data.cash) return setErr(`Not enough balance: ${q} share${q > 1 ? 's' : ''} cost ${inr(total)} but you have ${inr(data.cash)}.` + (maxBuy > 0 ? ` You can afford up to ${maxBuy}.` : ''))
    if (!isBuy && owned === 0) return setErr(`You do not own any ${stock.name} shares, so you cannot sell. Buy some first, or pick a company from My Portfolio.`)
    if (!isBuy && q > owned) return setErr(`You own only ${owned} share${owned > 1 ? 's' : ''} of ${stock.name}. You cannot sell ${q}.`)
    setConfirm(true)
  }
  const doIt = () => {
    const r = isBuy ? act.buy(stock.symbol, q) : act.sell(stock.symbol, q)
    setConfirm(false)
    if (r.ok) {
      const t = r.txn
      notifyTrade(r, isBuy ? `Bought ${q} share${q > 1 ? 's' : ''} of ${stock.name} for ${inr(t.amount)}` : `Sold ${q} share${q > 1 ? 's' : ''} of ${stock.name} for ${inr(t.amount)}`)
      setQty('1')
    } else { setErr(r.message); notifyTrade(r) }
  }
  return (
    <Card className="trade" data-tour="trade-panel" id="trade-panel">
      <div className="seg" role="tablist" aria-label="Buy or sell">
        <button id="tab-buy" data-tour="buy-tab" role="tab" aria-selected={isBuy} className={isBuy ? 'on buy' : ''} onClick={() => setSide('buy')}>Buy</button>
        <button id="tab-sell" data-tour="sell-tab" role="tab" aria-selected={!isBuy} className={!isBuy ? 'on sell' : ''} onClick={() => setSide('sell')}>Sell</button>
      </div>
      <dl className="kv tight">
        <div><dt>Price per share</dt><dd>{inr(price)}</dd></div>
        <div><dt>{isBuy ? <Label term="available-balance">Available balance</Label> : 'Shares you own'}</dt><dd id="trade-avail">{isBuy ? inr(data.cash) : num(owned)}</dd></div>
      </dl>
      <label className="field">Quantity (number of shares)
        <div className="qty">
          <button type="button" aria-label="Decrease" onClick={() => setQty(String(Math.max(1, (Number(qty) || 1) - 1)))}><Icon name="minus" size={16} /></button>
          <input id="qty-input" data-testid="qty-input" type="number" inputMode="numeric" min="1" step="1" value={qty} onChange={(e) => setQty(e.target.value)} />
          <button type="button" aria-label="Increase" onClick={() => setQty(String((Number(qty) || 0) + 1))}><Icon name="plus" size={16} /></button>
        </div>
      </label>
      <div className="chips">
        {[1, 5, 10].map((n) => <button key={n} type="button" className="chip" onClick={() => setQty(String(n))}>{n}</button>)}
        <button type="button" className="chip" onClick={() => setQty(String(Math.max(1, isBuy ? maxBuy : owned)))}>Max</button>
      </div>
      <div className="total-box">
        <span>Total {isBuy ? 'purchase' : 'sale'} amount</span>
        <b id="trade-total" data-testid="trade-total">{inr(total)}</b>
        {isBuy && valid && <small>Balance after: {inr(data.cash - total)}</small>}
        {!isBuy && valid && owned > 0 && <small>Shares left: {Math.max(owned - q, 0)}</small>}
      </div>
      {err && <div className="form-err" role="alert" id="trade-error"><Icon name="alert" size={16} /> {err}</div>}
      <button id="btn-trade-submit" data-testid="btn-trade-submit" data-tour="buy-button" className={`btn block ${isBuy ? 'primary' : 'danger'}`} onClick={check}>{isBuy ? 'Buy Shares' : 'Sell Shares'}</button>
      <p className="tiny">Virtual transaction. No real money is used.</p>
      <Modal open={confirm} onClose={() => setConfirm(false)} title={`Confirm virtual ${isBuy ? 'purchase' : 'sale'}`}
        footer={<><button className="btn ghost" onClick={() => setConfirm(false)}>Cancel</button><button id="btn-confirm" data-testid="btn-confirm" data-autofocus className={`btn ${isBuy ? 'primary' : 'danger'}`} onClick={doIt}>Confirm {isBuy ? 'Buy' : 'Sell'}</button></>}>
        <dl className="kv big">
          <div><dt>Company</dt><dd>{stock.name} ({stock.symbol})</dd></div>
          <div><dt>Quantity</dt><dd>{q} share{q > 1 ? 's' : ''}</dd></div>
          <div><dt>Price per share</dt><dd>{inr(price)}</dd></div>
          <div className="sum"><dt>Total {isBuy ? 'to pay' : 'you receive'}</dt><dd>{inr(total)}</dd></div>
          <div><dt>Balance after</dt><dd>{inr(isBuy ? data.cash - total : data.cash + total)}</dd></div>
        </dl>
        <p className="muted sm">This is a virtual transaction for learning. Prices are sample data and no real trade is placed.</p>
      </Modal>
    </Card>
  )
}

const RANGE_NOTE = {
  '1D': 'Today’s session, in 15-minute steps',
  '1W': 'Last 5 trading days, hourly',
  '1M': 'Last month, daily', '3M': 'Last 3 months, daily', '6M': 'Last 6 months, daily',
  '1Y': 'Last year', ALL: 'Everything in the sample dataset',
}

/** Loads chart data with an explicit loading / empty / error state. */
function useChartData(symbol, simDate, range) {
  const [st, setSt] = useState({ status: 'loading' })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    setSt({ status: 'loading' })
    const t = setTimeout(() => {
      try {
        const d = getStockBars(symbol, simDate, range)
        setSt(!d.line || d.line.length < 2 ? { status: 'empty' } : { status: 'ready', data: d })
      } catch { setSt({ status: 'error' }) }
    }, 160)
    return () => clearTimeout(t)
  }, [symbol, simDate, range, tick])
  return [st, () => setTick((x) => x + 1)]
}
function useChartHeight() {
  const get = () => (window.innerWidth < 640 ? 300 : window.innerWidth < 1100 ? 380 : 440)
  const [h, setH] = useState(get)
  useEffect(() => { const f = () => setH(get()); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  return h
}

export default function StockDetail() {
  const { data, symbol, act, go } = useApp()
  const stock = STOCK_MAP[symbol] || STOCK_MAP.RELIANCE
  const [range, setRange] = useState('1M')
  const [mode, setMode] = useState('line')
  const [st, retry] = useChartData(stock.symbol, data.simDate, range)
  const height = useChartHeight()
  const cur = { ...stock, ...getDayChange(stock.symbol, data.simDate) }
  const w52 = get52Week(stock.symbol, data.simDate)
  const day = getDayRange(stock.symbol, data.simDate)
  const vol = getVolatility(stock.symbol, data.simDate)
  const watched = data.watchlist.includes(stock.symbol)
  const holding = useMemo(() => holdingsView(data).find((h) => h.symbol === stock.symbol), [data, stock.symbol])
  const src = getDataSource()
  const chd = st.status === 'ready' ? st.data : null
  const first = chd ? (chd.unit === 'intraday' ? chd.ref : chd.line[0].value) : null
  const last = chd ? chd.line[chd.line.length - 1].value : null
  const periodPct = chd ? ((last - chd.ref) / chd.ref) * 100 : 0

  return (
    <div className="page stock-page">
      <button className="back" id="btn-back-stocks" onClick={() => go('stocks')}><Icon name="arrowLeft" size={16} /> All stocks</button>

      <header className="sd-head">
        <div className="sd-title">
          <div>
            <h1 id="stock-name">{stock.name}</h1>
            <div className="sd-tags">
              <span className="tag">NSE: {stock.symbol}</span>
              {stock.tags.map((t) => <span key={t} className="tag idx">{t}</span>)}
              <span className="tag">{stock.sector}</span>
            </div>
          </div>
          <button className={`btn ${watched ? 'primary-ghost' : 'ghost'}`} onClick={() => act.watch(stock.symbol)} id="btn-watch" aria-pressed={watched}><Icon name="star" size={15} fill={watched} /> {watched ? 'In watchlist' : 'Add to watchlist'}</button>
        </div>
        <div className="d-price">
          <b id="stock-price" data-testid="stock-price">{inr(cur.price)}</b>
          <Change value={cur.pct} amount={cur.abs} />
          <span className="muted sm">today, vs previous close {inr(cur.prev)}</span>
        </div>
        <DataStamp date={data.simDate} />
      </header>

      <div className="sd-grid">
        <Card className="chart-card" data-tour="stock-chart" id="stock-chart">
          <div className="chart-bar">
            <div className="ranges" role="group" aria-label="Time period">
              {CHART_RANGES.map((k) => (
                <button key={k} id={`range-${k}`} data-testid={`range-${k}`} className={`rng ${range === k ? 'on' : ''}`} aria-pressed={range === k} onClick={() => setRange(k)}>{k}</button>
              ))}
            </div>
            <div className="seg mini" role="group" aria-label="Chart type">
              <button id="mode-line" className={mode === 'line' ? 'on' : ''} aria-pressed={mode === 'line'} onClick={() => setMode('line')}><Icon name="trend" size={14} /> Line</button>
              <button id="mode-candle" className={mode === 'candle' ? 'on' : ''} aria-pressed={mode === 'candle'} onClick={() => setMode('candle')}><Icon name="candles" size={14} /> Candles</button>
            </div>
          </div>
          <div className="chart-meta">
            <span className="muted sm">{RANGE_NOTE[range]}{mode === 'candle' && <> <Label term="candlestick">&nbsp;</Label></>}</span>
            {chd && <span className="sm" data-testid="range-change">{range} change: <Change value={periodPct} /></span>}
          </div>
          {st.status === 'loading' && <ChartSkeleton height={height} />}
          {st.status === 'empty' && <ChartEmpty height={height} />}
          {st.status === 'error' && <ChartEmpty height={height} title="Could not load the chart" text="Something went wrong while preparing the chart." onRetry={retry} />}
          {chd && <PriceChart data={chd} mode={mode} height={height} label={`${stock.name} price, ${RANGE_NOTE[range].toLowerCase()}`} />}
          <p className="chart-foot"><Icon name="info" size={13} /> <span><b>{src.name}</b>, not live. {range === '1D' || range === '1W' ? <>The {range} chart is a <Label term="intraday">simulated intraday</Label> path ending at the sample closing price. </> : null}{mode === 'candle' ? 'Candles show open, high, low and close. ' : ''}Hover or tap the chart to read a price.</span></p>
        </Card>

        <aside className="sd-side">
          <TradePanel stock={stock} />
          {holding && (
            <Card className="position" id="position-card">
              <h3>Your position</h3>
              <dl className="kv tight">
                <div><dt>Shares you own</dt><dd>{num(holding.qty)}</dd></div>
                <div><dt>Market value</dt><dd>{inr(holding.value)}</dd></div>
                <div><dt>Profit / Loss</dt><dd><PL value={holding.pl}>{signedInr(holding.pl)}</PL> <Change value={holding.plPct} /></dd></div>
              </dl>
              <button className="linkbtn" onClick={() => go('portfolio')}>View in My Portfolio <Icon name="arrowRight" size={13} /></button>
            </Card>
          )}
        </aside>

        <div className="sd-info">
          <Card title="Key numbers">
            <dl className="kv grid stats">
              <div><dt><Label term="prev-close">Previous close</Label></dt><dd>{inr(cur.prev)}</dd></div>
              <div><dt><Label term="day-range">Today’s range</Label></dt><dd>{inr(day.low)} – {inr(day.high)}</dd></div>
              <div><dt><Label term="52-week">52-week high</Label></dt><dd>{inr(w52.high)}</dd></div>
              <div><dt><Label term="52-week">52-week low</Label></dt><dd>{inr(w52.low)}</dd></div>
              <div><dt><Label term="market-cap">Market cap</Label></dt><dd>~{inrCr(cur.price * stock.sharesCr)}</dd></div>
              <div><dt><Label term="volatility">Volatility</Label></dt><dd><span className={`vol ${vol.label.toLowerCase()}`}>{vol.label}</span> <small className="muted">({vol.pct.toFixed(0)}% a year)</small></dd></div>
            </dl>
          </Card>
          <Card title={`About ${stock.name}`}>
            <p className="about-text">{stock.name} is a <b>{stock.cap.toLowerCase()}</b> company in the <b>{stock.sector}</b> sector, listed on the {stock.flags & 2 ? 'NSE and BSE' : 'NSE'} under the symbol <b>{stock.symbol}</b>.
              {stock.tags.length > 0 ? <> It is part of the {stock.tags.join(', ')} {stock.tags.length > 1 ? 'indices' : 'index'}.</> : ' It is not part of the large Nifty or Sensex indices.'}</p>
            <dl className="kv grid stats">
              <div><dt>Sector</dt><dd>{stock.sector}</dd></div>
              <div><dt><Label term="cap-size">Company size</Label></dt><dd>{stock.cap}</dd></div>
              <div><dt><Label term="nifty-sensex">Index</Label></dt><dd>{stock.tags.length ? stock.tags.join(', ') : 'Not in Nifty / Sensex'}</dd></div>
              <div><dt>Exchange</dt><dd>{stock.flags & 2 ? 'NSE and BSE' : 'NSE'}</dd></div>
            </dl>
            <p className="tiny">Company name, symbol and index membership follow NSE lists. Prices, market cap and volatility here are illustrative sample values.</p>
          </Card>
        </div>
      </div>
    </div>
  )
}
