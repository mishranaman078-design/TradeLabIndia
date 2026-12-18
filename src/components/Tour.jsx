import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '../store/AppContext.jsx'
import { TOUR_STEPS } from '../data/tourSteps.js'
import Icon from './Icons.jsx'

const PAD = 7
const same = (a, b) => a && b && Math.abs(a.top - b.top) < 0.5 && Math.abs(a.left - b.left) < 0.5 && Math.abs(a.width - b.width) < 0.5 && Math.abs(a.height - b.height) < 0.5

/** First element matching the selector that is actually visible (desktop/mobile nav can both exist in the DOM). */
function findVisible(sel) {
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) return el
  }
  return null
}

export default function Tour() {
  const { tour, setTour, endTour, go, page, sipTab, setSipTab, symbol } = useApp()
  const step = TOUR_STEPS[tour.step]
  const [rect, setRect] = useState(null)
  const [status, setStatus] = useState('seeking') // seeking | found | missing
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })
  const [pos, setPos] = useState(null)
  const elRef = useRef(null)
  const tipRef = useRef(null)
  const nextRef = useRef(null)
  const total = TOUR_STEPS.length

  // 1) get to the right page/tab for this step
  useEffect(() => {
    if (!tour.active) return
    setStatus('seeking'); setRect(null); setPos(null); elRef.current = null
    if (step.tab && sipTab !== step.tab) setSipTab(step.tab)
    if (page !== step.page || (step.symbol && symbol !== step.symbol)) go(step.page, { ...(step.tab ? { tab: step.tab } : {}), ...(step.symbol ? { symbol: step.symbol } : {}) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour.active, tour.step])

  // 2) once we are on that page, find the real element and scroll it into view
  useEffect(() => {
    if (!tour.active || page !== step.page || (step.tab && sipTab !== step.tab) || (step.symbol && symbol !== step.symbol)) return
    let tries = 0
    let timer
    const seek = () => {
      const el = findVisible(step.target)
      if (el) {
        elRef.current = el
        const r = el.getBoundingClientRect()
        const vh = window.innerHeight
        const mobile = window.innerWidth < 720
        const tall = r.height > vh * 0.55
        const topWanted = mobile ? 70 : tall ? 84 : Math.max(84, (vh - r.height) / 2 - 20)
        window.scrollTo({ top: Math.max(0, window.scrollY + r.top - topWanted), behavior: 'auto' })
        requestAnimationFrame(() => {
          const rr = el.getBoundingClientRect()
          setRect({ top: rr.top, left: rr.left, width: rr.width, height: rr.height })
          setStatus('found')
        })
      } else if (++tries > 25) {
        setStatus('missing') // handle missing elements gracefully
      } else timer = setTimeout(seek, 100)
    }
    seek()
    return () => clearTimeout(timer)
  }, [tour.active, tour.step, page, sipTab, symbol, step])

  // 3) keep the spotlight glued to the element on scroll / resize / layout changes
  useEffect(() => {
    if (!tour.active || status !== 'found') return
    const update = () => {
      setVp({ w: window.innerWidth, h: window.innerHeight })
      const el = elRef.current
      if (!el || !el.isConnected) return
      const r = el.getBoundingClientRect()
      const n = { top: r.top, left: r.left, width: r.width, height: r.height }
      setRect((p) => (same(p, n) ? p : n))
    }
    const id = setInterval(update, 150)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => { clearInterval(id); window.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [tour.active, status])

  // 4) place the tooltip so it never leaves the screen
  useLayoutEffect(() => {
    if (!tour.active || status === 'seeking' || !tipRef.current) return
    const t = tipRef.current.getBoundingClientRect()
    const { w, h } = vp
    if (w < 720 || !rect) return setPos(null)
    const clampL = (x) => Math.min(Math.max(12, x), w - t.width - 12)
    const clampT = (y) => Math.min(Math.max(12, y), h - t.height - 12)
    const g = 16
    const cands = [
      { ok: rect.top + rect.height + PAD + g + t.height <= h - 12, top: rect.top + rect.height + PAD + g, left: clampL(rect.left + rect.width / 2 - t.width / 2) },
      { ok: rect.top - PAD - g - t.height >= 12, top: rect.top - PAD - g - t.height, left: clampL(rect.left + rect.width / 2 - t.width / 2) },
      { ok: rect.left + rect.width + PAD + g + t.width <= w - 12, top: clampT(rect.top), left: rect.left + rect.width + PAD + g },
      { ok: rect.left - PAD - g - t.width >= 12, top: clampT(rect.top), left: rect.left - PAD - g - t.width },
    ]
    const c = cands.find((x) => x.ok)
    setPos(c ? { top: c.top, left: c.left } : { top: h - t.height - 20, left: clampL((w - t.width) / 2) })
  }, [tour.active, tour.step, status, rect, vp])

  const next = useCallback(() => (tour.step >= total - 1 ? endTour(true) : setTour({ active: true, step: tour.step + 1 })), [tour.step, total, endTour, setTour])
  const prev = useCallback(() => tour.step > 0 && setTour({ active: true, step: tour.step - 1 }), [tour.step, setTour])
  useEffect(() => {
    if (!tour.active) return
    const k = (e) => {
      if (e.key === 'Escape') endTour(false)
      else if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') prev()
    }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [tour.active, next, prev, endTour])
  useEffect(() => { if (tour.active && status !== 'seeking') nextRef.current?.focus({ preventScroll: true }) }, [tour.active, tour.step, status])
  useEffect(() => { document.body.classList.toggle('touring', tour.active); return () => document.body.classList.remove('touring') }, [tour.active])

  if (!tour.active) return null
  const mobile = vp.w < 720
  const last = tour.step === total - 1
  const hasRect = status === 'found' && rect
  const style = mobile ? undefined : pos ? { top: pos.top, left: pos.left } : { top: -9999, left: -9999 }
  return createPortal(
    <div className="tour" role="dialog" aria-modal="true" aria-label={`Tour step ${tour.step + 1} of ${total}`} data-testid="tour">
      <div className={`tour-blocker ${hasRect ? '' : 'dim'}`} />
      {hasRect && <div className="tour-spot" style={{ top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }} />}
      {status !== 'seeking' && (
        <div ref={tipRef} className={`tour-tip ${mobile ? 'sheet' : ''} ${!hasRect ? 'center' : ''}`} style={hasRect ? style : undefined} data-testid="tour-tip">
          <div className="tour-meta">
            <span id="tour-progress">Step {tour.step + 1} of {total}</span>
            <button className="tour-x" onClick={() => endTour(false)} aria-label="Exit tour" id="btn-tour-exit"><Icon name="x" size={16} /></button>
          </div>
          <div className="tour-bar"><i style={{ width: `${((tour.step + 1) / total) * 100}%` }} /></div>
          <h3 id="tour-title">{step.title}</h3>
          <p>{step.body}</p>
          {status === 'missing' && <p className="tour-miss">This part of the screen is not visible right now, but you can still continue.</p>}
          <div className="tour-btns">
            <button id="btn-tour-skip" className="linkbtn" onClick={() => endTour(false)}>Skip tour</button>
            <span className="grow" />
            <button id="btn-tour-prev" className="btn ghost sm" onClick={prev} disabled={tour.step === 0}>Previous</button>
            <button id="btn-tour-next" ref={nextRef} className="btn primary sm" onClick={next}>{last ? 'Finish' : 'Next'}</button>
          </div>
        </div>
      )}
    </div>,
    document.body
  )
}
