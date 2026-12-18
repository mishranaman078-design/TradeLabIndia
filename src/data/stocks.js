// The stock universe: ~2,570 NSE-listed companies. Names, symbols and index membership come from NSE-published lists
// (see scripts/build-universe.mjs). Prices, share counts and volatility are ILLUSTRATIVE sample values for this simulator.
// They are NOT live or delayed exchange prices.
import { UNIVERSE, UNIVERSE_COUNTS } from './universe.generated.js'

// Bit flags (same as scripts/build-universe.mjs)
export const IDX = { N50: 1, SENSEX: 2, NN50: 4, N100: 8, N200: 16, N500: 32, MID: 64, SML: 128 }

export const INDEX_FILTERS = [
  { key: 'all', label: 'All stocks' },
  { key: 'N50', label: 'Nifty 50', flag: IDX.N50 },
  { key: 'SENSEX', label: 'Sensex 30', flag: IDX.SENSEX },
  { key: 'NN50', label: 'Nifty Next 50', flag: IDX.NN50 },
  { key: 'N100', label: 'Nifty 100', flag: IDX.N100 },
  { key: 'N500', label: 'Nifty 500', flag: IDX.N500 },
  { key: 'MID', label: 'Midcap 150', flag: IDX.MID },
  { key: 'SML', label: 'Smallcap 250', flag: IDX.SML },
  { key: 'OTHER', label: 'Other listed' },
]

const capOf = (f) => (f & IDX.N100 ? 'Large cap' : f & IDX.MID ? 'Mid cap' : f & IDX.SML ? 'Small cap' : 'Micro / other')
const tagsOf = (f) => {
  const t = []
  if (f & IDX.N50) t.push('Nifty 50')
  if (f & IDX.SENSEX) t.push('Sensex 30')
  if (f & IDX.NN50) t.push('Nifty Next 50')
  if (!(f & IDX.N50) && !(f & IDX.NN50) && f & IDX.N100) t.push('Nifty 100')
  if (f & IDX.MID) t.push('Midcap 150')
  if (f & IDX.SML) t.push('Smallcap 250')
  return t
}

export const STOCKS = UNIVERSE.map(([symbol, name, sector, basePrice, sharesCr, drift, vol, flags, be]) => ({
  symbol, name, sector, basePrice, sharesCr, drift, vol, flags,
  cap: capOf(flags), tags: tagsOf(flags), be: !!be,
  search: `${name} ${symbol} ${sector}`.toLowerCase(),
}))
export const STOCK_MAP = Object.fromEntries(STOCKS.map((s) => [s.symbol, s]))
export const SECTORS = [...new Set(STOCKS.map((s) => s.sector))].sort((a, b) => (a.startsWith('Others') ? 1 : b.startsWith('Others') ? -1 : a.localeCompare(b)))
export const STOCK_COUNTS = { ...UNIVERSE_COUNTS, other: STOCKS.filter((s) => !(s.flags & IDX.N500)).length }
export const matchesIndex = (s, key) => {
  if (key === 'all') return true
  if (key === 'OTHER') return !(s.flags & IDX.N500)
  return !!(s.flags & IDX[key])
}
