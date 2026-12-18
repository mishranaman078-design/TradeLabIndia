/**
 * MARKET DATA SERVICE
 * ---------------------------------------------------------------------------
 * The whole app reads prices ONLY through the functions exported at the bottom
 * of this file. Nothing else in TradeLab knows where prices come from.
 *
 * Right now the active provider is the SAMPLE provider: prices are generated
 * from a fixed seed, so they are the same on every computer. They are NOT live
 * and NOT delayed exchange prices, and the UI says so everywhere.
 *
 * HOW TO PLUG IN A REAL (LEGITIMATE) DATA API LATER
 * ---------------------------------------------------------------------------
 * 1. Create a provider object with the same methods as `sampleProvider`
 *    (getStockPrice, getPrevClose, getStockHistory, getNav, getNavHistory).
 * 2. Fetch from your licensed API (e.g. an NSE-authorised vendor) into a cache
 *    first (the engine reads prices synchronously), then answer from the cache.
 * 3. Set `id`, `name`, `kind: 'live' | 'delayed'`, `asOf` and `notice`; the
 *    header badge and all timestamps in the UI update automatically.
 * 4. Call setMarketDataProvider(myProvider) once at start-up (see main.jsx).
 */
import { STOCK_MAP } from '../data/stocks.js'
import { FUND_MAP } from '../data/funds.js'
import { parseISO } from '../lib/dates.js'

const DAY = 86400000
const EPOCH = Date.UTC(2024, 0, 1)
export const SAMPLE_AS_OF = '2026-12-11' // Friday: the "last close" of the sample dataset
export const MAX_DATE = '2031-12-31'

const toIdx = (iso) => Math.round((parseISO(iso).getTime() - EPOCH) / DAY)
const toIso = (i) => new Date(EPOCH + i * DAY).toISOString().slice(0, 10)
const N = toIdx(MAX_DATE) + 1
const ANCHOR = toIdx(SAMPLE_AS_OF)
const isWE = (i) => {
  const w = new Date(EPOCH + i * DAY).getUTCDay()
  return w === 0 || w === 6
}
const clampIdx = (i) => Math.min(Math.max(i, 0), N - 1)
const tradingIdx = (i) => {
  i = clampIdx(i)
  while (i > 0 && isWE(i)) i--
  return i
}

// ---- deterministic pseudo-random walk (so every computer sees the same sample data) ----
function hashStr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function gaussian(rand) {
  let u = 0
  let v = 0
  while (u === 0) u = rand()
  while (v === 0) v = rand()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}
function buildSeries(seed, base, drift, vol, dec) {
  const rand = mulberry32(hashStr(seed))
  const raw = new Float64Array(N)
  let p = 100
  for (let i = 0; i < N; i++) {
    if (i > 0 && isWE(i)) {
      raw[i] = raw[i - 1] // markets closed on weekends: price stays flat
      continue
    }
    if (i > 0) p *= Math.exp(drift / 252 - 0.5 * vol * vol + vol * gaussian(rand))
    raw[i] = p
  }
  const k = base / raw[ANCHOR]
  const f = 10 ** dec
  const out = new Float64Array(N)
  for (let i = 0; i < N; i++) out[i] = Math.round(raw[i] * k * f) / f
  return out
}
const cache = new Map()
const stockSeries = (sym) => {
  const key = 'S:' + sym
  if (!cache.has(key)) {
    const s = STOCK_MAP[sym]
    if (!s) throw new Error('Unknown stock ' + sym)
    cache.set(key, buildSeries(key, s.basePrice, s.drift, s.vol, 2))
  }
  return cache.get(key)
}
const navSeries = (id) => {
  const key = 'F:' + id
  if (!cache.has(key)) {
    const f = FUND_MAP[id]
    if (!f) throw new Error('Unknown fund ' + id)
    cache.set(key, buildSeries(key, f.baseNav, f.drift, f.vol, 4))
  }
  return cache.get(key)
}

