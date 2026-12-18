import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { inr, num } from '../lib/format.js'
import { fmtDate } from '../lib/dates.js'
import Icon from './Icons.jsx'

const UP = '#19d38a'
const DOWN = '#ff5c70'
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const clock = (m) => {
  const h = Math.floor(m / 60)
  const mm = String(m % 60).padStart(2, '0')
  return `${((h + 11) % 12) + 1}:${mm} ${h >= 12 ? 'PM' : 'AM'}`
}
const dm = (iso) => { const [, m, d] = iso.split('-'); return `${+d} ${MON[+m - 1]}` }
const my = (iso) => { const [y, m] = iso.split('-'); return `${MON[+m - 1]} ’${y.slice(2)}` }

/** Short label for the x axis. */
function axisLabel(unit, p) {
  if (unit === 'intraday') return clock(p.minute)
  if (unit === 'hourly') return `${dm(p.date)}`
  if (unit === 'weekly') return my(p.date)
  return dm(p.date)
}
/** Full label for the tooltip. */
function tipLabel(unit, p) {
  if (unit === 'intraday') return `${fmtDate(p.date)} · ${clock(p.minute)}`
  if (unit === 'hourly') return `${fmtDate(p.date)} · ${clock(p.minute)}`
  if (unit === 'weekly' && p.endDate && p.endDate !== p.date) return `Week of ${fmtDate(p.date)}`
  return fmtDate(p.date)
}

function niceTicks(min, max, count = 5) {
  const span = max - min || 1
  const raw = span / (count - 1)
  const pow = 10 ** Math.floor(Math.log10(raw))
  const f = raw / pow
  const step = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * pow
  const lo = Math.floor(min / step) * step
  const out = []
  for (let v = lo; v <= max + step * 0.01; v += step) out.push(+v.toFixed(8))
  return { ticks: out.filter((v) => v >= min - step * 0.01 && v <= max + step * 0.01), step }
}
function useWidth(ref) {
  const [w, setW] = useState(0)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)))
    ro.observe(ref.current)
    setW(Math.floor(ref.current.getBoundingClientRect().width))
    return () => ro.disconnect()
  }, [ref])
  return w
}

export function ChartSkeleton({ height }) {
  return (
    <div className="pc-skel" style={{ height }} role="status" aria-live="polite" data-testid="chart-loading">
      <div className="pc-skel-bars" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ height: `${28 + ((i * 37) % 55)}%`, animationDelay: `${i * 40}ms` }} />)}</div>
      <span>Loading chart…</span>
    </div>
  )
}
export function ChartEmpty({ height, title = 'No chart data yet', text = 'There are not enough price points to draw this chart. Try a longer time period.', onRetry }) {
  return (
    <div className="pc-empty" style={{ height }} data-testid="chart-empty">
      <Icon name="chart" size={26} />
      <b>{title}</b>
      <p>{text}</p>
      {onRetry && <button className="btn sm ghost" onClick={onRetry}>Try again</button>}
    </div>
  )
}

/**
 * Large interactive price chart: line (area) or candlesticks.
 * data = { unit, bars:[{date,minute?,o,h,l,c}], line:[{date,minute?,value}], ref }
 */
