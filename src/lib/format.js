// Number formatting. Every amount in TradeLab is in Indian Rupees (₹) with Indian digit grouping.
export const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100
export const r3 = (n) => Math.round((n + Number.EPSILON) * 1000) / 1000

/** inr(1000000) -> "₹10,00,000.00" */
export function inr(n, dec = 2) {
  if (n == null || Number.isNaN(n)) return '—'
  const v = r2(n)
  const s = Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec })
  return (v < 0 ? '-' : '') + '₹' + s
}
/** signedInr(250) -> "+₹250.00" ; signedInr(-250) -> "-₹250.00" */
export function signedInr(n, dec = 2) {
  const v = r2(n)
  if (v === 0) return inr(0, dec)
  return (v > 0 ? '+' : '-') + '₹' + Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec })
}
/** pct(1.234) -> "+1.23%" */
export function pct(n, dec = 2) {
  if (n == null || Number.isNaN(n)) return '—'
  const f = 10 ** dec
  const v = Math.round(n * f) / f
  if (v === 0) return (0).toFixed(dec) + '%'
  return (v > 0 ? '+' : '') + v.toFixed(dec) + '%'
}
export const num = (n, dec = 0) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec })
/** Market cap given in ₹ crore. */
export function inrCr(cr) {
  if (cr >= 100000) return '₹' + (cr / 100000).toFixed(2) + ' L Cr'
  return '₹' + num(Math.round(cr)) + ' Cr'
}
/** Compact axis label: 1250000 -> "₹12.5L" */
export function inrShort(n) {
  const a = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  if (a >= 10000000) return sign + '₹' + (a / 10000000).toFixed(2).replace(/\.?0+$/, '') + 'Cr'
  if (a >= 100000) return sign + '₹' + (a / 100000).toFixed(2).replace(/\.?0+$/, '') + 'L'
  if (a >= 1000) return sign + '₹' + (a / 1000).toFixed(1).replace(/\.0$/, '') + 'K'
  return sign + '₹' + Math.round(a)
}
export const tone = (n) => (n > 0 ? 'up' : n < 0 ? 'down' : 'flat')
