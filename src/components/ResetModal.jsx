import { useApp } from '../store/AppContext.jsx'
import Modal from './Modal.jsx'

/** "Reset demo account" confirmation, shared by Profile & Settings and the Help Centre. */
export default function ResetModal({ open, onClose }) {
  const { act, toast, go } = useApp()
  const doReset = () => {
    act.reset()
    onClose()
    toast({ type: 'success', title: 'Demo account reset', message: 'Your virtual wallet is back to ₹10,00,000 with no holdings, SIPs or transactions.' })
    go('home')
  }
  return (
    <Modal open={open} onClose={onClose} title="Reset demo account?"
      footer={<><button className="btn ghost" onClick={onClose}>Cancel</button><button id="btn-confirm-reset" className="btn danger" data-autofocus onClick={doReset}>Yes, reset everything</button></>}>
      <p>This will delete all your virtual holdings, SIPs, transactions and watchlist, and restore your wallet to <b>₹10,00,000</b>. The market date will go back to the start. Your account and badges stay.</p>
    </Modal>
  )
}