export default function PriceChart({ data, mode = 'line', height = 400, label = 'Price chart', fmtPrice = (v) => inr(v) }) {
  const wrap = useRef(null)
  const w = useWidth(wrap)
  const uid = useId().replace(/:/g, '')
  const [hover, setHover] = useState(null)
  const compact = w > 0 && w < 520
  const { unit, bars, line, ref } = data
  const candle = mode === 'candle'
  const pts = candle ? bars : line
  const n = pts.length

  const calc = useMemo(() => {
    if (n < 2) return null
    let lo = Infinity
    let hi = -Infinity
    for (const p of pts) {
      const a = candle ? p.l : p.value
      const b = candle ? p.h : p.value
      if (a < lo) lo = a
      if (b > hi) hi = b
    }
    if (unit === 'intraday' && ref) { lo = Math.min(lo, ref); hi = Math.max(hi, ref) }
    if (lo === hi) { lo -= 1; hi += 1 }
    const padv = (hi - lo) * 0.07
    const { ticks, step } = niceTicks(lo - padv, hi + padv, compact ? 4 : 5)
    return { min: Math.min(lo - padv, ticks[0] ?? lo), max: Math.max(hi + padv, ticks[ticks.length - 1] ?? hi), ticks, step }
  }, [pts, n, candle, unit, ref, compact])

  const first = candle ? bars[0]?.o : line[0]?.value
  const last = candle ? bars[n - 1]?.c : line[n - 1]?.value
  const base = ref ?? first
  const up = last >= base
  const color = up ? UP : DOWN

  const onKey = useCallback((e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setHover((h) => Math.max(0, (h ?? n) - 1)) }
    else if (e.key === 'ArrowRight') { e.preventDefault(); setHover((h) => Math.min(n - 1, (h ?? -1) + 1)) }
    else if (e.key === 'Escape') setHover(null)
  }, [n])
  useEffect(() => setHover(null), [data])

  if (!calc) return <ChartEmpty height={height} />
  const dec = calc.step >= 1 ? 0 : calc.step >= 0.1 ? 1 : 2
  const fmtY = (v) => '₹' + num(v, dec)
  const padL = 10
  const padR = compact ? 56 : 70
  const padT = 14
  const padB = 28
  const iw = Math.max(10, w - padL - padR)
  const ih = height - padT - padB
  const slot = iw / (candle ? n : n - 1)
  const X = (i) => padL + (candle ? (i + 0.5) * slot : i * slot)
  const Y = (v) => padT + (1 - (v - calc.min) / (calc.max - calc.min)) * ih
  const nx = compact ? 4 : 6
  const xt = Array.from(new Set(Array.from({ length: Math.min(nx, n) }, (_, k) => Math.round((k * (n - 1)) / (Math.min(nx, n) - 1 || 1)))))
  const path = line.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.value).toFixed(1)}`).join('')
  const area = `${path}L${X(n - 1).toFixed(1)},${padT + ih}L${X(0).toFixed(1)},${padT + ih}Z`
  const bw = Math.max(1.2, Math.min(14, slot * 0.66))

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - r.left
    const i = candle ? Math.floor((x - padL) / slot) : Math.round((x - padL) / slot)
    setHover(Math.max(0, Math.min(n - 1, i)))
  }
  const h = hover != null ? pts[hover] : null
  const hv = h ? (candle ? h.c : h.value) : null
  const hChg = h ? hv - (candle ? h.o : base) : 0
  const hPct = h ? (hChg / (candle ? h.o : base)) * 100 : 0
  const hUp = hChg >= 0
  const summary = `${label}. Starts at ${fmtPrice(first)} and ends at ${fmtPrice(last)}, ${up ? 'up' : 'down'} ${Math.abs(((last - base) / base) * 100).toFixed(2)} percent. Use the left and right arrow keys to read individual points.`

  return (
    <div ref={wrap} className="pc" style={{ height }} tabIndex={0} onKeyDown={onKey} onBlur={() => setHover(null)} aria-label={summary} role="group" data-testid="price-chart" data-mode={mode}>
      {w > 0 && (
        <svg width={w} height={height} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)} style={{ touchAction: 'pan-y' }} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}a`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity=".26" /><stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {calc.ticks.map((v) => (
            <g key={v}>
              <line x1={padL} x2={w - padR} y1={Y(v)} y2={Y(v)} className="grid" />
              <text x={w - padR + 8} y={Y(v) + 4} className="axis">{fmtY(v)}</text>
            </g>
          ))}
          {xt.map((i, k) => (
            <text key={i} x={X(i)} y={height - 8} textAnchor={k === 0 ? 'start' : k === xt.length - 1 ? 'end' : 'middle'} className="axis">{axisLabel(unit, pts[i])}</text>
          ))}
          {unit === 'intraday' && ref >= calc.min && ref <= calc.max && (
            <g><line x1={padL} x2={w - padR} y1={Y(ref)} y2={Y(ref)} className="refline" /><text x={padL + 4} y={Y(ref) - 5} className="axis ref">Prev. close {fmtPrice(ref)}</text></g>
          )}
          {!candle && (
            <g key={`${data.range}-${n}-${mode}`}>
              <path d={area} fill={`url(#${uid}a)`} className="pc-area" />
              <path d={path} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" pathLength="1" className="pc-line" />
            </g>
          )}
          {candle && (
            <g className="pc-candles" key={`${data.range}-${n}-${mode}`}>
              {bars.map((b, i) => {
                const c = b.c >= b.o ? UP : DOWN
                const top = Y(Math.max(b.o, b.c))
                const hgt = Math.max(1.2, Math.abs(Y(b.o) - Y(b.c)))
                return (
                  <g key={i} className={i === hover ? 'on' : ''}>
                    <line x1={X(i)} x2={X(i)} y1={Y(b.h)} y2={Y(b.l)} stroke={c} strokeWidth="1.3" />
                    <rect x={X(i) - bw / 2} y={top} width={bw} height={hgt} rx={bw > 4 ? 1.5 : 0} fill={c} />
                  </g>
                )
              })}
            </g>
          )}
          {!candle && (
            <g><circle cx={X(n - 1)} cy={Y(last)} r="4" fill={color} stroke="#0e1729" strokeWidth="2" className="pc-dot" /></g>
          )}
          <g>
            <line x1={padL} x2={w - padR} y1={Y(last)} y2={Y(last)} stroke={color} strokeOpacity=".45" strokeDasharray="2 4" />
            <rect x={w - padR + 2} y={Y(last) - 10} width={padR - 4} height="20" rx="5" fill={color} />
            <text x={w - padR + 2 + (padR - 4) / 2} y={Y(last) + 4} textAnchor="middle" className="axis tag">{'₹' + num(last, last >= 1000 ? 0 : 2)}</text>
          </g>
          {h && (
            <g>
              <line x1={X(hover)} x2={X(hover)} y1={padT} y2={padT + ih} className="crosshair" />
              <line x1={padL} x2={w - padR} y1={Y(hv)} y2={Y(hv)} className="crosshair" />
              {!candle && <circle cx={X(hover)} cy={Y(hv)} r="5" fill={color} stroke="#0e1729" strokeWidth="2" />}
              <rect x={w - padR + 2} y={Y(hv) - 10} width={padR - 4} height="20" rx="5" fill="#2a3a5e" />
              <text x={w - padR + 2 + (padR - 4) / 2} y={Y(hv) + 4} textAnchor="middle" className="axis tag">{'₹' + num(hv, hv >= 1000 ? 0 : 2)}</text>
            </g>
          )}
        </svg>
      )}
      {h && w > 0 && (
        <div className="pc-tip" style={{ left: Math.min(Math.max(X(hover), 84), w - padR - 74), top: 6 }} data-testid="chart-tip" role="status">
          <div className="tip-date">{tipLabel(unit, h)}</div>
          {candle ? (
            <div className="ohlc">
              <span>Open</span><b>{fmtPrice(h.o)}</b><span>High</span><b>{fmtPrice(h.h)}</b>
              <span>Low</span><b>{fmtPrice(h.l)}</b><span>Close</span><b>{fmtPrice(h.c)}</b>
            </div>
          ) : (
            <div className="tip-price"><b>{fmtPrice(hv)}</b></div>
          )}
          <div className={`tip-chg ${hUp ? 'up' : 'down'}`}>{hUp ? '▲' : '▼'} {hChg >= 0 ? '+' : '−'}{fmtPrice(Math.abs(hChg))} ({hChg >= 0 ? '+' : '−'}{Math.abs(hPct).toFixed(2)}%)</div>
        </div>
      )}
    </div>
  )
}
