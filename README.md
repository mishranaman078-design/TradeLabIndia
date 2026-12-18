# TradeLab – Virtual Stock Market & SIP Investment Simulator

*Learn Investing. Practice Trading. Risk Nothing.*

Educational web app (React + JavaScript + CSS). Every user gets **₹10,00,000** of virtual money to practise
Indian-stock trading and monthly mutual-fund SIPs. **No real money, no brokerage, no payment gateway.**
All prices are in ₹ (Indian grouping, e.g. ₹10,00,000).

## Run it
**Quickest:** double-click `TradeLab.html` (a single self-contained file, works offline).

**From source:**
```bash
npm install
npm run dev        # development server
npm run build      # makes dist/index.html (single file)
npm test           # 13 calculation tests (plain Node)
```

## Builds
- `npm run build` makes ONE self-contained `dist/index.html` (double-click it, or drag it onto Netlify).
- On Vercel (it sets `VERCEL=1`) the same command makes a normal multi-file build, which loads faster.

## Demo accounts
Register any demo account, or press **Try the demo account** (demo@tradelab.in / demo123).
Each account has its own data in `localStorage`.

## What is inside
| Area | Files |
|---|---|
| Pages | `src/pages/` (Auth, Home, Stocks, StockDetail, Sip, Portfolio, Transactions, Learn, Help, Profile) |
| Large price chart (line + candlestick) | `src/components/PriceChart.jsx` |
| Calculations (pure JS, tested) | `src/store/engine.js` |
| Saving data (localStorage) | `src/store/storage.js` |
| Market data (swap-able) | `src/services/marketData.js`, `src/data/stocks.js`, `src/data/funds.js` |
| Guided tour (12 steps) | `src/components/Tour.jsx`, `src/data/tourSteps.js` |
| Practice mode | `src/components/PracticePanel.jsx`, `src/data/practice.js` |
| (i) tooltips & glossary | `src/components/InfoTip.jsx`, `src/data/glossary.js` |
| Browser automation test | `automation/e2e.mjs` (Playwright) |

## Layout and routes (redesign)
| Section | Route | What it is |
|---|---|---|
| Home | `#home` | Welcome, virtual wallet, two big cards (stocks / SIP), "New to investing?", 3-step guide |
| Stock Market | `#stocks` | Search, filters, watchlist and the full company list |
| Company page | `#stock-<SYMBOL>` (e.g. `#stock-M%26M`) | Large chart (1D to ALL, line or candles) with the Buy/Sell panel beside it |
| SIP Investment | `#sip` | What is a SIP, then a 3-step flow: choose fund, plan, review and start; My SIPs; Calculator |
| My Portfolio | `#portfolio` | Wallet totals, performance chart, shares and SIP holdings |
| Transactions | `#transactions` | Full history with search and filters |
| TradeLab Academy | `#learn` | Short lessons |
| Help Centre | `#help` | Tutorials, FAQ, glossary, Practice Mode, tour restart |
| Profile & Settings | `#profile` | Achievements, learning tools, reset account, log out |

`#dashboard` still works and opens Home. Stored data is unchanged by the redesign.

## Market data (important)
Prices are **sample data**, clearly labelled on screen with source and timestamp ("TradeLab Sample Dataset ·
close of 11 Dec 2026 · not live"). They are generated from a fixed seed so everyone sees the same numbers.
They are **not** live or delayed NSE prices. Dates after 11 Dec 2026 are *simulated* with the
"Next trading day" / "+1 month" buttons so you can watch profit/loss and SIP instalments change.
To use a real, licensed API later, write a provider with the same methods as `sampleProvider`
and call `setMarketDataProvider(...)` (instructions at the top of `marketData.js`).

## The stock universe and fund catalogue
* **2,567 NSE-listed companies** (EQ and BE series) in `src/data/universe.generated.js`, built by
  `node scripts/build-universe.mjs` from the CSV files in `data-source/` (NSE equity list and the Nifty 50, Next 50,
  100, 200, 500, Midcap 150 and Smallcap 250 constituent lists). Index membership and the Nifty-500 industries are
  from those lists. The **Sensex 30** list is typed into the script by hand and may be out of date after a rebalance.
* Sectors for companies outside the Nifty 500 are **guessed from the company name**; many show as "Others (unclassified)".
* BSE-only companies (listed on BSE but not NSE, a few thousand of them) are **not** included: no free BSE list was reachable.
* Prices, share counts, market caps and volatility are **made-up sample values**; only a few dozen big names have
  hand-picked rough price levels. To refresh the lists, replace the CSVs and re-run the script.
* **86 fictional demo funds** in `src/data/funds.js` across 8 groups (equity, index and ETF, sectoral and thematic,
  hybrid, debt, gold and silver, international, solution and tax saving). Names are `TradeLab ... Fund`, not real schemes.
* Price series are generated lazily per symbol, so only the rows you view cost anything; sorting the whole market by
  daily change builds all 2,567 series once (about one second).

## Stable selectors for web automation
Important elements have fixed `id`s / `data-testid`s, e.g. `#login-email`, `#btn-demo-login`, `#nav-stocks`,
`#stock-search`, `#idx-N50` / `#idx-SENSEX` (index chips), `#stock-sector`, `#stock-sort`, `#btn-show-more`,
`[data-testid="stock-RELIANCE"]`, `#fund-search`, `#qty-input`, `#btn-trade-submit`, `#btn-confirm`,
`#btn-next-day`, `#btn-next-month`, `#fund-TLBC`, `#btn-sip-next`, `#sip-amount`, `#btn-start-sip`, `#txn-search`,
`#nav-home`, `#card-stocks`, `#card-sip`, `#range-1D`...`#range-ALL`, `#mode-line` / `#mode-candle`, `[data-testid="price-chart"]`,
`#nav-profile`, `#btn-reset-account`.
Run the demo robot: `npm run build && node automation/e2e.mjs` (needs `playwright-core` and a Chrome path in `CHROME_PATH`).

## Disclaimer
TradeLab is an educational simulator. It does not execute real trades or provide financial advice.
The TradeLab mutual funds are fictional. Returns shown are estimates and are not guaranteed.
