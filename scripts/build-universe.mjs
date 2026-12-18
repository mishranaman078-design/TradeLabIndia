/**
 * Builds src/data/universe.generated.js from the CSV files in /data-source.
 *
 *   node scripts/build-universe.mjs
 *
 * What is REAL here: company names, NSE symbols, ISINs-based dedupe, which index each company
 * belongs to (Nifty 50 / Next 50 / 100 / 200 / 500 / Midcap 150 / Smallcap 250) and the NSE
 * industry of Nifty-500 companies. The Sensex 30 list is written below by hand.
 *
 * What is NOT real: prices, share counts, volatility. Those are made up deterministically from
 * the symbol (a "sample dataset"). A few big names have hand-picked, rough price levels so the
 * list does not look silly. The app labels all of this as sample data everywhere.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dir = path.join(root, 'data-source')

function parseCsv(text) {
  const rows = []
  let row = [], cur = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(cur); cur = '' }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = '' }
    else if (c !== '\r') cur += c
  }
  if (cur || row.length) { row.push(cur); rows.push(row) }
  return rows.filter((r) => r.length > 1)
}
const read = (f) => parseCsv(fs.readFileSync(path.join(dir, f), 'utf8'))
const indexSet = (f) => new Set(read(f).slice(1).map((r) => r[2].trim()))

const N50 = indexSet('ind_nifty50list.csv')
const NN50 = indexSet('ind_niftynext50list.csv')
const N100 = indexSet('ind_nifty100list.csv')
const N200 = indexSet('ind_nifty200list.csv')
const N500 = indexSet('ind_nifty500list.csv')
const MID = indexSet('ind_niftymidcap150list.csv')
const SML = indexSet('ind_niftysmallcap250list.csv')
const industry = new Map(read('ind_nifty500list.csv').slice(1).map((r) => [r[2].trim(), r[1].trim()]))
const SENSEX = new Set('ADANIPORTS ASIANPAINT AXISBANK BAJAJFINSV BAJFINANCE BEL BHARTIARTL ETERNAL HCLTECH HDFCBANK HINDUNILVR ICICIBANK INFY ITC KOTAKBANK LT M&M MARUTI NTPC POWERGRID RELIANCE SBIN SUNPHARMA TATASTEEL TCS TECHM TITAN TMPV TRENT ULTRACEMCO'.split(' '))

// Flags (bit mask): keep in sync with src/data/stocks.js
const F = { N50: 1, SENSEX: 2, NN50: 4, N100: 8, N200: 16, N500: 32, MID: 64, SML: 128 }

// Curated entries: friendly short name, sector label and a rough price level. Everything is sample data.
const CURATED = {
  RELIANCE: ['Reliance Industries', 'Power & Energy', 1452.3, 1353, 0.11, 0.0125],
  TMPV: ['Tata Motors Passenger Vehicles', 'Automobile & Auto Parts', 385.4, 368, 0.13, 0.0185],
  INFY: ['Infosys', 'Information Technology', 1618.4, 415, 0.12, 0.0135],
  HDFCBANK: ['HDFC Bank', 'Banking', 1004.25, 1530, 0.11, 0.0105],
  ICICIBANK: ['ICICI Bank', 'Banking', 1387.9, 715, 0.14, 0.0125],
  ITC: ['ITC', 'FMCG', 412.75, 1250, 0.1, 0.0095],
  WIPRO: ['Wipro', 'Information Technology', 258.2, 1046, 0.09, 0.0145],
  TCS: ['Tata Consultancy Services', 'Information Technology', 3184.55, 362, 0.1, 0.0115],
  BHARTIARTL: ['Bharti Airtel', 'Telecom', 2068.1, 600, 0.16, 0.0125],
  LT: ['Larsen & Toubro', 'Construction & Infra', 3742.35, 137, 0.14, 0.0135],
  SBIN: ['State Bank of India', 'Banking', 871.6, 892, 0.13, 0.0155],
  HINDUNILVR: ['Hindustan Unilever', 'FMCG', 2436.8, 235, 0.07, 0.0095],
  BAJFINANCE: ['Bajaj Finance', 'Financial Services', 1052.45, 1240, 0.15, 0.0175],
  MARUTI: ['Maruti Suzuki', 'Automobile & Auto Parts', 12684, 31.4, 0.12, 0.0125],
  SUNPHARMA: ['Sun Pharma', 'Healthcare', 1736.5, 240, 0.12, 0.0125],
  TITAN: ['Titan Company', 'Consumer Durables', 3598.25, 88.8, 0.13, 0.0145],
  ASIANPAINT: ['Asian Paints', 'Consumer Durables', 2392.4, 96, 0.06, 0.0125],
  KOTAKBANK: ['Kotak Mahindra Bank', 'Banking', 2118.7, 1990, 0.09, 0.0115],
}
// Rough price levels (rupees) for other well-known names. Sample values, not real quotes.
const ROUGH = {
  ADANIENT: 2300, ADANIPORTS: 1450, APOLLOHOSP: 7200, AXISBANK: 1180, 'BAJAJ-AUTO': 9000, BAJAJFINSV: 2050, BEL: 400,
  CIPLA: 1500, COALINDIA: 390, DRREDDY: 1250, EICHERMOT: 6800, ETERNAL: 300, GRASIM: 2700, HCLTECH: 1650, HDFCLIFE: 770,
  HINDALCO: 780, INDIGO: 5700, JSWSTEEL: 1100, JIOFIN: 310, 'M&M': 3600, MAXHEALTH: 1150, NTPC: 335, NESTLEIND: 1250,
  ONGC: 240, POWERGRID: 280, SBILIFE: 2000, SHRIRAMFIN: 750, TATACONSUM: 1150, TATASTEEL: 170, TECHM: 1600, TRENT: 4500,
  ULTRACEMCO: 12000, ADANIPOWER: 150, ADANIGREEN: 1000, AMBUJACEM: 550, BAJAJHLDNG: 12000, BANKBARODA: 250, BOSCHLTD: 36000,
  BRITANNIA: 5900, CANBK: 120, CHOLAFIN: 1700, DABUR: 520, DIVISLAB: 6100, DLF: 750, DMART: 4100, GAIL: 180, GODREJCP: 1200,
  HAL: 4400, HAVELLS: 1500, HDFCAMC: 5500, HINDZINC: 480, ICICIGI: 1900, ICICIPRULI: 620, IOC: 160, IRCTC: 750, IRFC: 130,
  LICI: 900, LODHA: 1200, LTIM: 5600, MARICO: 720, MOTHERSON: 110, NAUKRI: 1350, PFC: 400, PIDILITIND: 1450, PNB: 115,
  RECLTD: 380, SIEMENS: 3200, SOLARINDS: 14000, SRF: 2800, TATAPOWER: 390, TORNTPHARM: 3500, TVSMOTOR: 3500, UNITDSPR: 1400,
  VBL: 480, VEDL: 520, ZYDUSLIFE: 950, ABB: 5200, ACC: 1900, ALKEM: 5400, AUROPHARMA: 1200, BANKINDIA: 130, BHEL: 260,
  BPCL: 340, CGPOWER: 700, COFORGE: 1800, CUMMINSIND: 4200, DIXON: 15000, FEDERALBNK: 220, GMRAIRPORT: 90, HEROMOTOCO: 5600,
  IDFCFIRSTB: 75, INDUSINDBK: 800, JINDALSTEL: 1000, JUBLFOOD: 620, LUPIN: 2000, MPHASIS: 2800, MRF: 150000, NHPC: 85,
  OBEROIRLTY: 1700, OFSS: 8500, PERSISTENT: 6000, PETRONET: 280, POLYCAB: 7500, SAIL: 130, SBICARD: 880, SHREECEM: 26000,
  SUPREMEIND: 3800, SUZLON: 55, TIINDIA: 3000, TORNTPOWER: 1300, UPL: 650, YESBANK: 20, MANKIND: 2400, PAYTM: 1200,
  POLICYBZR: 1800, NYKAA: 240, HYUNDAI: 2400, SWIGGY: 400, LICHSGFIN: 560, IDEA: 7, IRB: 45, NMDC: 75, RVNL: 330,
}

const hash = (s) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
const rnd = (s) => hash(s) / 4294967296 // 0..1
const logRange = (u, lo, hi) => Math.exp(Math.log(lo) + u * (Math.log(hi) - Math.log(lo)))

const SECTOR_RULES = [
  [/\bbank\b/i, 'Banking'],
  [/pharma|drug|laborator|life ?science|health|hospital|medic|biotech|biologic|remed|therap|diagnos|surgical|ayurved|clinic|care\b/i, 'Healthcare'],
  [/software|infotech|info ?tech|infosystem|softech|cyber|computer|cloud|analytics|digital|datamatics|internet|\bIT\b|\bAI\b|networks?\b/i, 'Information Technology'],
  [/steel|alloy|metal|iron|ispat|forging|aluminium|copper|zinc|mining|minerals|ferro|smelt|wires and cables/i, 'Metals & Mining'],
  [/textile|cotton|spinning|yarn|fabric|garment|apparel|denim|silk|weav|fibre|fiber|synthetic|mills\b/i, 'Textiles'],
  [/sugar|agro|agri|fertili[sz]er|seeds|\btea\b|coffee|plantation|\brice\b|foods?\b|dairy|beverage|spice|oil mills|edible|poultry|fisher|aqua/i, 'Agri & Food'],
  [/chemical|pigment|\bdyes?\b|polymer|plastic|rubber|petrochem|paints?\b|fluoro|pesticide|organics|laminat|resins?/i, 'Chemicals'],
  [/\bpower\b|solar|\bwind\b|renewable|transmission|energy|electric(ity)?\b|\bgas\b|petroleum|refiner|\boil\b/i, 'Power & Energy'],
  [/cement|concrete|\binfra|construct|buildcon|builders|projects?\b|roads?\b|highway|\bengineers?\b/i, 'Construction & Infra'],
  [/realty|developers|properties|housing|estate|\bland\b|township|real ?estate/i, 'Realty'],
  [/\bauto\b|automotive|motors?\b|tyres?\b|tires?\b|wheels|bearings?|vehicle|ancillar|gears|\bcars?\b/i, 'Automobile & Auto Parts'],
  [/capital|financ|invest|securit|credit|leasing|insurance|\basset|broking|stock|holdings?\b|fincorp|micro ?fin|loans?\b|wealth|\bnidhi\b|chit/i, 'Financial Services'],
  [/media|entertain|film|broadcast|cable|pictures|studios?\b|publish|printing|radio|\btv\b|music/i, 'Media & Entertainment'],
  [/hotel|resort|travel|\btour|restaurant|leisure|airline|aviation|logistic|shipping|transport|\bports?\b|cargo|freight|marine|courier|\bdock/i, 'Services & Logistics'],
  [/paper|packag|glass|ceramic|\btiles?\b|furniture|\bwood|pipes?\b|\bcables?\b|\bwires?\b|machin|\btools?\b|pumps?\b|valves?\b|electricals?|appliances?|\bengineering\b|industries|industrial|manufactur|precision|fasteners?|castings?|foundr/i, 'Capital Goods & Industrials'],
  [/retail|trading|trade\b|consumer|lifestyle|jewel|gold|fashion|shoes|footwear|brands?\b|stores?\b|\bmart\b|\bhomes?\b/i, 'Consumer & Retail'],
]
const guessSector = (name) => {
  for (const [re, label] of SECTOR_RULES) if (re.test(name)) return label
  return 'Others (unclassified)'
}
const INDUSTRY_MAP = {
  'Financial Services': 'Financial Services',
  'Capital Goods': 'Capital Goods & Industrials',
  Healthcare: 'Healthcare',
  'Automobile and Auto Components': 'Automobile & Auto Parts',
  'Fast Moving Consumer Goods': 'FMCG',
  'Information Technology': 'Information Technology',
  'Consumer Services': 'Consumer & Retail',
  Chemicals: 'Chemicals',
  'Oil Gas & Consumable Fuels': 'Power & Energy',
  'Consumer Durables': 'Consumer Durables',
  Power: 'Power & Energy',
  'Metals & Mining': 'Metals & Mining',
  Services: 'Services & Logistics',
  Construction: 'Construction & Infra',
  Telecommunication: 'Telecom',
  Realty: 'Realty',
  'Construction Materials': 'Construction & Infra',
  Textiles: 'Textiles',
  'Media Entertainment & Publication': 'Media & Entertainment',
  Diversified: 'Others (unclassified)',
  'Forest Materials': 'Capital Goods & Industrials',
}
const sectorFromIndustry = (i, name) => (i === 'Financial Services' && /\bbank\b/i.test(name) ? 'Banking' : INDUSTRY_MAP[i] || 'Others (unclassified)')

const clean = (n) =>
  n.replace(/\s+/g, ' ').trim().replace(/\s+(Limited|Ltd\.?)$/i, '').replace(/\s+(Limited|Ltd\.?)$/i, '').trim()

const rows = read('nse_equity_list.csv').slice(1)
const seen = new Set()
const out = []
for (const r of rows) {
  const symbol = r[0].trim()
  const name = r[1].trim()
  const series = r[2].trim()
  if (!symbol || series === 'BZ' || seen.has(symbol) || /^DUMMY/.test(symbol)) continue
  seen.add(symbol)
  let flags = 0
  if (N50.has(symbol)) flags |= F.N50
  if (SENSEX.has(symbol)) flags |= F.SENSEX
  if (NN50.has(symbol)) flags |= F.NN50
  if (N100.has(symbol)) flags |= F.N100
  if (N200.has(symbol)) flags |= F.N200
  if (N500.has(symbol)) flags |= F.N500
  if (MID.has(symbol)) flags |= F.MID
  if (SML.has(symbol)) flags |= F.SML
  const cap = flags & F.N100 ? 'L' : flags & F.MID ? 'M' : flags & F.SML ? 'S' : 'O'
  const cur = CURATED[symbol]
  const u1 = rnd('p' + symbol), u2 = rnd('m' + symbol), u3 = rnd('d' + symbol), u4 = rnd('v' + symbol)

  let price, mcap
  if (cap === 'L') { mcap = logRange(u2, 90000, flags & F.N50 ? 1600000 : 450000); price = logRange(u1, 120, 4800) }
  else if (cap === 'M') { mcap = logRange(u2, 20000, 110000); price = logRange(u1, 90, 3200) }
  else if (cap === 'S') { mcap = logRange(u2, 3500, 28000); price = logRange(u1, 40, 2200) }
  else { mcap = logRange(u2, 40, 5000); price = logRange(u1, 6, 900) }
  if (ROUGH[symbol]) price = ROUGH[symbol]
  let drift = 0.06 + u3 * 0.12
  let vol = { L: 0.0115, M: 0.0155, S: 0.0195, O: 0.0245 }[cap] * (0.85 + u4 * 0.3)
  let sector = industry.has(symbol) ? sectorFromIndustry(industry.get(symbol), name) : guessSector(name)
  let shown = clean(name)
  let sharesCr
  if (cur) {
    ;[shown, sector, price, sharesCr, drift, vol] = cur
  } else {
    price = Math.round(price * 100) / 100
    sharesCr = Math.max(0.01, Math.round((mcap / price) * 100) / 100)
    if (ROUGH[symbol] && sharesCr < 0.01) sharesCr = 0.01
  }
  out.push([symbol, shown, sector, price, sharesCr, Math.round(drift * 1000) / 1000, Math.round(vol * 10000) / 10000, flags, series === 'BE' ? 1 : 0])
}
out.sort((a, b) => a[0].localeCompare(b[0]))
const counts = { total: out.length, n50: 0, sensex: 0, nn50: 0, n100: 0, n500: 0, mid: 0, sml: 0 }
for (const r of out) {
  if (r[7] & F.N50) counts.n50++
  if (r[7] & F.SENSEX) counts.sensex++
  if (r[7] & F.NN50) counts.nn50++
  if (r[7] & F.N100) counts.n100++
  if (r[7] & F.N500) counts.n500++
  if (r[7] & F.MID) counts.mid++
  if (r[7] & F.SML) counts.sml++
}
const header = `// AUTO-GENERATED by scripts/build-universe.mjs. Do not edit by hand.
// Row: [symbol, name, sector, samplePrice, sharesCr, drift, vol, indexFlags, beSeries]
// Names, symbols and index membership come from NSE-published lists. Prices, share counts and volatility are
// ILLUSTRATIVE sample values created for this simulator. They are not real prices.
export const UNIVERSE_COUNTS = ${JSON.stringify(counts)}
export const UNIVERSE = `
fs.writeFileSync(path.join(root, 'src/data/universe.generated.js'), header + JSON.stringify(out) + '\n')
console.log(counts, 'bytes', fs.statSync(path.join(root, 'src/data/universe.generated.js')).size)
const missing = [...SENSEX].filter((s) => !seen.has(s))
console.log('Sensex symbols not found in NSE list:', missing)
