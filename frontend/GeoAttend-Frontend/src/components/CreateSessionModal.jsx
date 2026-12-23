import { useEffect, useRef, useState } from 'react'
import { CalendarPlus, CalendarDays, Clock, Info, Play, X } from 'lucide-react'
import './CreateSessionModal.css'

export default function CreateSessionModal({ teacherName, onClose, onStart }) {
  const [sessionName,setSessionName] = useState('')
  const [loading,setLoading] = useState(false)
  const [error,setError] = useState('')
  const ref = useRef(null)
  const submitting = useRef(false)
  // A live session starts now; scheduling is not supported by the creation API.
  const date = new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    return () => { if (dialog.open) dialog.close() }
  },[])

  async function submit(event) {
    event.preventDefault()
    if (submitting.current) return
    const name=sessionName.trim()
    if (!name) { setError('Please enter a session name.'); return }
    submitting.current=true
    setError('')
    setLoading(true)
    try { await onStart(name) }
    catch (err) { setError(err.message || 'Unable to start the session.') }
    finally { submitting.current=false;setLoading(false) }
  }

  return <dialog className="create-session-modal" ref={ref} aria-labelledby="create-session-title" onCancel={event=>{event.preventDefault();if(!submitting.current)onClose()}}>
    <button className="create-session-close" type="button" aria-label="Close modal" onClick={onClose} disabled={loading}><X size={26}/></button>
    <header className="create-session-header">
      <span className="create-session-header-icon"><CalendarPlus size={42} strokeWidth={2} aria-hidden="true"/></span>
      <div><h2 id="create-session-title">Create New Session</h2><p>Start a new class attendance session.</p></div>
    </header>
    <form className="create-session-form" onSubmit={submit} aria-busy={loading}>
      <label className="create-session-field">Session Name
        <span className="create-session-input"><input name="sessionName" type="text" value={sessionName} onChange={event=>{setSessionName(event.target.value);setError('')}} placeholder="Web Technologies" maxLength={150} required autoFocus disabled={loading}/></span>
      </label>
      <label className="create-session-field">Teacher
        <span className="create-session-input readonly"><input value={teacherName} readOnly/></span>
      </label>
      <div className="create-session-timing">
        <label className="create-session-field">Date
          <span className="create-session-input create-session-date"><CalendarDays size={25} aria-hidden="true"/><input value={date} readOnly/></span>
        </label>
        <div className="create-session-field"><span id="create-session-start-time">Start Time</span>
          <span className="create-session-input automatic" role="group" aria-labelledby="create-session-start-time"><Clock size={24} aria-hidden="true"/><span>Automatically recorded when started.</span></span>
        </div>
      </div>
      <div className="create-session-info"><Info size={29} aria-hidden="true"/><p>A unique QR code will be generated when you start this session.</p></div>
      {error&&<p className="create-session-error" role="alert">{error}</p>}
      <div className="create-session-actions">
        <button className="dash-button create-session-cancel" type="button" onClick={onClose} disabled={loading}>Cancel</button>
        <button className="dash-button orange create-session-start" type="submit" disabled={loading}><Play size={24} aria-hidden="true"/>{loading?'Starting…':'Start Session'}</button>
      </div>
    </form>
  </dialog>
}
