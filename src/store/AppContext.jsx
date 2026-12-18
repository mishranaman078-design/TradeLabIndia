import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as E from './engine.js'
import * as S from './storage.js'
import { fmtDateLong } from '../lib/dates.js'
import { inr } from '../lib/format.js'
import { STOCK_MAP } from '../data/stocks.js'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

const PAGES = ['home', 'stocks', 'stock', 'portfolio', 'sip', 'transactions', 'learn', 'help', 'profile']
// Hash routes: #home, #stocks, #stock-RELIANCE (one company), #sip ... ("#dashboard" still works and means Home)
const parseHash = () => {
  const p = (window.location.hash || '').replace(/^#\/?/, '')
  if (p.startsWith('stock-')) {
    let sym = ''
    try { sym = decodeURIComponent(p.slice(6)) } catch { sym = '' }
    if (STOCK_MAP[sym]) return { page: 'stock', symbol: sym }
  }
  if (p === 'dashboard') return { page: 'home' }
  return { page: PAGES.includes(p) && p !== 'stock' ? p : 'home' }
}
const hashFor = (p, symbol) => (p === 'stock' ? `#stock-${encodeURIComponent(symbol)}` : `#${p}`)

export function AppProvider({ children }) {
  const [email, setEmail] = useState(() => S.getSessionEmail())
  const [data, setData] = useState(() => (email ? S.loadUserData(email) : null))
  const dataRef = useRef(data)
  const [toasts, setToasts] = useState([])
  const [page, setPage] = useState(() => parseHash().page)
  const [sipTab, setSipTab] = useState('start')
  const [symbol, setSymbol] = useState(() => parseHash().symbol || 'RELIANCE')
  const [side, setSide] = useState('buy')
  const [tour, setTour] = useState({ active: false, step: 0 })
  const [completeOpen, setCompleteOpen] = useState(false)
  const [helpTab, setHelpTab] = useState('start')
  const seq = useRef(1)
  const symbolRef = useRef(symbol)
  symbolRef.current = symbol

  const toast = useCallback((t) => {
    const id = seq.current++
    setToasts((x) => [...x.slice(-3), { id, ...t }])
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), t.type === 'error' ? 7000 : 5200)
  }, [])
  const dismiss = useCallback((id) => setToasts((x) => x.filter((y) => y.id !== id)), [])

  // run(fn): fn(state) -> {state, result}. Saves the new state and shows practice feedback / badge toasts.
  const run = useCallback((fn) => {
    const prev = dataRef.current
    const { state, result } = fn(prev)
    if (state !== prev) {
      dataRef.current = state
      setData(state)
      const pf = state.practice?.feedback
      if (pf && pf.id !== prev.practice?.feedback?.id && pf.kind !== 'info')
        toast({ type: pf.kind === 'success' ? 'success' : 'hint', title: pf.kind === 'success' ? 'Practice task complete' : 'Practice hint', message: pf.text })
    }
    ;(result?.badges || []).forEach((b) => toast({ type: 'badge', title: `Badge unlocked: ${E.BADGES[b].name}`, message: E.BADGES[b].desc }))
    return result
  }, [toast])

  // persist
  useEffect(() => { if (email && data) S.saveUserData(email, data) }, [email, data])

  // hash routing (back button works)
  useEffect(() => {
    const h = () => { const r = parseHash(); setPage(r.page); if (r.symbol) setSymbol(r.symbol); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])
  useEffect(() => { if (dataRef.current) run((s) => E.practicePage(s, page)) }, [page, email, run])
  // opening a company's page counts as "selecting" it (Practice Mode task 1)
  useEffect(() => { if (dataRef.current && page === 'stock') run((s) => E.practiceSelect(s, symbol)) }, [page, symbol, email, run])

  const go = useCallback((p, opts = {}) => {
    if (p === 'dashboard') p = 'home'
    if (opts.tab) setSipTab(opts.tab)
    if (opts.symbol) setSymbol(opts.symbol)
    if (opts.side) setSide(opts.side)
    const target = hashFor(p, opts.symbol || (p === 'stock' ? symbolRef.current : ''))
    if (window.location.hash === target) {
      window.scrollTo(0, 0)
      run((s) => E.practicePage(s, p))
    } else window.location.hash = target
  }, [run])

  const selectStock = useCallback((sym) => go('stock', { symbol: sym }), [go])

  const login = useCallback((em) => {
    S.setSession(em)
    const d = S.loadUserData(em)
    dataRef.current = d
    setEmail(em)
    setData(d)
    setTour({ active: false, step: 0 })
    if (!window.location.hash || window.location.hash === "#") window.location.hash = "#home"
  }, [])
  const logout = useCallback(() => {
    S.clearSession()
    dataRef.current = null
    setEmail(null)
    setData(null)
    setTour({ active: false, step: 0 })
  }, [])

  const actions = useMemo(() => ({
    buy: (symbol, qty) => run((s) => E.buy(s, { symbol, qty })),
    sell: (symbol, qty) => run((s) => E.sell(s, { symbol, qty })),
    watch: (symbol) => run((s) => E.toggleWatch(s, symbol)),
    startSip: (p) => run((s) => E.startSip(s, p)),
    sipStatus: (id, a) => run((s) => E.setSipStatus(s, id, a)),
    redeem: (id) => run((s) => E.redeemSip(s, id)),
    nextDay: () => run((s) => E.advanceTradingDay(s)),
    nextMonth: () => run((s) => E.advanceMonth(s)),
    reset: () => run((s) => E.resetAccount(s)),
    practiceStart: () => run((s) => E.practiceStart(s)),
    practiceStop: () => run((s) => E.practiceStop(s)),
    practiceAnswer: (v) => run((s) => E.practiceAnswer(s, v)),
    welcomeSeen: () => run((s) => E.setOnboarding(s, { welcomeSeen: true })),
  }), [run])

  const startTour = useCallback(() => {
    run((s) => E.setOnboarding(s, { welcomeSeen: true }))
    setTour({ active: true, step: 0 })
  }, [run])
  const endTour = useCallback((completed) => {
    setTour({ active: false, step: 0 })
    if (completed) { run((s) => E.setOnboarding(s, { tourDone: true, tourSkipped: false }, 'FIRST_STEPS')); setCompleteOpen(true) }
    else run((s) => (s.onboarding.tourDone ? { state: s, result: {} } : E.setOnboarding(s, { tourSkipped: true })))
  }, [run])

  const value = {
    email, data, summary: data ? E.summary(data) : null, page, go, sipTab, setSipTab, symbol, selectStock, side, setSide,
    toast, dismiss, toasts, login, logout, act: actions, run,
    tour, setTour, startTour, endTour, completeOpen, setCompleteOpen, helpTab, setHelpTab,
    notifyTrade: (r, okTitle) => {
      if (r.ok) toast({ type: 'success', title: okTitle })
      else toast({ type: 'error', title: 'Could not complete', message: r.message })
    },
    marketDate: data ? fmtDateLong(data.simDate) : '',
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export { inr }