export const sampleProvider = {
  id: 'sample',
  name: 'TradeLab Sample Dataset',
  kind: 'sample',
  asOf: SAMPLE_AS_OF,
  notice:
    'Illustrative sample data made for learning. These are not live or delayed NSE prices, and dates after the "as of" date are simulated.',
  getStockPrice: (symbol, iso) => stockSeries(symbol)[tradingIdx(toIdx(iso))],
  getPrevClose: (symbol, iso) => stockSeries(symbol)[tradingIdx(tradingIdx(toIdx(iso)) - 1)],
  getStockHistory(symbol, iso, days) {
    const s = stockSeries(symbol)
    const end = tradingIdx(toIdx(iso))
    const out = []
    for (let i = Math.max(0, end - days); i <= end; i++) if (!isWE(i)) out.push({ date: toIso(i), value: s[i] })
    return out
  },
  getNav: (fundId, iso) => navSeries(fundId)[clampIdx(toIdx(iso))],
  getNavHistory(fundId, iso, days, step = 1) {
    const s = navSeries(fundId)
    const end = clampIdx(toIdx(iso))
    const out = []
    for (let i = Math.max(0, end - days); i <= end; i += step) out.push({ date: toIso(i), value: s[i] })
    if (out[out.length - 1]?.date !== toIso(end)) out.push({ date: toIso(end), value: s[end] })
    return out
  },
}

let provider = sampleProvider
export const setMarketDataProvider = (p) => {
  provider = p
}
export const getDataSource = () => provider

// ---------------------------------------------------------------------------------------------------------------------
// Candles and intraday bars (SAMPLE). The sample dataset only has one closing price per day, so the day's path
// (open, 15-minute bars, high, low) is a deterministic simulated path that starts at the open and ends exactly at
// the close. It is labelled as simulated in the UI. A real provider would return real exchange bars instead.
// ---------------------------------------------------------------------------------------------------------------------
const STEPS = 25 // 09:15 to 15:30 in 15-minute bars
const R2 = (x) => Math.round(x * 100) / 100
const dayCache = new Map()
function dayPath(sym, i) {
  const key = sym + ':' + i
  let r = dayCache.get(key)
  if (r) return r
  const s = stockSeries(sym)
  const vol = STOCK_MAP[sym].vol
  const prev = s[tradingIdx(i - 1)]
  const close = s[i]
  const rand = mulberry32(hashStr('D:' + key))
  const open = R2(prev * Math.exp(vol * 0.25 * gaussian(rand)))
  const sig = (vol * 0.9) / Math.sqrt(STEPS)
  const w = [0]
  for (let k = 1; k <= STEPS; k++) w.push(w[k - 1] + sig * gaussian(rand))
  const lnr = Math.log(close / open)
  const pts = new Float64Array(STEPS + 1)
  for (let k = 0; k <= STEPS; k++) pts[k] = k === 0 ? open : k === STEPS ? close : R2(open * Math.exp((lnr * k) / STEPS + (w[k] - (k / STEPS) * w[STEPS])))
  const wk = new Float32Array(STEPS * 2)
  for (let k = 0; k < wk.length; k++) wk[k] = rand()
  r = { pts, wk, vol, prev }
  dayCache.set(key, r)
  return r
}
/** The 25 fifteen-minute bars of a trading day. */
function dayBars(sym, i) {
  const { pts, wk, vol } = dayPath(sym, i)
  const date = toIso(i)
  const out = []
  for (let k = 0; k < STEPS; k++) {
    const o = pts[k]
    const c = pts[k + 1]
    out.push({ date, minute: 555 + 15 * k, o, c, h: R2(Math.max(o, c) * (1 + vol * 0.1 * wk[2 * k])), l: R2(Math.min(o, c) * (1 - vol * 0.1 * wk[2 * k + 1])) })
  }
  return out
}
function dayOHLC(sym, i) {
  const b = dayBars(sym, i)
  let h = -Infinity
  let l = Infinity
  for (const x of b) { if (x.h > h) h = x.h; if (x.l < l) l = x.l }
  return { date: toIso(i), o: b[0].o, h, l, c: b[b.length - 1].c }
}
const agg = (arr, extra = {}) => ({ ...extra, date: arr[0].date, endDate: arr[arr.length - 1].date, minute: arr[0].minute, o: arr[0].o, c: arr[arr.length - 1].c, h: Math.max(...arr.map((x) => x.h)), l: Math.min(...arr.map((x) => x.l)) })
const chunk = (arr, n) => { const o = []; for (let i = 0; i < arr.length; i += n) o.push(arr.slice(i, i + n)); return o }
const tradingDays = (end, count) => { const o = []; for (let i = end; o.length < count && i >= 0; i--) if (!isWE(i)) o.unshift(i); return o }

