import { useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import { BADGES, START_CAPITAL } from '../store/engine.js'
import { getDataSource } from '../services/marketData.js'
import { inr } from '../lib/format.js'
import { PageHeader } from '../components/Layout.jsx'
import { Card } from '../components/ui.jsx'
import ResetModal from '../components/ResetModal.jsx'
import Icon from '../components/Icons.jsx'

export default function Profile() {
  const { data, go, startTour, act, logout } = useApp()
  const [reset, setReset] = useState(false)
  const src = getDataSource()
  const initials = data.profile.name.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase()
  const unlocked = data.badges.length
  return (
    <div className="page profile-page">
      <PageHeader title="Profile & Settings" sub="Your account, achievements and learning tools." />
      <div className="profile-grid">
        <Card className="id-card">
          <div className="id-top">
            <div className="avatar big">{initials}</div>
            <div><h2 id="profile-name">{data.profile.name}</h2><p className="muted" id="profile-email">{data.profile.email}</p></div>
          </div>
          <dl className="kv">
            <div><dt>Starting virtual capital</dt><dd>{inr(START_CAPITAL, 0)}</dd></div>
            <div><dt>Account type</dt><dd>Demo (virtual money only)</dd></div>
            <div><dt>Where your data lives</dt><dd>This browser only</dd></div>
          </dl>
          <p className="tiny">Everything you do is saved in this browser on this device, so it is still here after you refresh. Nothing is sent to a server.</p>
        </Card>

        <Card title="Learning tools" id="learning-tools">
          <ul className="tool-list">
            <li><span><Icon name="sparkle" size={18} /></span><div><b>Welcome tour</b><p>A 12-step walk through the real TradeLab screens.</p></div><button id="btn-restart-tour-profile" className="btn ghost sm" onClick={startTour}>Restart tour</button></li>
            <li><span><Icon name="target" size={18} /></span><div><b>Practice Mode</b><p>Six small tasks with instant feedback.</p></div><button id="btn-practice-profile" className="btn ghost sm" onClick={() => { act.practiceStart(); go('stocks') }}>{data.practice.active ? 'Restart' : 'Start'}</button></li>
            <li><span><Icon name="help" size={18} /></span><div><b>Help Centre</b><p>Tutorials, FAQ and a glossary of terms.</p></div><button className="btn ghost sm" onClick={() => go('help')}>Open</button></li>
            <li><span><Icon name="grad" size={18} /></span><div><b>TradeLab Academy</b><p>Short lessons on shares, funds and SIPs.</p></div><button className="btn ghost sm" onClick={() => go('learn')}>Open</button></li>
          </ul>
        </Card>
      </div>

      <Card title="Achievements" right={<span className="muted sm">{unlocked} of {Object.keys(BADGES).length} unlocked</span>} id="achievements">
        <div className="badges">
          {Object.entries(BADGES).map(([id, b]) => (
            <div key={id} className={`badge ${data.badges.includes(id) ? 'on' : ''}`}>
              <Icon name={b.icon} size={20} /><div><b>{b.name}</b><span>{b.desc}</span></div>
            </div>
          ))}
        </div>
      </Card>

      <div className="profile-grid">
        <Card title="Account" id="account-card">
          <p className="muted sm">Reset starts you over with a fresh ₹10,00,000 and no holdings, SIPs or transactions. Your badges and tour progress stay.</p>
          <div className="btn-row">
            <button id="btn-reset-account" className="btn danger-ghost" onClick={() => setReset(true)}><Icon name="refresh" size={15} /> Reset demo account</button>
            <button id="btn-logout-profile" className="btn ghost" onClick={logout}><Icon name="logout" size={15} /> Log out</button>
          </div>
        </Card>
        <Card title="About the data" id="about-data">
          <p className="muted sm"><b>{src.name}.</b> {src.notice}</p>
          <p className="muted sm">Company names, symbols and index membership follow NSE lists. All prices, charts and fund NAVs are made-up sample values, and the demo funds are fictional.</p>
        </Card>
      </div>
      <ResetModal open={reset} onClose={() => setReset(false)} />
    </div>
  )
}
