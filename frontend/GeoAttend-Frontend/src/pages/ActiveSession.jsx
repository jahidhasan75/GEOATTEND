import { useRef, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clock,
  Maximize,
  Minimize,
  UserRound,
  UsersRound,
  X
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import './ActiveSession.css'
import SessionCountdown, { useSessionCountdown } from '../components/SessionCountdown.jsx'

export default function ActiveSession({
  session,
  teacherName,
  basePath,
  preview,
  onCloseSession,
  qrError,
  onRetryQR
}) {
  const card = useRef(null)
  const fallback = useRef(null)

  const [fullScreen, setFullScreen] = useState(false)
  const [fallbackOpen, setFallbackOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [closeError, setCloseError] = useState('')
  const { expired } = useSessionCountdown(session)

  useEffect(() => {
    if (!expired) return
    setFallbackOpen(false)
    if (card.current && document.fullscreenElement === card.current) {
      document.exitFullscreen().catch(() => {})
    }
  }, [expired])

  useEffect(() => {
    const update = () =>
      setFullScreen(document.fullscreenElement === card.current)

    document.addEventListener('fullscreenchange', update)

    return () =>
      document.removeEventListener('fullscreenchange', update)
  }, [])

  useEffect(() => {
    if (!fallbackOpen) return

    const dialog = fallback.current
    if (!dialog) return

    dialog.showModal()

    return () => {
      if (dialog.open) dialog.close()
    }
  }, [fallbackOpen])

  async function end() {
    if (closing || !session || expired) return

    if (!window.confirm('Close this attendance session?')) return

    setClosing(true)
    setCloseError('')

    try {
      await onCloseSession(session.id)
    } catch (err) {
      setCloseError(err.message)
    } finally {
      setClosing(false)
    }
  }

  async function toggleFullScreen() {
    if (document.fullscreenElement === card.current) {
      await document.exitFullscreen()
      return
    }

    try {
      if (!card.current.requestFullscreen) {
        throw new Error('Unavailable')
      }

      await card.current.requestFullscreen()
    } catch {
      setFallbackOpen(true)
    }
  }

  if (!session) {
    return <>
      <Link className="dash-button" to={`${basePath}/sessions`}>
        <ArrowLeft size={18}/> Back to Sessions
      </Link>

      <h1 className="dash-page-heading">Active Session</h1>

      <section className="dash-card dash-empty">
        <p>No active session available.</p>

        <Link
          className="dash-button blue"
          to={`${basePath}/sessions/new`}
        >
          Create New Session
        </Link>
      </section>
    </>
  }

  if (expired) {
    return <>
      <h1 className="dash-page-heading">Session Ended</h1>
      <section className="dash-card dash-empty">
        <h2>{session.name}</h2>
        <p>This attendance session is closed. No more attendance can be marked.</p>
        <Link className="dash-button blue" to={`${basePath}/attendance?session=${encodeURIComponent(session.id)}`}>View Present List</Link>
        <Link className="dash-button" to={`${basePath}/sessions`}>Back to Sessions</Link>
      </section>
    </>
  }

  const started = new Date(session.startedAt || NaN)
  const validDate = !Number.isNaN(started.getTime())

  const date = validDate
    ? started.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    : 'Unavailable'

  const time = validDate
    ? started.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit'
      })
    : 'Unavailable'

  return <>
    <Link
      className="dash-button qr-back"
      to={`${basePath}/sessions`}
    >
      <ArrowLeft size={20}/> Back to Sessions
    </Link>

    <h1 className="dash-page-heading">Active Session</h1>

    <div className="active-session-grid">

      <section ref={card} className="dash-card active-qr-card">

        <header className="active-qr-heading">
          <span className="active-qr-book">
            <BookOpen size={29}/>
          </span>

          <h2>{session.name}</h2>

          <span className="dash-status">
            <i/>Live Now
          </span>
        </header>

        <div className="active-qr-content">

          <h3>Display this QR code for your students.</h3>
          <SessionCountdown session={session}/>

          <div className="active-qr-tools">
            <button
              className="dash-button"
              onClick={toggleFullScreen}
              disabled={!session.qrValue && !session.qrImage}
            >
              {fullScreen
                ? <Minimize size={20}/>
                : <Maximize size={20}/>
              }

              {fullScreen ? 'Exit Full Screen' : 'Full Screen'}
            </button>
          </div>

          <div className="active-qr-image">

            {session.qrImage
              ? <img
                  src={session.qrImage}
                  alt="Session QR code"
                  style={{
                    width: 380,
                    maxWidth: '100%',
                    height: 'auto'
                  }}
                />

              : session.qrValue
                ? <QRCodeSVG
                    value={session.qrValue}
                    size={380}
                    level="M"
                    marginSize={4}
                    title={preview ? 'Demo QR code' : 'Session QR code'}
                  />

                : <p className="dash-empty">
                    {qrError || 'Loading QR code…'}
                  </p>
            }

          </div>

          {qrError &&
            <button
              className="dash-button"
              onClick={onRetryQR}
            >
              Retry QR
            </button>
          }

          <p>Scan this QR code to mark your attendance.</p>

          {preview &&
            <small>Demo QR · Design preview only</small>
          }

        </div>
      </section>

      <aside className="active-qr-aside">

        <section className="dash-card session-detail-card">

          <h2>Session Details</h2>

          {[
            [UserRound, 'Teacher', teacherName],
            [CalendarDays, 'Date', date],
            [Clock, 'Started At', time]
          ].map(([Icon, label, value]) =>
            <div className="session-detail-row" key={label}>
              <Icon size={27}/>
              <div>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            </div>
          )}

          <div className="active-status-bar">
            <i/> Active
          </div>

          <button
            className="dash-button orange full"
            onClick={end}
            disabled={closing}
          >
            {closing ? 'Closing…' : 'Close Session'}
          </button>

          {closeError &&
            <p role="alert">{closeError}</p>
          }

        </section>

        <section className="dash-card attendance-summary-card">

          <h2>Attendance Summary</h2>

          <div className="active-present">
            <span><UsersRound size={37}/></span>

            <div>
              <strong>{session.present ?? '—'}</strong>
              <p>Students Present</p>
            </div>
          </div>

          <Link
            className="dash-button blue full"
            to={`${basePath}/attendance?session=${encodeURIComponent(session.id)}`}
          >
            View Present List <ArrowRight size={22}/>
          </Link>

        </section>
      </aside>

    </div>

    {fallbackOpen &&
      <dialog
        ref={fallback}
        className="qr-fullscreen-dialog"
        aria-label="Session QR code"
        onCancel={event => {
          event.preventDefault()
          setFallbackOpen(false)
        }}
      >

        <button
          className="dash-button qr-dialog-close"
          aria-label="Close enlarged QR"
          onClick={() => setFallbackOpen(false)}
        >
          <X size={23}/>
        </button>

        <h2>{session.name}</h2>
        <SessionCountdown session={session}/>

        {session.qrImage
          ? <img
              src={session.qrImage}
              alt="Session QR code"
              style={{
                width: 600,
                maxWidth: '100%',
                height: 'auto'
              }}
            />
          : <QRCodeSVG
              value={session.qrValue}
              size={600}
              marginSize={4}
              level="M"
            />
        }

        <p>
          {preview
            ? 'Demo QR · Design preview only'
            : 'Scan this QR code to mark your attendance.'
          }
        </p>

      </dialog>
    }

  </>
}
