import { useMemo } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { holdingsView, START_CAPITAL } from '../store/engine.js'
import { inr, signedInr, num, pct, tone } from '../lib/format.js'
import { fmtDate, fmtShort } from '../lib/dates.js'
import { PageHeader, DataStamp } from '../components/Layout.jsx'
import { Card, StatCard, Change, PL, Empty } from '../components/ui.jsx'
import { Label } from '../components/InfoTip.jsx'
import { Donut, AreaChart } from '../components/Charts.jsx'
import Icon from '../components/Icons.jsx'

const COLORS = ['#19d38a', '#7f9bff', '#f5b942', '#ff8fb1', '#5ad1e6', '#b79cff', '#9ad06c', '#ffa56b']

export default function Portfolio() {
  const { data, summary: m, go, act } = useApp()
  const holds = useMemo(() => holdingsView(data), [data])
  const snaps = data.snapshots.map((x) => ({ date: x.date, value: x.value }))
  const T = tone(m.pl)
  return (
    <div className="page">
      <PageHeader title="My Portfolio" sub="Everything you own in one place: your wallet, your shares and your SIPs."><DataStamp date={data.simDate} compact /></PageHeader>
      <div className="stat-grid" data-tour="dash-summary" id="overall-summary">
        <StatCard id="stat-portfolio" label={<Label term="portfolio-value">Portfolio Value</Label>} icon="wallet" value={inr(m.totalValue)} sub={`Started with ${inr(START_CAPITAL, 0)}`} />
        <StatCard id="stat-cash" label={<Label term="available-balance">Available Balance</Label>} icon="wallet" value={inr(m.cash)} sub="Virtual cash you can invest" />
        <StatCard id="stat-invested" label={<Label term="total-invested">Total Invested</Label>} icon="briefcase" value={inr(m.totalInvested)} sub="Stocks + SIPs you hold" />
        <StatCard id="stat-pl" accent={T} label="Total Profit / Loss" icon={m.pl >= 0 ? 'up' : 'down'} value={<PL value={m.pl}>{signedInr(m.pl)}</PL>} sub="Portfolio value minus ₹10,00,000" />
        <StatCard id="stat-return" accent={T} label={<Label term="return-pct">Overall Return</Label>} icon="trend" value={<PL value={m.pl}>{pct(m.retPct)}</PL>} sub="On your starting capital" />
      </div>
      <div className="grid-2-1">
        <Card title="Portfolio performance" right={<span className="muted sm">Since {fmtDate(data.snapshots[0].date)}</span>} id="perf-card">
          {snaps.length >= 3 ? (
            <AreaChart points={snaps} height={250} fmtY={(v) => '₹' + num(Math.round(v))} fmtX={(d, full) => (full ? fmtDate(d) : fmtShort(d))} label="Portfolio value over time" />
          ) : (
            <Empty icon="trend" title="Your performance chart starts here" text="Each trading day adds a point to this chart. Use “Next trading day” at the top to move the market forward and watch your portfolio change."
              action={<button className="btn primary sm" onClick={act.nextDay}>Simulate next trading day</button>} />
          )}
        </Card>
        <Card title="Where your money is" id="wallet-split">
          <Donut size={132} center={inr(m.totalValue, 0)} centerSub="Portfolio"
            segments={[{ label: 'Available cash', value: Math.max(m.cash, 0), color: '#7f9bff' }, { label: 'Stocks', value: m.stocksValue, color: '#19d38a' }, { label: 'SIPs', value: m.sipValue, color: '#f5b942' }]} />
          <dl className="kv">
            <div><dt>Invested in stocks</dt><dd id="wallet-stocks">{inr(m.stocksInvested)}</dd></div>
            <div><dt>Invested in SIPs</dt><dd id="wallet-sips">{inr(m.sipInvested)}</dd></div>
          </dl>
        </Card>
      </div>
      <h2 className="sec-title">Your shares</h2>
      <div className="stat-grid four">
        <StatCard label={<Label term="total-invested">Invested amount</Label>} icon="briefcase" value={inr(m.stocksInvested)} sub={`${holds.length} compan${holds.length === 1 ? 'y' : 'ies'}`} id="pf-invested" />
        <StatCard label="Current market value" icon="chart" value={inr(m.stocksValue)} sub="Shares × current price" id="pf-value" />
        <StatCard label={<Label term="unrealised-pl">Unrealised P/L</Label>} accent={m.stocksPL > 0 ? 'up' : m.stocksPL < 0 ? 'down' : ''} icon="trend" value={<PL value={m.stocksPL}>{signedInr(m.stocksPL)}</PL>} sub="If you sold at today's price" id="pf-unrealised" />
        <StatCard label={<Label term="realised-pl">Realised P/L</Label>} accent={m.realisedPL > 0 ? 'up' : m.realisedPL < 0 ? 'down' : ''} icon="check" value={<PL value={m.realisedPL}>{signedInr(m.realisedPL)}</PL>} sub="Locked in by selling" id="pf-realised" />
      </div>

      <Card className="table-card" data-tour="portfolio-table" id="portfolio-table">
        {holds.length === 0 ? (
          <Empty icon="briefcase" title="You do not own any shares yet" text="Pick a company in the Stock Market, enter a quantity and confirm a virtual purchase. It will appear here with its profit or loss."
            action={<button id="btn-goto-stocks" className="btn primary" onClick={() => go('stocks')}>Explore the stock market</button>} />
        ) : (
          <div className="table-scroll">
            <table className="rtable" id="holdings-table">
              <thead>
                <tr>
                  <th>Company</th><th className="num">Shares</th>
                  <th className="num"><Label term="avg-price">Avg. price</Label></th>
                  <th className="num">Current price</th><th className="num">Invested</th><th className="num">Market value</th>
                  <th className="num">Profit / Loss</th><th></th>
                </tr>
              </thead>
              <tbody>
                {holds.map((h) => (
                  <tr key={h.symbol} data-symbol={h.symbol} data-testid={`holding-${h.symbol}`}>
                    <td data-label="Company"><b>{h.name}</b><small>{h.symbol} · {h.sector}</small></td>
                    <td className="num" data-label="Shares">{num(h.qty)}</td>
                    <td className="num" data-label="Avg. price">{inr(h.avg)}</td>
                    <td className="num" data-label="Current price">{inr(h.price)}</td>
                    <td className="num" data-label="Invested">{inr(h.invested)}</td>
                    <td className="num" data-label="Market value">{inr(h.value)}</td>
                    <td className="num" data-label="Profit / Loss"><PL value={h.pl}>{signedInr(h.pl)}</PL><br /><Change value={h.plPct} /></td>
                    <td className="act">
                      <button className="btn sm ghost" onClick={() => go('stock', { symbol: h.symbol, side: 'buy' })}>Buy more</button>
                      <button className="btn sm danger-ghost" data-testid={`sell-${h.symbol}`} onClick={() => go('stock', { symbol: h.symbol, side: 'sell' })}>Sell</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {holds.length > 0 && (
        <Card title={<Label term="diversification">Diversification</Label>}>
          <Donut size={150} center={`${holds.length}`} centerSub={holds.length === 1 ? 'company' : 'companies'}
            segments={holds.map((h, i) => ({ label: h.name, value: h.value, color: COLORS[i % COLORS.length] }))} />
          {holds.length === 1 && <p className="muted sm">Tip: all your money is in one company. Spreading it across several companies lowers risk.</p>}
        </Card>
      )}
      <p className="muted sm"><Icon name="info" size={13} /> Your SIP holdings are shown in <a href="#sip" onClick={(e) => { e.preventDefault(); go('sip', { tab: 'portfolio' }) }}>SIP Investment → My SIPs</a>.</p>
    </div>
  )
}
