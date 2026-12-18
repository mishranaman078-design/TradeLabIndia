// Run with: npm test   (plain Node, no browser needed)
import assert from 'node:assert/strict'
import * as E from '../src/store/engine.js'
import { getStockPrice, getNav } from '../src/services/marketData.js'
import { r2 } from '../src/lib/format.js'

let n = 0
const t = (name, fn) => { fn(); n++; console.log('  ok -', name) }
const apply = (st, r) => { assert.ok(r.result.ok, r.result.message); return r.state }
let s = E.createUserData({ name: 'T', email: 't@t.in' })

t('starts with ₹10,00,000 virtual cash', () => {
  assert.equal(s.cash, 1000000)
  assert.equal(E.summary(s).totalValue, 1000000)
  assert.equal(E.summary(s).pl, 0)
})
t('sample prices are deterministic and match the seed price at the as-of date', () => {
  assert.equal(getStockPrice('RELIANCE', '2026-12-11'), 1452.3)
  assert.equal(getStockPrice('RELIANCE', '2026-12-12'), 1452.3) // Saturday = Friday close
  assert.equal(getNav('TLBC', '2026-12-11'), 48.62)
})
t('buy deducts exact amount and creates a holding', () => {
  const cost = r2(5 * 1452.3)
  s = apply(s, E.buy(s, { symbol: 'RELIANCE', qty: 5 }))
  assert.equal(s.cash, r2(1000000 - cost))
  assert.equal(s.holdings.RELIANCE.qty, 5)
  assert.equal(s.holdings.RELIANCE.invested, cost)
  assert.equal(E.summary(s).totalValue, 1000000) // buying alone does not change total value
})
t('cannot buy more than balance or invalid quantities', () => {
  assert.equal(E.buy(s, { symbol: 'MARUTI', qty: 1000 }).result.code, 'INSUFFICIENT')
  assert.equal(E.buy(s, { symbol: 'TCS', qty: 0 }).result.code, 'BAD_QTY')
  assert.equal(E.buy(s, { symbol: 'TCS', qty: 1.5 }).result.code, 'BAD_QTY')
})
t('cannot sell shares you do not own or too many', () => {
  assert.equal(E.sell(s, { symbol: 'TCS', qty: 1 }).result.code, 'NOT_OWNED')
  assert.equal(E.sell(s, { symbol: 'RELIANCE', qty: 6 }).result.code, 'TOO_MANY')
})
t('average price after two buys at different prices', () => {
  s = apply(s, E.advanceTradingDay(s))
  const p2 = getStockPrice('RELIANCE', s.simDate)
  s = apply(s, E.buy(s, { symbol: 'RELIANCE', qty: 5 }))
  const h = E.holdingsView(s)[0]
  assert.equal(h.qty, 10)
  assert.equal(h.avg, r2((r2(5 * 1452.3) + r2(5 * p2)) / 10))
  assert.equal(h.pl, r2(h.value - h.invested))
})
t('sell adds proceeds, books realised P&L, partial then full', () => {
  const before = s.cash
  const price = getStockPrice('RELIANCE', s.simDate)
  const h0 = s.holdings.RELIANCE
  const r = E.sell(s, { symbol: 'RELIANCE', qty: 4 })
  assert.ok(r.result.ok)
  assert.equal(r.state.cash, r2(before + r2(4 * price)))
  assert.equal(r.result.pl, r2(r2(4 * price) - r2((h0.invested * 4) / 10)))
  s = r.state
  s = apply(s, E.sell(s, { symbol: 'RELIANCE', qty: 6 }))
  assert.equal(s.holdings.RELIANCE, undefined)
})
t('accounting identity: total value = capital + realised + unrealised', () => {
  s = apply(s, E.buy(s, { symbol: 'TCS', qty: 3 }))
  s = apply(s, E.startSip(s, { fundId: 'TLBC', monthly: 5000, months: 12, startDate: s.simDate }))
  s = apply(s, E.advanceMonth(s))
  s = apply(s, E.advanceMonth(s))
  const m = E.summary(s)
  assert.ok(Math.abs(m.totalValue - (1000000 + m.realisedPL + m.unrealisedPL)) < 0.05, `${m.totalValue} vs ${1000000 + m.realisedPL + m.unrealisedPL}`)
})
t('SIP: instalments use the NAV on each instalment date', () => {
  const sip = s.sips[0]
  assert.equal(sip.instalments.filter((i) => i.status === 'done').length, 3)
  for (const i of sip.instalments.filter((x) => x.status === 'done')) {
    assert.equal(i.nav, getNav('TLBC', i.date))
    assert.equal(i.units, Math.round((5000 / i.nav) * 1000) / 1000)
  }
  assert.equal(sip.invested, 15000)
  const v = E.sipView(s, sip)
  assert.equal(v.value, r2(sip.units * getNav('TLBC', s.simDate)))
  assert.equal(v.pl, r2(v.value - 15000))
})
t('SIP: pause skips, resume continues, cancel stops, redeem returns cash', () => {
  const id = s.sips[0].id
  s = apply(s, E.setSipStatus(s, id, 'pause'))
  s = apply(s, E.advanceMonth(s))
  assert.equal(s.sips[0].instalments.filter((i) => i.status === 'skipped').length, 1)
  s = apply(s, E.setSipStatus(s, id, 'resume'))
  s = apply(s, E.advanceMonth(s))
  assert.equal(s.sips[0].instalments.filter((i) => i.status === 'done').length, 4)
  s = apply(s, E.setSipStatus(s, id, 'cancel'))
  assert.equal(s.sips[0].status, 'cancelled')
  const cash = s.cash
  const r = E.redeemSip(s, id)
  assert.ok(r.result.ok)
  assert.equal(r.state.cash, r2(cash + r.result.value))
  assert.equal(r.state.sips[0].units, 0)
})
t('SIP started in the past processes back-dated instalments', () => {
  const x = apply(s, E.startSip(s, { fundId: 'TLIX', monthly: 1000, months: 12, startDate: '2026-06-11' }))
  const sip = x.sips[x.sips.length - 1]
  const expected = E.sipSchedule('2026-06-11', 12).filter((d) => d <= x.simDate).length
  assert.equal(sip.instalments.filter((i) => i.status === 'done').length, expected)
  assert.equal(E.startSip(s, { fundId: 'TLIX', monthly: 100, months: 12, startDate: s.simDate }).result.code, 'BAD_AMOUNT')
})
t('reset restores ₹10,00,000 and keeps the account', () => {
  const r = E.resetAccount(s).state
  assert.equal(r.cash, 1000000); assert.equal(r.transactions.length, 0); assert.equal(r.profile.email, 't@t.in')
})
t('practice mode gives feedback for correct and wrong steps', () => {
  let p = apply(null, E.practiceStart(E.createUserData({ name: 'P' })))
  p = apply(p, E.practiceSelect(p, 'RELIANCE')); assert.ok(p.practice.done.find)
  p = apply(p, E.buy(p, { symbol: 'RELIANCE', qty: 3 })); assert.equal(p.practice.feedback.kind, 'hint')
  p = apply(p, E.buy(p, { symbol: 'RELIANCE', qty: 5 })); assert.ok(p.practice.done.buy)
  assert.match(p.practice.feedback.text, /successfully purchased 5 virtual shares of Reliance/)
  p = apply(p, E.practicePage(p, 'portfolio')); assert.ok(p.practice.done.portfolio)
  p = apply(p, E.startSip(p, { fundId: 'TLBC', monthly: 1000, months: 12, startDate: p.simDate })); assert.ok(p.practice.done.sip)
  p = apply(p, E.practiceAnswer(p, '₹2,000')); assert.equal(p.practice.feedback.kind, 'hint')
  p = apply(p, E.practiceAnswer(p, '1,000')); assert.ok(p.practice.done.invested)
  p = apply(p, E.practicePage(p, 'transactions')); assert.ok(p.badges.includes('PRACTICE_PRO'))
})
console.log(`\n${n} engine tests passed`)
