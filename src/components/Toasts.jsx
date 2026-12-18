import Icon from './Icons.jsx'
export default function Toasts({ toasts, dismiss }) {
  return (
    <div className="toasts" aria-live="polite" role="status">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`} data-testid="toast">
          <span className="toast-ic"><Icon name={t.type === 'error' ? 'alert' : t.type === 'badge' ? 'trophy' : t.type === 'hint' ? 'info' : 'check'} size={18} /></span>
          <div><b>{t.title}</b>{t.message && <p>{t.message}</p>}</div>
          <button onClick={() => dismiss(t.id)} aria-label="Dismiss"><Icon name="x" size={14} /></button>
        </div>
      ))}
    </div>
  )
}
