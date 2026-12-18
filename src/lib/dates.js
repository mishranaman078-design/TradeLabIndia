// Small date helpers. All dates are plain ISO strings "YYYY-MM-DD" (UTC, no time zones to worry about).
const DAY = 86400000
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const parseISO = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
export const toISO = (d) => d.toISOString().slice(0, 10)
export const addDays = (iso, n) => toISO(new Date(parseISO(iso).getTime() + n * DAY))
export const daysInMonth = (y, m0) => new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate()

/** Add whole months, keeping the same day-of-month where possible (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(iso, n, anchorDay) {
  const d = parseISO(iso)
  const day = anchorDay ?? d.getUTCDate()
  const total = d.getUTCFullYear() * 12 + d.getUTCMonth() + n
  const y = Math.floor(total / 12)
  const m = ((total % 12) + 12) % 12
  return toISO(new Date(Date.UTC(y, m, Math.min(day, daysInMonth(y, m)))))
}
export const isWeekend = (iso) => {
  const w = parseISO(iso).getUTCDay()
  return w === 0 || w === 6
}
export const nextTradingDay = (iso) => {
  let d = addDays(iso, 1)
  while (isWeekend(d)) d = addDays(d, 1)
  return d
}
export const fmtDate = (iso) => {
  const d = parseISO(iso)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}
export const fmtDateLong = (iso) => `${WEEK[parseISO(iso).getUTCDay()]}, ${fmtDate(iso)}`
export const fmtShort = (iso) => {
  const d = parseISO(iso)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}
export const fmtMonthYear = (iso) => {
  const d = parseISO(iso)
  return `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`
}
