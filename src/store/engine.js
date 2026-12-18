/**
 * TRADELAB ENGINE: pure functions, no React, no browser.
 * Every function takes the current user data and returns { state, result }.
 * `state` is a brand-new object (the old one is never changed), `result` tells the UI what happened.
 * All money values are rounded to 2 decimals (paise) after every calculation.
 */
import { STOCK_MAP } from '../data/stocks.js'
import { FUND_MAP } from '../data/funds.js'
import { PRACTICE_TASKS } from '../data/practice.js'
import { getStockPrice, getNav, SAMPLE_AS_OF, MAX_DATE } from '../services/marketData.js'
import { addDays, addMonths, nextTradingDay, isWeekend, parseISO, fmtDate } from '../lib/dates.js'
import { r2, r3, inr } from '../lib/format.js'

export const START_CAPITAL = 1000000
export const SIP_LIMITS = { minAmount: 500, maxAmount: 100000, minMonths: 3, maxMonths: 60, pastMonths: 24, futureMonths: 12 }
export const BADGES = {
  FIRST_STEPS: { name: 'First Steps in Investing', desc: 'Completed the interactive welcome tour', icon: 'trophy' },
  FIRST_TRADE: { name: 'First Trade', desc: 'Made your first virtual share purchase', icon: 'chart' },
  SIP_STARTER: { name: 'SIP Starter', desc: 'Started your first virtual SIP', icon: 'repeat' },
  PRACTICE_PRO: { name: 'Practice Pro', desc: 'Completed every Practice Mode task', icon: 'check' },
}

export function createUserData(profile) {
  return {
    version: 1,
    profile,
    cash: START_CAPITAL,
    simDate: SAMPLE_AS_OF,
    holdings: {}, // { SYMBOL: { qty, invested } }
    realisedPL: 0,
    sips: [],
    transactions: [],
    watchlist: ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY'],
    snapshots: [{ date: SAMPLE_AS_OF, value: START_CAPITAL }],
    onboarding: { welcomeSeen: false, tourDone: false, tourSkipped: false },
    practice: { active: false, done: {}, feedback: null, fbCount: 0 },
    badges: [],
    seq: 1,
  }
}

const clone = (s) => structuredClone(s)
const fail = (state, code, message) => ({ state, result: { ok: false, code, message } })
const nid = (s, p) => `${p}${s.seq++}`
function grant(s, id, out) {
  if (!s.badges.includes(id)) {
    s.badges.push(id)
    out.push(id)
  }
}

// ---------------------------------------------------------------- selectors
export function holdingsView(s) {
  return Object.entries(s.holdings)
    .map(([symbol, h]) => {
      const stock = STOCK_MAP[symbol]
      const price = getStockPrice(symbol, s.simDate)
      const value = r2(h.qty * price)
      const pl = r2(value - h.invested)
      return { symbol, name: stock.name, sector: stock.sector, qty: h.qty, invested: h.invested, avg: r2(h.invested / h.qty), price, value, pl, plPct: h.invested ? (pl / h.invested) * 100 : 0 }
    })
    .sort((a, b) => b.value - a.value)
}

export function sipView(s, sip) {
  const fund = FUND_MAP[sip.fundId]
  const nav = getNav(sip.fundId, s.simDate)
  const value = r2(sip.units * nav)
  const pl = r2(value + sip.redeemedAmt - sip.invested)
  const done = sip.instalments.filter((i) => i.status === 'done').length
  const next = sip.instalments.find((i) => i.status === 'scheduled')
  return {
    ...sip, fund, nav, value, pl,
    plPct: sip.invested ? (pl / sip.invested) * 100 : 0,
    done, nextDate: next?.date || null,
    missed: sip.instalments.filter((i) => i.status === 'missed').length,
    skipped: sip.instalments.filter((i) => i.status === 'skipped').length,
    heldInvested: sip.units > 0 ? sip.invested : 0,
  }
}

