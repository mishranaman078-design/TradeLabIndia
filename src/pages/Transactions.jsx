import { useMemo, useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { inr, signedInr, num } from '../lib/format.js'
import { fmtDate } from '../lib/dates.js'
import { PageHeader } from '../components/Layout.jsx'
import { Card, Empty, TypeChip, PL } from '../components/ui.jsx'
import Icon from '../components/Icons.jsx'

const TYPES = [['ALL', 'All'], ['BUY', 'Stock buys'], ['SELL', 'Stock sales'], ['SIP', 'SIP instalments'], ['REDEEM', 'SIP redemptions']]

export default function Transactions() {
  const { data, go } = useApp()
  const [q, setQ] = useState('')
  const [type, setType] = useState('ALL')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [newest, setNewest] = useState(true)
  const all = data.transactions
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    const out = all.filter((x) =>
      (type === 'ALL' || x.type === type) &&
      (!t || x.name.toLowerCase().includes(t) || (x.symbol || '').toLowerCase().includes(t) || x.type.toLowerCase().includes(t) || (x.note || '').toLowerCase().includes(t)) &&
      (!from || x.date >= from) && (!to || x.date <= to))
    out.sort((a, b) => (a.date === b.date ? parseInt(a.id.slice(1)) - parseInt(b.id.slice(1)) : a.date < b.date ? -1 : 1))
    return newest ? out.reverse() : out
  }, [all, q, type, from, to, newest])
  const clear = () => { setQ(''); setType('ALL'); setFrom(''); setTo('') }
  const filtered = q || type !== 'ALL' || from || to
  return (
    <div className="page">
      <PageHeader title="Transaction History" sub="Every virtual purchase, sale and SIP instalment." />
      <Card className="filters">
        <label className="search"><Icon name="search" size={16} /><input id="txn-search" data-testid="txn-search" type="search" placeholder="Search by company, fund or type" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div className="chips">{TYPES.map(([k, l]) => <button key={k} className={`chip ${type === k ? 'on' : ''}`} data-testid={`filter-${k}`} onClick={() => setType(k)}>{l}</button>)}</div>
        <div className="date-filters">
          <label>From <input id="txn-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>To <input id="txn-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
          <button className="btn sm ghost" onClick={() => setNewest(!newest)}>{newest ? 'Newest first' : 'Oldest first'}</button>
          {filtered && <button className="btn sm ghost" onClick={clear}>Clear filters</button>}
        </div>
      </Card>
      <Card className="table-card" data-tour="txn-table" id="txn-table">
        {all.length === 0 ? (
          <Empty icon="list" title="No transactions yet" text="Buy a share or start a SIP and it will be recorded here." action={<button className="btn primary" onClick={() => go('stocks')}>Make your first virtual trade</button>} />
        ) : rows.length === 0 ? (
          <Empty icon="search" title="No matching transactions" text="Try a different search or clear the filters." action={<button className="btn ghost" onClick={clear}>Clear filters</button>} />
        ) : (
          <div className="table-scroll">
            <table className="rtable" id="txn-table-el">
              <thead><tr><th>Date</th><th>Type</th><th>Description</th><th className="num">Qty / Units</th><th className="num">Price / NAV</th><th className="num">Amount</th><th className="num">Realised P/L</th></tr></thead>
              <tbody>
                {rows.map((t) => {
                  const out = t.type === 'BUY' || t.type === 'SIP'
                  return (
                    <tr key={t.id} data-testid="txn-row" data-type={t.type}>
                      <td data-label="Date">{fmtDate(t.date)}</td>
                      <td data-label="Type"><TypeChip type={t.type} /></td>
                      <td data-label="Description"><b>{t.name}</b><small>{t.symbol || t.note || 'Mutual fund'}</small></td>
                      <td className="num" data-label="Qty / Units">{num(t.qty, t.type === 'SIP' || t.type === 'REDEEM' ? 3 : 0)}</td>
                      <td className="num" data-label="Price / NAV">{inr(t.price, t.type === 'SIP' || t.type === 'REDEEM' ? 4 : 2)}</td>
                      <td className="num" data-label="Amount"><b className={out ? '' : 'up'}>{out ? '-' : '+'}{inr(t.amount)}</b></td>
                      <td className="num" data-label="Realised P/L">{t.pl != null ? <PL value={t.pl}>{signedInr(t.pl)}</PL> : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && <div className="table-foot">Showing {rows.length} of {all.length} transaction{all.length > 1 ? 's' : ''}</div>}
      </Card>
    </div>
  )
}