export const CHART_RANGES = ['1D', '1W', '1M', '3M', '6M', '1Y', 'ALL']
const RANGE_DAYS = { '1M': 21, '3M': 63, '6M': 126, '1Y': 252 }

sampleProvider.getDayRange = (symbol, iso) => { const d = dayOHLC(symbol, tradingIdx(toIdx(iso))); return { high: d.h, low: d.l, open: d.o } }
sampleProvider.getStockBars = (symbol, iso, range) => {
  const end = tradingIdx(toIdx(iso))
  const prevClose = stockSeries(symbol)[tradingIdx(end - 1)]
  let bars
  let line
  let unit
  let ref
  if (range === '1D') {
    unit = 'intraday'
    bars = dayBars(symbol, end)
    line = [{ date: bars[0].date, minute: 555, value: bars[0].o }, ...bars.map((b) => ({ date: b.date, minute: b.minute + 15, value: b.c }))]
    ref = prevClose
  } else if (range === '1W') {
    unit = 'hourly'
    bars = tradingDays(end, 5).flatMap((i) => chunk(dayBars(symbol, i), 4).map((g) => agg(g)))
    line = [{ date: bars[0].date, minute: bars[0].minute, value: bars[0].o }, ...bars.map((b) => ({ date: b.date, minute: b.minute, value: b.c, end: true }))]
    ref = bars[0].o
  } else {
    const days = range === 'ALL' ? tradingDays(end, 100000) : tradingDays(end, RANGE_DAYS[range])
    const daily = days.map((i) => dayOHLC(symbol, i))
    const weekly = range === 'ALL' || range === '1Y'
    unit = weekly ? 'weekly' : 'daily'
    bars = weekly ? chunk(daily, 5).map((g) => agg(g)) : daily
    line = (range === 'ALL' ? bars : daily).map((b) => ({ date: b.date, value: b.c }))
    ref = days.length ? stockSeries(symbol)[tradingIdx(days[0] - 1)] : prevClose
    if (range === 'ALL') ref = daily[0].o
  }
  return { range, unit, bars, line, ref, simulated: true }
}
export const getStockBars = (symbol, iso, range) => provider.getStockBars(symbol, iso, range)
export const getDayRange = (symbol, iso) => provider.getDayRange(symbol, iso)

export const getStockPrice = (symbol, iso) => provider.getStockPrice(symbol, iso)
export const getStockHistory = (symbol, iso, days) => provider.getStockHistory(symbol, iso, days)
export const getNav = (fundId, iso) => provider.getNav(fundId, iso)
export const getNavHistory = (fundId, iso, days, step) => provider.getNavHistory(fundId, iso, days, step)

/** Price change versus the previous trading day's close. */
export function getDayChange(symbol, iso) {
  const price = provider.getStockPrice(symbol, iso)
  const prev = provider.getPrevClose(symbol, iso)
  const abs = Math.round((price - prev) * 100) / 100
  return { price, prev, abs, pct: prev ? (abs / prev) * 100 : 0 }
}
/** 52-week high/low from the data (about 365 calendar days). */
export function get52Week(symbol, iso) {
  const h = provider.getStockHistory(symbol, iso, 365).map((x) => x.value)
  return { high: Math.max(...h), low: Math.min(...h) }
}
/** Annualised volatility (%) over the last ~90 days, plus a beginner label. */
export function getVolatility(symbol, iso) {
  const h = provider.getStockHistory(symbol, iso, 120).map((x) => x.value)
  const rets = []
  for (let i = 1; i < h.length; i++) rets.push(Math.log(h[i] / h[i - 1]))
  const mean = rets.reduce((a, b) => a + b, 0) / (rets.length || 1)
  const variance = rets.reduce((a, b) => a + (b - mean) ** 2, 0) / (rets.length || 1)
  const ann = Math.sqrt(variance) * Math.sqrt(252) * 100
  const label = ann < 18 ? 'Low' : ann < 28 ? 'Medium' : 'High'
  return { pct: ann, label }
}
/** Percentage change in NAV over the last `days` calendar days. */
export function getNavChange(fundId, iso, days) {
  const now = provider.getNav(fundId, iso)
  const earlier = provider.getNav(fundId, toIso(clampIdx(toIdx(iso) - days)))
  return earlier ? ((now - earlier) / earlier) * 100 : 0
}
