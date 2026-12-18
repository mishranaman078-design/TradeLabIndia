import { useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { PRACTICE_TASKS } from '../data/practice.js'
import Icon from './Icons.jsx'

export default function PracticePanel() {
  const { data, act, go } = useApp()
  const [open, setOpen] = useState(false)
  const [ans, setAns] = useState('')
  const p = data.practice
  if (!p.active) return null
  const done = PRACTICE_TASKS.filter((t) => p.done[t.id]).length
  const cur = PRACTICE_TASKS.find((t) => !p.done[t.id])
  const fb = p.feedback
  const submit = (e) => { e.preventDefault(); act.practiceAnswer(ans) }
  return (
    <aside className={`practice ${open ? 'open' : ''}`} id="practice-panel" aria-label="Practice mode">
      <button className="pr-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="pr-title"><Icon name="target" size={16} /> Practice Mode{!open && <em>{cur ? `Task ${done + 1}: ${cur.title}` : 'All tasks complete!'}</em>}</span>
        <span className="pr-count" data-testid="practice-count">{done}/{PRACTICE_TASKS.length}</span>
        <Icon name="chevronDown" size={16} className={open ? 'flip' : ''} />
      </button>
      {open && (
        <div className="pr-body">
          <div className="progress"><i style={{ width: `${(done / PRACTICE_TASKS.length) * 100}%` }} /></div>
          <ol className="pr-tasks">
            {PRACTICE_TASKS.map((t) => (
              <li key={t.id} className={p.done[t.id] ? 'done' : cur?.id === t.id ? 'cur' : ''} data-testid={`task-${t.id}`}><span>{p.done[t.id] ? <Icon name="check" size={12} strokeWidth={3} /> : ''}</span>{t.title}</li>
            ))}
          </ol>
          {fb && fb.kind !== 'info' && <div className={`pr-fb ${fb.kind}`} role="status" data-testid="practice-feedback"><Icon name={fb.kind === 'success' ? 'check' : 'info'} size={15} /><p>{fb.text}</p></div>}
          {cur ? (
            <div className="pr-cur">
              <small>Current task</small>
              <b>{cur.title}</b>
              <p>{cur.hint}</p>
              {cur.answer && (
                <form onSubmit={submit} className="pr-answer">
                  <input id="practice-answer" aria-label="Total invested in SIPs" placeholder="Total invested (₹)" value={ans} onChange={(e) => setAns(e.target.value)} />
                  <button className="btn sm primary" id="btn-practice-check" type="submit">Check</button>
                </form>
              )}
              <button className="btn sm ghost" onClick={() => go(cur.page, cur.tab ? { tab: cur.tab } : {})}>Take me there <Icon name="arrowRight" size={13} /></button>
            </div>
          ) : (
            <div className="pr-cur"><b>All tasks complete!</b><p>You earned the "Practice Pro" badge.</p></div>
          )}
          <button className="linkbtn" onClick={act.practiceStop}>Exit practice mode</button>
        </div>
      )}
    </aside>
  )
}
