import { useState } from 'react'
import { useApp } from '../store/AppContext.jsx'
import * as S from '../store/storage.js'
import Icon, { Logo } from '../components/Icons.jsx'
import { Sparkline } from '../components/Charts.jsx'

const HERO = [14, 15, 14.6, 16, 17.4, 16.8, 18.5, 19.2, 18.7, 20.4, 22, 21.3, 23.8, 25.1, 24.4, 26.9]

export default function Auth() {
  const { login } = useApp()
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [err, setErr] = useState('')
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr('') }
  const submit = (e) => {
    e.preventDefault()
    try {
      if (mode === 'register') login(S.registerUser(f))
      else login(S.loginUser(f))
    } catch (x) { setErr(x.message) }
  }
  return (
    <main className="auth" id="content">
      <section className="auth-hero">
        <div className="brand big"><Logo size={44} /><b>TradeLab</b></div>
        <h1>Learn Investing.<br /><span className="grad">Practice Trading.</span><br />Risk Nothing.</h1>
        <p className="lead">Get <b>₹10,00,000</b> in virtual money. Buy and sell Indian stocks, run monthly SIPs in demo mutual funds, and see how your decisions play out, with zero real risk.</p>
        <ul className="hero-points">
          <li><Icon name="chart" /> Virtual trading on 2,500+ NSE-listed companies (Nifty 50, Sensex 30 and more)</li>
          <li><Icon name="repeat" /> SIP simulator with NAV-based unit calculation</li>
          <li><Icon name="sparkle" /> Guided interactive tour for first-time investors</li>
        </ul>
        <div className="hero-card">
          <div><span>Sample portfolio</span><b>₹12,48,620.50</b><em className="up"><Icon name="up" size={12} /> +24.86%</em></div>
          <Sparkline values={HERO} width={150} height={52} />
        </div>
        <p className="tiny">Educational simulator · no real trades · no financial advice</p>
      </section>
      <section className="auth-card-wrap">
        <div className="auth-card">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={mode === 'login'} id="tab-login" className={mode === 'login' ? 'on' : ''} onClick={() => { setMode('login'); setErr('') }}>Log in</button>
            <button role="tab" aria-selected={mode === 'register'} id="tab-register" className={mode === 'register' ? 'on' : ''} onClick={() => { setMode('register'); setErr('') }}>Register</button>
          </div>
          <h2>{mode === 'login' ? 'Welcome back' : 'Create your demo account'}</h2>
          <p className="muted">{mode === 'login' ? 'Log in to continue practising.' : 'Takes a few seconds. Virtual money only, no real money involved.'}</p>
          <form onSubmit={submit} noValidate>
            {mode === 'register' && (
              <label>Full name<input id="reg-name" data-testid="reg-name" autoComplete="name" value={f.name} onChange={set('name')} placeholder="e.g. Naman Mishra" /></label>
            )}
            <label>Email<input id={mode === 'login' ? 'login-email' : 'reg-email'} data-testid="email" type="email" autoComplete="email" value={f.email} onChange={set('email')} placeholder="you@college.edu" /></label>
            <label>Demo password<input id={mode === 'login' ? 'login-password' : 'reg-password'} data-testid="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.password} onChange={set('password')} placeholder="At least 6 characters" /></label>
            {err && <div className="form-err" role="alert" id="auth-error"><Icon name="alert" size={16} /> {err}</div>}
            <button id="btn-submit-auth" className="btn primary block" type="submit">{mode === 'login' ? 'Log in' : 'Create account'}</button>
          </form>
          <div className="or"><span>or</span></div>
          <button id="btn-demo-login" className="btn ghost block" onClick={() => login(S.ensureDemoUser())}><Icon name="play" size={14} /> Try the demo account</button>
          <p className="tiny"><Icon name="lock" size={12} /> Demo only. Your data stays in this browser. Do not use a real password.</p>
        </div>
      </section>
    </main>
  )
}
