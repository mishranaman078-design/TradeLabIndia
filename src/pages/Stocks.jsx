import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { STOCKS, STOCK_MAP, SECTORS, INDEX_FILTERS, matchesIndex } from '../data/stocks.js'
import { getDayChange, getStockHistory, getDataSource } from '../services/marketData.js'
import { inr } from '../lib/format.js'
import { PageHeader, DataStamp } from '../components/Layout.jsx'
import { Card, Change, Empty } from '../components/ui.jsx'
import { Label } from '../components/InfoTip.jsx'
import { Sparkline } from '../components/Charts.jsx'
import Icon from '../components/Icons.jsx'

const PAGE = 40
const SORTS = [
  ['cap', 'Largest first'], ['az', 'Name A to Z'], ['pct-desc', 'Biggest gain'], ['pct-asc', 'Biggest fall'], ['price-desc', 'Price: high to low'], ['price-asc', 'Price: low to high'],
]
const CAP_ORDER = STOCKS.map((s) => s).sort((a, b) => b.basePrice * b.sharesCr - a.basePrice * a.sharesCr).reduce((m, s, i) => ((m[s.symbol] = i), m), {})

export default function Stocks() {
  const { data, selectStock, act } = useApp()
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState('all')
  const [filter, setFilter] = useState('all')
  const [sector, setSector] = useState('all')
  const [sort, setSort] = useState('cap')
  const [shown, setShown] = useState(PAGE)
  const dq = useDeferredValue(q)
  const src = getDataSource()

  const matched = useMemo(() => {
    const t = dq.trim().toLowerCase()
    return STOCKS.filter((s) => {
      if (t && !s.search.includes(t)) return false
      if (!matchesIndex(s, idx)) return false
      if (sector !== 'all' && s.sector !== sector) return false
      if (filter === 'watch' && !data.watchlist.includes(s.symbol)) return false
      return true
    })
  }, [dq, idx, sector, filter, data.watchlist])
  // Prices are only computed for the rows that need them (all matches when sorting or filtering by price moves).
  const needAll = (sort !== 'cap' && sort !== 'az') || filter === 'up' || filter === 'down'
  const list = useMemo(() => {
    let arr = matched
    if (needAll) {
      arr = arr.map((s) => ({ ...s, ...getDayChange(s.symbol, data.simDate) }))
      if (filter === 'up') arr = arr.filter((s) => s.pct > 0)
      if (filter === 'down') arr = arr.filter((s) => s.pct < 0)
    }
    const by = {
      cap: (a, b) => CAP_ORDER[a.symbol] - CAP_ORDER[b.symbol],
      az: (a, b) => a.name.localeCompare(b.name),
      'pct-desc': (a, b) => b.pct - a.pct, 'pct-asc': (a, b) => a.pct - b.pct,
      'price-desc': (a, b) => b.price - a.price, 'price-asc': (a, b) => a.price - b.price,
    }[sort]
    return [...arr].sort(by)
  }, [matched, needAll, sort, filter, data.simDate])
  const rows = useMemo(() => list.slice(0, shown).map((s) => {
    const d = s.price !== undefined ? s : { ...s, ...getDayChange(s.symbol, data.simDate) }
    return { ...d, spark: getStockHistory(s.symbol, data.simDate, 30).map((x) => x.value) }
  }), [list, shown, data.simDate])
  useEffect(() => setShown(PAGE), [dq, idx, sector, filter, sort])

  const watch = useMemo(() => data.watchlist.filter((s) => STOCK_MAP[s]).map((sym) => ({ ...STOCK_MAP[sym], ...getDayChange(sym, data.simDate), spark: getStockHistory(sym, data.simDate, 30).map((x) => x.value) })), [data.watchlist, data.simDate])

  return (
    <div className="page">
      <PageHeader title="Stock Market" sub={`Search ${STOCKS.length.toLocaleString('en-IN')} NSE-listed companies. Open any company to see its chart and place virtual trades.`}><DataStamp date={data.simDate} /></PageHeader>
      <div className="notice"><Icon name="info" size={15} /> <span><b>{src.name}.</b> {src.notice} Company names, symbols and index membership follow NSE lists; prices are made-up sample values.</span></div>

      {watch.length > 0 && (
        <section aria-labelledby="watch-h" className="watch-strip" data-testid="watch-strip">
          <div className="strip-head"><h2 id="watch-h" className="sec-title sm"><Icon name="star" size={15} fill /> Your watchlist <Label term="watchlist">&nbsp;</Label></h2></div>
          <div className="watch-row">
            {watch.map((s) => (
              <button key={s.symbol} className="watch-card" data-testid={`watch-${s.symbol}`} onClick={() => selectStock(s.symbol)}>
                <span className="wc-top"><b>{s.name}</b><small>{s.symbol}</small></span>
                <Sparkline values={s.spark} width={96} height={30} />
                <span className="wc-px"><b>{inr(s.price)}</b><Change value={s.pct} /></span>
              </button>
            ))}
          </div>
        </section>
      )}

      <Card className="explorer" data-tour="stock-explorer" id="stock-explorer">
        <div className="ex-top">
          <label className="search big"><Icon name="search" size={18} />
            <input id="stock-search" data-testid="stock-search" type="search" placeholder="Search by company name, symbol or sector" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search companies" />
          </label>
          <div className="sel-row">
            <label>Sector
              <select id="stock-sector" value={sector} onChange={(e) => setSector(e.target.value)}>
                <option value="all">All sectors</option>
                {SECTORS.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </label>
            <label>Sort by
              <select id="stock-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </label>
          </div>
        </div>
        <div className="chip-rows">
          <div className="chips scroll" role="group" aria-label="Index">
            {INDEX_FILTERS.map((f) => (
              <button key={f.key} id={`idx-${f.key}`} className={`chip ${idx === f.key ? 'on' : ''}`} aria-pressed={idx === f.key} onClick={() => setIdx(f.key)}>{f.label}</button>
            ))}
          </div>
          <div className="chips" role="group" aria-label="Quick filters">
            {[['all', 'All'], ['watch', 'Watchlist'], ['up', 'Gainers'], ['down', 'Losers']].map(([k, l]) => (
              <button key={k} id={`flt-${k}`} className={`chip ${filter === k ? 'on' : ''}`} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
        </div>
        <small className="muted count" id="stock-count" data-testid="stock-count" aria-live="polite">Showing {Math.min(shown, list.length).toLocaleString('en-IN')} of {list.length.toLocaleString('en-IN')} companies</small>
        <div className="list-head" aria-hidden="true"><span>Company</span><span>Sector</span><span>Last 30 days</span><span className="r">Price</span></div>
        <ul className="stock-list" id="stock-list">
          {list.length === 0 && <li className="none"><Empty icon="search" title="No companies found" text={filter === 'watch' ? 'Your watchlist is empty. Tap a star to add companies.' : 'Try a different name, symbol, sector or index.'} /></li>}
          {rows.map((s) => {
            const w = data.watchlist.includes(s.symbol)
            return (
              <li key={s.symbol} data-symbol={s.symbol}>
                <button className="star" aria-label={w ? `Remove ${s.name} from watchlist` : `Add ${s.name} to watchlist`} aria-pressed={w} onClick={() => act.watch(s.symbol)}><Icon name="star" size={17} fill={w} /></button>
                <button className="stock-btn" onClick={() => selectStock(s.symbol)} data-testid={`stock-${s.symbol}`} aria-label={`Open ${s.name}`}>
                  <span className="nm"><b>{s.name}</b><small>{s.symbol} · {s.tags[0] || s.cap}</small></span>
                  <span className="sec">{s.sector}</span>
                  <span className="sp"><Sparkline values={s.spark} width={92} height={28} /></span>
                  <span className="px"><b>{inr(s.price)}</b><Change value={s.pct} /></span>
                </button>
              </li>
            )
          })}
          {list.length > shown && (
            <li className="more"><button className="btn ghost" id="btn-show-more" data-testid="btn-show-more" onClick={() => setShown((n) => n + PAGE * 2)}>Show {Math.min(PAGE * 2, list.length - shown)} more</button></li>
          )}
        </ul>
      </Card>
    </div>
  )
}
