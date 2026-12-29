import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  UsersRound,
  ChartNoAxesColumnIncreasing,
  Plus,
  ArrowRight,
  Database,
  Laptop,
  QrCode,
  Monitor
} from 'lucide-react'

import { QRCodeSVG } from 'qrcode.react'
import DashboardLayout from '../components/DashboardLayout.jsx'
import CreateSessionModal from '../components/CreateSessionModal.jsx'
import ActiveSession from './ActiveSession.jsx'
import SessionCountdown, { useSessionCountdown } from '../components/SessionCountdown.jsx'
import PresentStudents from './PresentStudents.jsx'

import {
  createSession,
  listTeacherSessions,
  sessionListConfigured,
  getSessionQR,
  closeSession
} from '../services/sessions.js'

import MySessions, { formatSessionDate } from './MySessions.jsx'
import { demoTeacherSessions } from '../data/teacherDemo.js'
import './TeacherDashboard.css'

function Overview({
  name,
  basePath,
  preview,
  configured,
  total,
  recent,
  active,
  activeCount
}) {
  const { expired } = useSessionCountdown(active)
  const visibleActive = expired ? null : active
  const stats = [
    ['Total Sessions', total, CalendarDays, 'blue'],
    ['Active Sessions', activeCount, UsersRound, 'green'],
    [
      'Present in Active Session',
      active ? (active.present ?? '—') : 0,
      ChartNoAxesColumnIncreasing,
      'orange'
    ]
  ]

  return <>
    <div className="teacher-welcome">
      <div>
        <h1>Welcome back, {name}!</h1>
        <p>Manage your classes and track attendance.</p>
      </div>

      <Link
        className="dash-button orange"
        to={`${basePath}/sessions/new`}
      >
        <Plus size={23}/> Create New Session
      </Link>
    </div>

    {!preview && !configured &&
      <p className="teacher-data-note">
        Saved session history will appear when the session list API is configured.
      </p>
    }

    <div className="teacher-stats">
      {stats.map(([title, value, Icon, color]) =>
        <article key={title} className="dash-card teacher-stat">
          <span className={`stat-icon ${color}`}>
            <Icon size={30}/>
          </span>

          <div>
            <h3>{title}</h3>
            <strong>{value}</strong>
          </div>
        </article>
      )}
    </div>

    <div className="teacher-dashboard-grid">

      <section className="dash-card">
        <div className="dash-card-heading">
          <h2>Recent Sessions</h2>

          <Link
            className="dash-link"
            to={`${basePath}/sessions`}
          >
            View All <ArrowRight size={18}/>
          </Link>
        </div>

        {recent.length === 0
          ? <p className="dash-empty">
              No session history available.
            </p>
          : recent.map(item => {
              const Icon = ({
                monitor: CalendarDays,
                code: UsersRound,
                database: Database,
                settings: Laptop
              })[item.icon] || CalendarDays

              const { date, time } =
                formatSessionDate(item.startedAt)

              return <Link
                key={item.id}
                className="teacher-session-row"
                to={`${basePath}/attendance?session=${encodeURIComponent(item.id)}`}
              >
                <span className="session-row-icon">
                  <Icon size={29}/>
                </span>

                <span className="session-row-info">
                  <strong>{item.name}</strong>
                  <small>{date} • {time}</small>
                </span>

                <span className="dash-status">
                  Completed
                </span>

                <ArrowRight
                  size={18}
                  className="session-row-arrow"
                />
              </Link>
            })
        }
      </section>

      <section className="dash-card">
        <div className="dash-card-heading">
          <h2>Active Session</h2>

          {visibleActive &&
            <span className="dash-status">
              <i/>Live Now
            </span>
          }
        </div>

        {visibleActive ? <>
          <h3 className="teacher-active-title">
            {active.name}
          </h3>

          <SessionCountdown session={active}/>
          <div className="teacher-active-body">

            <div className="teacher-qr-small">
              {active.qrImage
                ? <img
                    src={active.qrImage}
                    alt="Session QR code"
                    style={{
                      width: 200,
                      maxWidth: '100%',
                      height: 'auto'
                    }}
                  />
                : active.qrValue
                  ? <QRCodeSVG
                      value={active.qrValue}
                      size={200}
                      level="M"
                      marginSize={4}
                    />
                  : <p className="dash-empty">
                      QR unavailable
                    </p>
              }

              {preview && <small>Demo QR</small>}
            </div>

            <div className="teacher-present-small">
              <UsersRound size={34}/>

              <div>
                <span>Present Students</span>
                <strong>{active.present ?? '—'}</strong>
              </div>
            </div>
          </div>

          <div className="teacher-active-actions">
            <Link
              className="dash-button"
              to={`${basePath}/attendance?session=${encodeURIComponent(active.id)}`}
            >
              <QrCode size={21}/> View Attendance
            </Link>

            <Link
              className="dash-button orange"
              to={`${basePath}/sessions/${encodeURIComponent(active.id)}/qr`}
            >
              <Monitor size={22}/> Display QR
            </Link>
          </div>

        </> : <div className="dash-empty">
          <CalendarDays size={40}/>
          <p>No active session available.</p>
        </div>}
      </section>
    </div>
  </>
}

