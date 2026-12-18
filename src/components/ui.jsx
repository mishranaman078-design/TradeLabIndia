import Icon from './Icons.jsx'
import { pct, signedInr, tone } from '../lib/format.js'

/** ▲ +1.2% / ▼ -0.8% : colour AND arrow, so it never relies on colour alone. */
export function Change({ value, amount, className = '', showArrow = true }) {
  const t = tone(value)
  return (
    <span className={`chg ${t} ${className}`}>
      {showArrow && t !== 'flat' && <Icon name={t === 'up' ? 'up' : 'down'} size={12} strokeWidth={2.4} />}
      {amount != null && <span>{signedInr(amount)}</span>}
      <span>{amount != null ? `(${pct(value)})` : pct(value)}</span>
    </span>
  )
}
export const PL = ({ value, children, className = '' }) => <span className={`pl ${tone(value)} ${className}`}>{children}</span>

export function StatCard({ label, value, sub, icon, accent, id, children }) {
  return (
    <div className={`stat ${accent || ''}`} id={id} data-testid={id}>
      <div className="stat-top"><span className="stat-label">{label}</span>{icon && <span className="stat-ic"><Icon name={icon} size={16} /></span>}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
      {children}
    </div>
  )
}
export function Empty({ icon = 'briefcase', title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-ic"><Icon name={icon} size={26} /></div>
      <b>{title}</b>
      <p>{text}</p>
      {action}
    </div>
  )
}
export const Card = ({ title, right, children, className = '', ...rest }) => (
  <section className={`card ${className}`} {...rest}>
    {(title || right) && <div className="card-head"><h3>{title}</h3>{right}</div>}
    {children}
  </section>
)
export const TypeChip = ({ type }) => {
  const map = { BUY: ['Buy', 'buy'], SELL: ['Sell', 'sell'], SIP: ['SIP', 'sip'], REDEEM: ['Redeem', 'sell'] }
  const [l, c] = map[type] || [type, '']
  return <span className={`tchip ${c}`}>{l}</span>
}
