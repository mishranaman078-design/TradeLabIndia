import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { GLOSSARY } from '../data/glossary.js'
import Icon from './Icons.jsx'

/** Small (i) icon. Hover, focus or tap to read a beginner-friendly explanation. */
export default function InfoTip({ term }) {
  const g = GLOSSARY[term]
  const btn = useRef(null)
  const pop = useRef(null)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ left: 0, top: 0 })
  const hoverTimer = useRef()
  useLayoutEffect(() => {
    if (!open || !btn.current || !pop.current) return
    const b = btn.current.getBoundingClientRect()
    const p = pop.current.getBoundingClientRect()
    const vw = window.innerWidth
    const left = Math.min(Math.max(8, b.left + b.width / 2 - p.width / 2), vw - p.width - 8)
    let top = b.bottom + 8
    if (top + p.height > window.innerHeight - 8) top = Math.max(8, b.top - p.height - 8)
    setPos({ left, top })
  }, [open])
  useEffect(() => {
    if (!open) return
    const close = (e) => { if (!btn.current?.contains(e.target) && !pop.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    window.addEventListener('scroll', () => setOpen(false), { once: true, passive: true })
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  if (!g) return null
  return (
    <>
      <button ref={btn} type="button" className="info-btn" aria-label={`What is ${g.term}?`} aria-expanded={open} data-info={term}
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o) }}
        onMouseEnter={() => { clearTimeout(hoverTimer.current); hoverTimer.current = setTimeout(() => setOpen(true), 120) }}
        onMouseLeave={() => { clearTimeout(hoverTimer.current) }}>
        <Icon name="info" size={14} />
      </button>
      {open && createPortal(
        <div ref={pop} className="info-pop" role="tooltip" style={{ left: pos.left, top: pos.top }} onMouseLeave={() => setOpen(false)}>
          <b>{g.term}</b>
          <p>{g.text}</p>
        </div>, document.body)}
    </>
  )
}
export const Label = ({ term, children }) => <span className="lbl">{children}<InfoTip term={term} /></span>