export function summary(s) {
  const holds = holdingsView(s)
  const stocksValue = r2(holds.reduce((a, h) => a + h.value, 0))
  const stocksInvested = r2(holds.reduce((a, h) => a + h.invested, 0))
  const sips = s.sips.map((x) => sipView(s, x))
  const sipValue = r2(sips.reduce((a, x) => a + x.value, 0))
  const sipInvested = r2(sips.reduce((a, x) => a + x.heldInvested, 0))
  const sipPaid = r2(sips.reduce((a, x) => a + x.invested, 0))
  const sipPL = r2(sips.reduce((a, x) => a + x.pl, 0))
  const totalValue = r2(s.cash + stocksValue + sipValue)
  const pl = r2(totalValue - START_CAPITAL)
  return {
    cash: s.cash, stocksValue, stocksInvested, stocksPL: r2(stocksValue - stocksInvested),
    sipValue, sipInvested, sipPaid, sipPL, totalInvested: r2(stocksInvested + sipInvested),
    totalValue, pl, retPct: (pl / START_CAPITAL) * 100,
    realisedPL: s.realisedPL, unrealisedPL: r2(stocksValue - stocksInvested + sipValue - sipInvested),
    holdingsCount: holds.length, activeSips: s.sips.filter((x) => x.status === 'active').length,
  }
}

function snap(s) {
  const value = summary(s).totalValue
  const last = s.snapshots[s.snapshots.length - 1]
  if (last && last.date === s.simDate) last.value = value
  else s.snapshots.push({ date: s.simDate, value })
  if (s.snapshots.length > 3000) s.snapshots.splice(0, s.snapshots.length - 3000)
}

// ---------------------------------------------------------------- stock trading
export function buy(state, { symbol, qty }) {
  const stock = STOCK_MAP[symbol]
  qty = Number(qty)
  if (!stock) return fail(state, 'UNKNOWN', 'Please choose a company first.')
  if (!Number.isInteger(qty) || qty < 1) return fail(state, 'BAD_QTY', 'Enter a whole number of shares (1 or more). Part-shares cannot be bought here.')
  const price = getStockPrice(symbol, state.simDate)
  const cost = r2(qty * price)
  if (cost > state.cash) {
    const max = Math.floor(state.cash / price)
    return fail(state, 'INSUFFICIENT', `Not enough balance. ${qty} share${qty > 1 ? 's' : ''} of ${stock.name} cost ${inr(cost)}, but your available balance is ${inr(state.cash)}.` + (max > 0 ? ` You can afford up to ${max} share${max > 1 ? 's' : ''}.` : ' Sell something or reset the demo account to get more balance.'))
  }
  const s = clone(state)
  const out = []
  const h = s.holdings[symbol] || { qty: 0, invested: 0 }
  h.qty += qty
  h.invested = r2(h.invested + cost)
  s.holdings[symbol] = h
  s.cash = r2(s.cash - cost)
  const txn = { id: nid(s, 'T'), type: 'BUY', date: s.simDate, name: stock.name, symbol, qty, price, amount: cost }
  s.transactions.push(txn)
  snap(s)
  grant(s, 'FIRST_TRADE', out)
  practiceEvent(s, { type: 'buy', symbol, qty }, out)
  return { state: s, result: { ok: true, txn, badges: out } }
}

export function sell(state, { symbol, qty }) {
  const stock = STOCK_MAP[symbol]
  qty = Number(qty)
  if (!stock) return fail(state, 'UNKNOWN', 'Please choose a company first.')
  const h = state.holdings[symbol]
  if (!h || h.qty < 1) return fail(state, 'NOT_OWNED', `You do not own any shares of ${stock.name}, so there is nothing to sell. Only shares listed in My Portfolio can be sold.`)
  if (!Number.isInteger(qty) || qty < 1) return fail(state, 'BAD_QTY', 'Enter a whole number of shares to sell (1 or more).')
  if (qty > h.qty) return fail(state, 'TOO_MANY', `You own only ${h.qty} share${h.qty > 1 ? 's' : ''} of ${stock.name}, so you cannot sell ${qty}.`)
  const price = getStockPrice(symbol, state.simDate)
  const proceeds = r2(qty * price)
  const basis = qty === h.qty ? h.invested : r2((h.invested * qty) / h.qty)
  const pl = r2(proceeds - basis)
  const s = clone(state)
  const hh = s.holdings[symbol]
  hh.qty -= qty
  hh.invested = r2(hh.invested - basis)
  if (hh.qty === 0) delete s.holdings[symbol]
  s.cash = r2(s.cash + proceeds)
  s.realisedPL = r2(s.realisedPL + pl)
  const txn = { id: nid(s, 'T'), type: 'SELL', date: s.simDate, name: stock.name, symbol, qty, price, amount: proceeds, pl }
  s.transactions.push(txn)
  snap(s)
  return { state: s, result: { ok: true, txn, pl, badges: [] } }
}

