import { useApp } from '../store/AppContext.jsx'
import Modal from './Modal.jsx'
import Icon from './Icons.jsx'

export function WelcomeModal() {
  const { data, tour, startTour, act, setTour } = useApp()
  const open = !data.onboarding.welcomeSeen && !tour.active
  return (
    <Modal open={open} onClose={act.welcomeSeen} wide className="welcome" hideClose>
      <div className="welcome-art"><Icon name="sparkle" size={30} /></div>
      <h2 id="welcome-title">Welcome to TradeLab!</h2>
      <p className="welcome-sub">Your journey towards understanding investing starts here.</p>
      <div className="welcome-cash"><span>Your virtual starting capital</span><b>₹10,00,000</b></div>
      <p>You have received <b>₹10,00,000 in virtual money</b> to practise stock market trading and mutual fund investments <b>without risking real money</b>.</p>
      <div className="welcome-btns">
        <button id="btn-start-tour" data-autofocus className="btn primary lg" onClick={startTour}><Icon name="play" size={14} /> Start Interactive Tour</button>
        <button id="btn-skip-tour" className="btn ghost lg" onClick={act.welcomeSeen}>Skip for Now</button>
      </div>
      <p className="tiny">You can restart the tour any time from the Help Centre.</p>
    </Modal>
  )
}

export function TourComplete() {
  const { completeOpen, setCompleteOpen, go, act } = useApp()
  const close = (page, opts) => { setCompleteOpen(false); go(page, opts) }
  return (
    <Modal open={completeOpen} onClose={() => setCompleteOpen(false)} wide className="welcome" hideClose>
      <div className="welcome-art done"><Icon name="trophy" size={30} /></div>
      <h2 id="complete-title">You're Ready to Invest!</h2>
      <p>You have completed your TradeLab introduction. Start exploring the virtual stock market and practise your investment strategies.</p>
      <div className="badge-earned"><Icon name="trophy" size={18} /><div><small>Badge unlocked</small><b>First Steps in Investing</b></div></div>
      <div className="welcome-btns three">
        <button id="btn-complete-stocks" data-autofocus className="btn primary" onClick={() => close('stocks')}>Explore Stock Market</button>
        <button id="btn-complete-sip" className="btn ghost" onClick={() => close('sip', { tab: 'start' })}>Try SIP Investment</button>
        <button id="btn-complete-dash" className="btn ghost" onClick={() => close('home')}>Go to Home</button>
      </div>
      <button className="linkbtn" onClick={() => { act.practiceStart(); close('stocks') }}>Or try Practice Mode: learn by doing</button>
    </Modal>
  )
}
