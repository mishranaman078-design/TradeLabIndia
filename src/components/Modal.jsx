import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icons.jsx'

export default function Modal({ open, onClose, title, children, footer, wide, className = '', hideClose }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    const esc = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', esc)
    const f = ref.current?.querySelector('[data-autofocus]') || ref.current
    f?.focus?.()
    document.body.classList.add('no-scroll')
    return () => { document.removeEventListener('keydown', esc); document.body.classList.remove('no-scroll'); prev?.focus?.() }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div ref={ref} className={`modal ${wide ? 'wide' : ''} ${className}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        {!hideClose && <button className="modal-x" onClick={onClose} aria-label="Close"><Icon name="x" /></button>}
        {title && <h2 className="modal-title">{title}</h2>}
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>, document.body)
}