export function toggleWatch(state, symbol) {
  const s = clone(state)
  const i = s.watchlist.indexOf(symbol)
  if (i >= 0) s.watchlist.splice(i, 1)
  else s.watchlist.push(symbol)
  return { state: s, result: { ok: true, added: i < 0 } }
}

// ---------------------------------------------------------------- SIP
export function sipSchedule(startDate, months) {
  const day = parseISO(startDate).getUTCDate()
  return Array.from({ length: months }, (_, k) => addMonths(startDate, k, day))
}

function processDue(s, sip, upTo, stats) {
  for (const inst of sip.instalments) {
    if (inst.status !== 'scheduled' || inst.date > upTo) continue
    if (sip.status === 'paused') {
      inst.status = 'skipped'
      stats.skipped++
      continue
    }
    if (sip.status !== 'active') continue
    const nav = getNav(sip.fundId, inst.date)
    if (s.cash >= sip.monthly) {
      const units = r3(sip.monthly / nav)
      s.cash = r2(s.cash - sip.monthly)
      sip.units = r3(sip.units + units)
      sip.invested = r2(sip.invested + sip.monthly)
      Object.assign(inst, { status: 'done', nav, units, amount: sip.monthly })
      s.transactions.push({ id: nid(s, 'T'), type: 'SIP', date: inst.date, name: sip.fundName, fundId: sip.fundId, sipId: sip.id, qty: units, price: nav, amount: sip.monthly, note: `Instalment ${inst.n} of ${sip.months}` })
      stats.done++
    } else {
      inst.status = 'missed'
      stats.missed++
    }
  }
  if ((sip.status === 'active' || sip.status === 'paused') && sip.instalments.every((i) => i.status !== 'scheduled')) sip.status = 'completed'
}

export function startSip(state, { fundId, monthly, months, startDate }) {
  const fund = FUND_MAP[fundId]
  monthly = Number(monthly)
  months = Number(months)
  if (!fund) return fail(state, 'NO_FUND', 'Please choose a mutual fund first.')
  if (!Number.isInteger(monthly) || monthly < SIP_LIMITS.minAmount || monthly > SIP_LIMITS.maxAmount)
    return fail(state, 'BAD_AMOUNT', `Monthly amount must be a whole number between ${inr(SIP_LIMITS.minAmount, 0)} and ${inr(SIP_LIMITS.maxAmount, 0)}.`)
  if (!Number.isInteger(months) || months < SIP_LIMITS.minMonths || months > SIP_LIMITS.maxMonths)
    return fail(state, 'BAD_DURATION', `Choose a duration between ${SIP_LIMITS.minMonths} and ${SIP_LIMITS.maxMonths} months.`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate || '')) return fail(state, 'BAD_DATE', 'Please choose a SIP start date.')
  const minD = addMonths(state.simDate, -SIP_LIMITS.pastMonths)
  const maxD = addMonths(state.simDate, SIP_LIMITS.futureMonths)
  if (startDate < minD || startDate > maxD) return fail(state, 'BAD_DATE', `Start date must be between ${fmtDate(minD)} and ${fmtDate(maxD)}.`)
  const dates = sipSchedule(startDate, months)
  const due = dates.filter((d) => d <= state.simDate).length
  const need = r2(due * monthly)
  if (need > state.cash)
    return fail(state, 'INSUFFICIENT', `A start date in the past means ${due} instalment${due > 1 ? 's' : ''} are charged right away (${inr(need)}), but your available balance is ${inr(state.cash)}. Choose a later start date or a smaller amount.`)
  const s = clone(state)
  const out = []
  const sip = {
    id: nid(s, 'S'), fundId, fundName: fund.name, monthly, months, startDate, status: 'active', createdOn: s.simDate,
    units: 0, invested: 0, redeemedAmt: 0,
    instalments: dates.map((date, i) => ({ n: i + 1, date, status: 'scheduled' })),
  }
  s.sips.push(sip)
  const stats = { done: 0, missed: 0, skipped: 0 }
  processDue(s, sip, s.simDate, stats)
  snap(s)
  grant(s, 'SIP_STARTER', out)
  practiceEvent(s, { type: 'sip', monthly }, out)
  return { state: s, result: { ok: true, sip, stats, badges: out } }
}