export default function TeacherDashboard({
  session,
  onLogout,
  preview = false
}) {
  const navigate = useNavigate()
  const location = useLocation()

  const name = session?.user?.name || 'Prof. Rahman'
  const basePath = preview ? '/preview/teacher' : '/teacher'

  const [sessions, setSessions] = useState(() =>
    preview
      ? demoTeacherSessions.map(item => ({ ...item }))
      : []
  )

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [qrError, setQrError] = useState('')
  const [qrRetry, setQrRetry] = useState(0)

  const configured = preview || sessionListConfigured
  const token = session?.token

  const updatePresentCount = useCallback((id, count) =>
    setSessions(previous =>
      previous.map(item =>
        item.id === id && item.present !== count
          ? { ...item, present: count }
          : item
      )
    ), []
  )

  // Load sessions and refresh attendance every 5 seconds.
  useEffect(() => {
    if (preview || !sessionListConfigured || !token) return

    let stopped = false
    let timer
    const controller = new AbortController()

    async function loadSessions() {
      try {
        const rows = await listTeacherSessions(
          token,
          controller.signal
        )

        if (stopped) return

        setSessions(previous =>
          rows.map(item => ({
            ...item,
            qrImage: item.status === 'active'
              ? previous.find(old => old.id === item.id)?.qrImage
                || item.qrImage
              : null
          }))
        )

        setError('')

      } catch (err) {
        if (!stopped) {
          setError(err.message)
        }
      } finally {
        if (!stopped) {
          setLoading(false)
          timer = setTimeout(loadSessions, 5000)
        }
      }
    }

    setLoading(true)
    setError('')
    loadSessions()

    return () => {
      stopped = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [preview, token, reload])

  const activeSessions = sessions.filter(
    item => item.status === 'active'
  )

  const active = activeSessions[0] || null

  const recent = sessions.filter(
    item => item.status === 'completed'
  ).slice(0, 4)

  const current = location.pathname.slice(basePath.length)
  const isCreate = current === '/sessions/new'

  const fromSessions =
    isCreate && location.state?.returnTo === 'sessions'

  const qrMatch = current.match(
    /^\/sessions\/([^/]+)\/qr$/
  )

  const qrId = qrMatch
    ? activeSessions.find(item =>
        encodeURIComponent(item.id) === qrMatch[1]
      )?.id
    : active?.id

  useEffect(() => {
    if (preview || !token || !qrId) return

    const controller = new AbortController()
    setQrError('')

    getSessionQR(token, qrId, controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          setSessions(previous =>
            previous.map(item =>
              item.id === qrId && item.status === 'active'
                ? {
                    ...item,
                    qrImage: data.qr_image,
                    startedAt:
                      data.session?.started_at || item.startedAt
                  }
                : item
            )
          )
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setQrError(err.message)
        }
      })

    return () => controller.abort()
  }, [preview, token, qrId, qrRetry, reload])

  async function endSession(id) {
    if (!preview) {
      await closeSession(token, id)
    }

    setSessions(previous =>
      previous.map(item =>
        item.id === id
          ? {
              ...item,
              status: 'completed',
              qrImage: null,
              qrValue: null
            }
          : item
      )
    )

    if (!preview) {
      setReload(value => value + 1)
    }

    navigate(
      `${basePath}/attendance?session=${encodeURIComponent(id)}`
    )
  }

  const isOverview =
    current === '/dashboard' ||
    (isCreate && !fromSessions)

  async function start(name) {
    let created

    if (preview) {
      const id = crypto.randomUUID()

      created = {
        id,
        name,
        present: 0,
        qrValue: `GEOATTEND-DEMO-${id}`,
        startedAt: new Date().toISOString(),
        status: 'active',
        icon: 'book'
      }
    } else {
      created = await createSession(token, name)
    }

    setSessions(previous => [
      created,
      ...previous.filter(item => item.id !== created.id)
    ])

    if (!preview) {
      setReload(value => value + 1)
    }

    navigate(
      `${basePath}/sessions/${encodeURIComponent(created.id)}/qr`
    )
  }

  if (current === '' || current === '/') {
    return <Navigate
      to={`${basePath}/dashboard`}
      replace
    />
  }

  return <DashboardLayout
    role="teacher"
    name={name}
    basePath={basePath}
    preview={preview}
    onLogout={onLogout}
    activeNav={isCreate
      ? (fromSessions ? 'sessions' : 'dashboard')
      : undefined}
  >

    {isOverview
      ? <>
          {error &&
            <div className="session-list-error" role="alert">
              <span>{error}</span>
              <button
                className="dash-button"
                onClick={() => setReload(value => value + 1)}
              >
                Retry
              </button>
            </div>
          }

          <Overview
            name={name}
            basePath={basePath}
            preview={preview}
            configured={configured}
            total={sessions.length}
            recent={recent}
            active={active}
            activeCount={activeSessions.length}
          />
        </>

      : qrMatch
        ? <ActiveSession
            session={sessions.find(item =>
              encodeURIComponent(item.id) === qrMatch[1]
            ) || null}
            teacherName={name}
            basePath={basePath}
            preview={preview}
            onCloseSession={endSession}
            qrError={qrError}
            onRetryQR={() => setQrRetry(value => value + 1)}
          />

        : current === '/sessions' || fromSessions
          ? <MySessions
              sessions={sessions}
              basePath={basePath}
              loading={loading}
              error={error}
              onRetry={() => setReload(value => value + 1)}
              configured={configured}
            />

          : current === '/attendance'
            ? <PresentStudents
                sessions={sessions}
                selectedId={
                  new URLSearchParams(location.search).get('session')
                }
                teacherName={name}
                basePath={basePath}
                preview={preview}
                token={token}
                sessionLoading={loading}
                onCountChange={updatePresentCount}
              />

            : <Navigate
                to={`${basePath}/dashboard`}
                replace
              />
    }

    {isCreate &&
      <CreateSessionModal
        teacherName={name}
        onClose={() =>
          navigate(
            `${basePath}/${fromSessions ? 'sessions' : 'dashboard'}`
          )
        }
        onStart={start}
      />
    }
  </DashboardLayout>
}
