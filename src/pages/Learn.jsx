import { useState } from 'react'
import { LEARN } from '../data/learn.js'
import { PageHeader } from '../components/Layout.jsx'
import Icon from '../components/Icons.jsx'
import { inr } from '../lib/format.js'
import { useApp } from '../store/AppContext.jsx'

function CompoundTry() {
  const [yrs, setYrs] = useState(10)
  const p = 10000
  const simple = p + p * 0.12 * yrs
  const comp = p * Math.pow(1.12, yrs)
  return (
    <div className="tryit">
      <label>Try it: ₹10,000 at 12% a year for <b>{yrs}</b> years
        <input type="range" min="1" max="30" value={yrs} onChange={(e) => setYrs(+e.target.value)} aria-label="Years" />
      </label>
      <div className="two"><div><span>Simple interest</span><b>{inr(simple, 0)}</b></div><div className="hl"><span>Compound interest</span><b>{inr(comp, 0)}</b></div></div>
    </div>
  )
}

export default function Learn() {
  const { go } = useApp()
  return (
    <div className="page">
      <PageHeader title="TradeLab Academy" sub="Short, simple lessons for first-time investors. No jargon, just the basics." />
      <div className="learn-grid" data-tour="learn-grid" id="learn-grid">
        {LEARN.map((l, i) => (
          <article key={l.id} className="lesson" id={`lesson-${l.id}`}>
            <div className="l-top"><span className="l-ic"><Icon name={l.icon} size={20} /></span><small>Lesson {i + 1}</small></div>
            <h3>{l.title}</h3>
            <p>{l.text}</p>
            <div className="example"><b>Example</b> {l.example}</div>
            {l.tryit && <CompoundTry />}
          </article>
        ))}
      </div>
      <div className="banner">
        <div className="banner-ic"><Icon name="help" size={20} /></div>
        <div><b>Want to see these ideas in action?</b><p>Open the Help Centre for step-by-step tutorials and a full glossary.</p></div>
        <div className="banner-btns"><button className="btn primary sm" onClick={() => go('help')}>Open Help Centre</button></div>
      </div>
    </div>
  )
}