export function setSipStatus(state, id, action) {
  const sip = state.sips.find((x) => x.id === id)
  if (!sip) return fail(state, 'NO_SIP', 'That SIP could not be found.')
  const s = clone(state)
  const t = s.sips.find((x) => x.id === id)
  if (action === 'pause') {
    if (t.status !== 'active') return fail(state, 'BAD_STATE', 'Only an active SIP can be paused.')
    t.status = 'paused'
  } else if (action === 'resume') {
    if (t.status !== 'paused') return fail(state, 'BAD_STATE', 'Only a paused SIP can be resumed.')
    t.status = 'active'
  } else if (action === 'cancel') {
    if (t.status !== 'active' && t.status !== 'paused') return fail(state, 'BAD_STATE', 'This SIP is already finished.')
    t.status = 'cancelled'
    t.instalments.forEach((i) => i.status === 'scheduled' && (i.status = 'cancelled'))
  }
  return { state: s, result: { ok: true, status: t.status } }
}

export function redeemSip(state, id) {
  const sip = state.sips.find((x) => x.id === id)
  if (!sip) return fail(state, 'NO_SIP', 'That SIP could not be found.')
  if (sip.units <= 0) return fail(state, 'NO_UNITS', 'There are no units to redeem in this SIP yet.')
  const s = clone(state)
  const t = s.sips.find((x) => x.id === id)
  const nav = getNav(t.fundId, s.simDate)
  const value = r2(t.units * nav)
  const pl = r2(value - t.invested)
  const units = t.units
  t.redeemedAmt = value
  t.units = 0
  t.status = 'redeemed'
  t.instalments.forEach((i) => i.status === 'scheduled' && (i.status = 'cancelled'))
  s.cash = r2(s.cash + value)
  s.realisedPL = r2(s.realisedPL + pl)
  s.transactions.push({ id: nid(s, 'T'), type: 'REDEEM', date: s.simDate, name: t.fundName, fundId: t.fundId, sipId: t.id, qty: units, price: nav, amount: value, pl })
  snap(s)
  return { state: s, result: { ok: true, value, pl, badges: [] } }
}

// ---------------------------------------------------------------- simulated time
export function advanceTo(state, target) {
  if (target > MAX_DATE) return fail(state, 'END', 'You have reached the end of the sample calendar.')
  if (target <= state.simDate) return { state, result: { ok: true, stats: { done: 0, missed: 0, skipped: 0 }, date: state.simDate } }
  const s = clone(state)
  const stats = { done: 0, missed: 0, skipped: 0 }
  while (s.simDate < target) {
    s.simDate = addDays(s.simDate, 1)
    for (const sip of s.sips) processDue(s, sip, s.simDate, stats)
    if (!isWeekend(s.simDate)) snap(s)
  }
  if (isWeekend(s.simDate)) snap(s)
  return { state: s, result: { ok: true, stats, date: s.simDate, badges: [] } }
}
export const advanceTradingDay = (state) => advanceTo(state, nextTradingDay(state.simDate))
export const advanceMonth = (state) => advanceTo(state, addMonths(state.simDate, 1))

// ---------------------------------------------------------------- account / onboarding
export function resetAccount(state) {
  const fresh = createUserData(state.profile)
  fresh.onboarding = { ...state.onboarding }
  fresh.badges = [...state.badges]
  return { state: fresh, result: { ok: true } }
}
export function setOnboarding(state, patch, badge) {
  const s = clone(state)
  const out = []
  Object.assign(s.onboarding, patch)
  if (badge) grant(s, badge, out)
  return { state: s, result: { ok: true, badges: out } }
}

