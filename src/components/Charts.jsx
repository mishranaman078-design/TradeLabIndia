import { useEffect, useId, useRef, useState } from 'react'
import { inrShort, inr } from '../lib/format.js'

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
const UP = '#19d38a'
const DOWN = '#ff5c70'
export const SERIES_COLORS = { invested: '#7f9bff', value: '#19d38a' }

/** Responsive line/area chart with hover crosshair. series: [{name, values, color, area}] */
export function LineChart({ labels, series, height = 240, fmtY = inrShort, fmtTip = inr, fmtX = (x) => x, label = 'Line chart', xTicks = 5, yMinZero = false }) {
  const ref = useRef(null)
  const w = useWidth(ref)
  const uid = useId().replace(/:/g, '')
  const [hover, setHover] = useState(null)
  const n = labels.length
  if (n < 2) return <div ref={ref} />
  const all = series.flatMap((s) => s.values)
  let min = Math.min(...all)
  let max = Math.max(...all)
  if (yMinZero) min = Math.min(0, min)
  if (min === max) { min -= 1; max += 1 }
  const span = max - min
  min -= span * 0.08
  max += span * 0.08
  const yt = Array.from({ length: 4 }, (_, i) => min + ((max - min) * i) / 3)
  const pad = { l: Math.max(40, 16 + Math.max(...yt.map((v) => fmtY(v).length)) * 6.6), r: 12, t: 12, b: 26 }
  const iw = Math.max(10, w - pad.l - pad.r)
  const ih = height - pad.t - pad.b
  const X = (i) => pad.l + (i / (n - 1)) * iw
  const Y = (v) => pad.t + (1 - (v - min) / (max - min)) * ih
  const path = (vals) => vals.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('')
  const xt = Array.from({ length: Math.min(xTicks, n) }, (_, i) => Math.round((i * (n - 1)) / (Math.min(xTicks, n) - 1)))
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX ?? e.touches?.[0]?.clientX) - r.left
    setHover(Math.max(0, Math.min(n - 1, Math.round(((x - pad.l) / iw) * (n - 1)))))
  }
  const first = series[0].values
  const summary = `${label}. From ${fmtTip(first[0])} to ${fmtTip(first[n - 1])}.`
  return (
    <div ref={ref} className="chart" style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={summary} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)} style={{ touchAction: 'pan-y' }}>
          <defs>
            {series.map((s, k) => (
              <linearGradient key={k} id={`${uid}g${k}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={s.color} stopOpacity=".28" />
                <stop offset="1" stopColor={s.color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {yt.map((v, i) => (
            <g key={i}>
              <line x1={pad.l} x2={w - pad.r} y1={Y(v)} y2={Y(v)} className="grid" />
              <text x={pad.l - 8} y={Y(v) + 4} textAnchor="end" className="axis">{fmtY(v)}</text>
            </g>
          ))}
          {xt.map((i, k) => (
            <text key={k} x={X(i)} y={height - 7} textAnchor={k === 0 ? 'start' : k === xt.length - 1 ? 'end' : 'middle'} className="axis">{fmtX(labels[i])}</text>
          ))}
          {series.map((s, k) =>
            s.area ? <path key={'a' + k} d={`${path(s.values)}L${X(n - 1)},${pad.t + ih}L${X(0)},${pad.t + ih}Z`} fill={`url(#${uid}g${k})`} /> : null
          )}
          {series.map((s, k) => (
            <path key={k} d={path(s.values)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dash || undefined} />
          ))}
          {hover != null && (
            <g>
              <line x1={X(hover)} x2={X(hover)} y1={pad.t} y2={pad.t + ih} className="crosshair" />
              {series.map((s, k) => (
                <circle key={k} cx={X(hover)} cy={Y(s.values[hover])} r="4.5" fill={s.color} stroke="#0e1729" strokeWidth="2" />
              ))}
            </g>
          )}
        </svg>
      )}
      {hover != null && w > 0 && (
        <div className="chart-tip" style={{ left: Math.min(Math.max(X(hover), 70), w - 70), top: 4 }}>
          <div className="tip-date">{fmtX(labels[hover], true)}</div>
          {series.map((s, k) => (
            <div key={k} className="tip-row"><i style={{ background: s.color }} />{series.length > 1 && <span>{s.name}</span>}<b>{fmtTip(s.values[hover])}</b></div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Single-series price/value chart: green if it ended higher than it started, red if lower. */
export function AreaChart({ points, color, ...rest }) {
  const vals = points.map((p) => p.value)
  const c = color || (vals[vals.length - 1] >= vals[0] ? UP : DOWN)
  return <LineChart labels={points.map((p) => p.date)} series={[{ name: 'Value', values: vals, color: c, area: true }]} {...rest} />
}

export function Sparkline({ values, width = 84, height = 28 }) {
  if (!values || values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const sp = max - min || 1
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * width).toFixed(1)},${(height - 3 - ((v - min) / sp) * (height - 6)).toFixed(1)}`).join('')
  const up = values[values.length - 1] >= values[0]
  return (
    <svg width={width} height={height} aria-hidden="true" className="spark">
      <path d={d} fill="none" stroke={up ? UP : DOWN} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Donut with legend. segments: [{label, value, color}] */
export function Donut({ segments, size = 150, center, centerSub }) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1
  const r = size / 2 - 12
  const c = 2 * Math.PI * r
  let off = 0
  return (
    <div className="donut-wrap">
      <div className="donut" style={{ width: size, height: size }}>
        <svg width={size} height={size} role="img" aria-label={segments.map((s) => `${s.label} ${((s.value / total) * 100).toFixed(1)}%`).join(', ')}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(148,163,184,.12)" strokeWidth="14" />
          {segments.map((s, i) => {
            const len = (s.value / total) * c
            const el = s.value > 0 && (
              <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth="14"
                strokeDasharray={`${Math.max(0, len - 2)} ${c - Math.max(0, len - 2)}`} strokeDashoffset={-off} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
            )
            off += len
            return el
          })}
        </svg>
        <div className="donut-center"><b>{center}</b>{centerSub && <span>{centerSub}</span>}</div>
      </div>
      <ul className="legend">
        {segments.map((s, i) => (
          <li key={i}><i style={{ background: s.color }} /><span>{s.label}</span><b>{((s.value / total) * 100).toFixed(1)}%</b></li>
        ))}
      </ul>
    </div>
  )
}