// ---------------------------------------------------------------- practice mode
const say = (p, kind, text) => {
  p.fbCount += 1
  p.feedback = { id: p.fbCount, kind, text }
}
function practiceEvent(s, ev, out) {
  const p = s.practice
  if (!p.active) return
  const t = PRACTICE_TASKS.find((x) => !p.done[x.id])
  if (!t) return
  let ok = null
  let hint = null
  if (t.id === 'find' && ev.type === 'select') {
    if (ev.symbol === 'RELIANCE') ok = 'Great! You found Reliance Industries (RELIANCE). Its price, chart and the Buy and Sell panel are on this page.'
  } else if (t.id === 'buy' && ev.type === 'buy') {
    if (ev.symbol !== 'RELIANCE') hint = `You bought ${STOCK_MAP[ev.symbol].name}, but this task is about Reliance Industries. No harm done: it is only virtual money. Search for "Reliance", select it and buy exactly 5 shares.`
    else if (ev.qty !== 5) hint = `You bought ${ev.qty} share${ev.qty > 1 ? 's' : ''} of Reliance, but the task asks for exactly 5. Buy ${ev.qty < 5 ? 'a few more so your total is' : 'again is not needed: this is fine to keep, but to finish the task buy a fresh purchase of'} 5 shares in one order.`
    else ok = 'Excellent! You have successfully purchased 5 virtual shares of Reliance Industries.'
  } else if (t.id === 'portfolio' && ev.type === 'page' && ev.page === 'portfolio') {
    if (s.holdings.RELIANCE) ok = `Well done! There are your Reliance shares: ${s.holdings.RELIANCE.qty} owned, with the average price you paid and your current profit/loss.`
    else hint = 'Your portfolio has no Reliance shares yet. Go to Stock Market, select Reliance and buy 5 shares first.'
  } else if (t.id === 'sip' && ev.type === 'sip') {
    if (ev.monthly === 1000) ok = 'Nice! Your virtual SIP of ₹1,000 per month has started. The first instalment already bought fund units at that day\'s NAV.'
    else hint = `You started a SIP of ${inr(ev.monthly, 0)} a month, but the task asks for ₹1,000. That SIP is fine to keep (or cancel it in My SIPs). Start another one with exactly ₹1,000 to finish this task.`
  } else if (t.id === 'invested' && ev.type === 'answer') {
    const total = summary(s).sipPaid
    if (!s.sips.length) hint = 'You have no SIP yet, so nothing is invested. Start a SIP first, then come back to this task.'
    else if (Math.abs(ev.value - total) < 0.5) ok = `Correct! You have invested ${inr(total)} in SIPs so far: each instalment you pay is added to this total.`
    else hint = `Not quite. You entered ${inr(ev.value)}. The total invested is the sum of every SIP instalment paid so far. Open "My SIPs" and read the "Total invested" card, then try again.`
  } else if (t.id === 'txn' && ev.type === 'page' && ev.page === 'transactions') {
    ok = 'Perfect! Every buy and every SIP instalment you made is listed here with its date, type and amount.'
  }
  if (ok) {
    p.done[t.id] = true
    if (PRACTICE_TASKS.every((x) => p.done[x.id])) {
      say(p, 'success', ok + ' You have completed all practice tasks. Congratulations!')
      grant(s, 'PRACTICE_PRO', out)
    } else say(p, 'success', ok)
  } else if (hint) say(p, 'hint', hint)
}
const practiceRun = (state, ev) => {
  if (!state.practice.active) return { state, result: { ok: true, badges: [] } }
  const s = clone(state)
  const out = []
  practiceEvent(s, ev, out)
  return { state: s, result: { ok: true, badges: out } }
}
export const practiceSelect = (state, symbol) => practiceRun(state, { type: 'select', symbol })
export const practicePage = (state, page) => practiceRun(state, { type: 'page', page })
export function practiceAnswer(state, raw) {
  const value = parseFloat(String(raw).replace(/[₹,\s]/g, ''))
  if (Number.isNaN(value)) {
    const s = clone(state)
    say(s.practice, 'hint', 'Please type the amount as a number, for example 1000.')
    return { state: s, result: { ok: false, badges: [] } }
  }
  return practiceRun(state, { type: 'answer', value })
}
export function practiceStart(state) {
  const s = clone(state)
  s.practice.active = true
  s.practice.done = {}
  say(s.practice, 'info', 'Practice Mode started. Follow the tasks one by one: I will check each one for you.')
  return { state: s, result: { ok: true, badges: [] } }
}
export function practiceStop(state) {
  const s = clone(state)
  s.practice.active = false
  return { state: s, result: { ok: true, badges: [] } }
}
