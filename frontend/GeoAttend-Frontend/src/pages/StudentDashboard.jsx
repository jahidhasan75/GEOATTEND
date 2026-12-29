import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, CalendarCheck, CalendarDays, Zap } from 'lucide-react'

import DashboardLayout from '../components/DashboardLayout.jsx'
import StudentActiveSessions from './StudentActiveSessions.jsx'
import StudentScanner from './StudentScanner.jsx'
import SessionCountdown from '../components/SessionCountdown.jsx'
import AttendanceSuccess from './AttendanceSuccess.jsx'
import AttendanceDuplicate from './AttendanceDuplicate.jsx'
import StudentAttendance from './StudentAttendance.jsx'
import StudentFocusLayout from '../components/StudentFocusLayout.jsx'
import StudentSessionDetails from './StudentSessionDetails.jsx'

import { isToday } from '../utils/attendanceHistory.js'
import studentIllustration from '../assets/student-illustration.png'

import {
  demoStudentHistory,
  demoStudentSessions,
  demoScanResult
} from '../data/studentDemo.js'

import {
  listActiveSessions,
  listMyAttendance,
  markStudentAttendance,
  studentActiveConfigured,
  studentHistoryConfigured
} from '../services/student.js'

import { formatSessionDate } from './MySessions.jsx'
import './StudentDashboard.css'

function StudentOverview({
  name,
  basePath,
  sessions,
  history,
  preview,
  loading,
  errors,
  retry
}) {
  const stats = [
    ['Active Sessions', sessions.length, Zap, 'blue'],
    ['Attendance Records', history.length, CalendarDays, 'green'],
    [
      "Today's Check-ins",
      history.filter(item => isToday(item.markedAt)).length,
      CalendarCheck,
      'orange'
    ]
  ]

  const latest = sessions[0]
  const historyRows = history.slice(0, 3)

  return <div className="student-overview">

    <header className="student-welcome">
      <h1>Hello, {name.split(/\s+/)[0]}!</h1>
      <p>Stay connected and mark your attendance.</p>
    </header>

    {!preview &&
      (!studentActiveConfigured || !studentHistoryConfigured) &&
      <p className="teacher-data-note">
        Student session and attendance APIs will provide your records when configured.
      </p>
    }

    {errors.length > 0 &&
      <div className="session-list-error" role="alert">
        <span>{errors.join(' ')}</span>
        <button className="dash-button" onClick={retry}>
          Retry
        </button>
      </div>
    }

    <div className="student-stats">
      {stats.map(([title, value, Icon, color]) =>
        <article
          className="dash-card student-stat"
          key={title}
        >
          <span className={`stat-icon ${color}`}>
            <Icon size={32}/>
          </span>

          <div>
            <h3>{title}</h3>
            <strong>{value}</strong>
          </div>
        </article>
      )}
    </div>

    <div className="student-overview-grid">
      <div className="student-overview-cards">

        <section className="dash-card student-panel">

          <div className="dash-card-heading">
            <h2>Available Active Sessions</h2>

            <Link
              className="dash-link"
              to={`${basePath}/sessions`}
            >
              View All <ArrowRight size={20}/>
            </Link>
          </div>

          {latest
            ? <div className="student-active-preview">

                <div className="student-active-row">
                  <span className="student-session-dot"/>

                  <div>
                    <h3>{latest.name}</h3>
                    <p>{latest.teacherName}</p>

                    <div className="student-date">
                      <CalendarDays size={17}/>
                      {formatSessionDate(latest.startedAt).date}
                      {' · '}
                      {formatSessionDate(latest.startedAt).time}
                    </div>
                  </div>

                  <span className="dash-status">
                    Active
                  </span>
                </div>

                <SessionCountdown session={latest}/>
                <Link
                  className="dash-button blue full"
                  to={`${basePath}/sessions/${encodeURIComponent(latest.id)}`}
                >
                  Open Session <ArrowRight size={21}/>
                </Link>
              </div>

            : <p className="dash-empty">
                {loading
                  ? 'Loading sessions…'
                  : 'No active sessions available.'}
              </p>
          }
        </section>

        <section className="dash-card student-panel">
          <div className="dash-card-heading">
            <h2>Recent Attendance</h2>

            <Link
              className="dash-link"
              to={`${basePath}/attendance`}
            >
              View All <ArrowRight size={20}/>
            </Link>
          </div>

          {historyRows.length > 0
            ? <div className="student-history-preview">
                {historyRows.map(item => {
                  const { date, time } =
                    formatSessionDate(item.markedAt)

                  return <div
                    key={item.id}
                    className="student-history-row"
                  >
                    <CalendarCheck size={27}/>

                    <div>
                      <strong>{item.name}</strong>
                      <span>{date} · {time}</span>
                    </div>

                    <span className="dash-status">
                      Present
                    </span>
                  </div>
                })}
              </div>

            : <p className="dash-empty">
                {loading
                  ? 'Loading attendance…'
                  : 'No attendance records available.'}
              </p>
          }
        </section>
      </div>

      <div
        className="student-overview-art"
        aria-hidden="true"
      >
        <img src={studentIllustration} alt=""/>
      </div>
    </div>
  </div>
}

export default function StudentDashboard({
  session,
  onLogout,
  preview = false
}) {
  const location = useLocation()
  const navigate = useNavigate()

  const name = session?.user?.name || 'Arif Islam'
  const basePath = preview ? '/preview/student' : '/student'
  const current = location.pathname.slice(basePath.length)

  const currentPath = useRef(current)
  currentPath.current = current

  const [scanResult, setScanResult] = useState(null)

  const [sessions, setSessions] = useState(() =>
    preview
      ? demoStudentSessions.map(item => ({ ...item }))
      : []
  )

  const [history, setHistory] = useState(() =>
    preview
      ? demoStudentHistory.map(item => ({ ...item }))
      : []
  )

  const [historyReady, setHistoryReady] = useState(preview)
  const [historyError, setHistoryError] = useState('')
  const [historyLoading, setHistoryLoading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState([])
  const [reload, setReload] = useState(0)

  const token = session?.token

  // Load active sessions and refresh every 5 seconds.
  useEffect(() => {
    if (preview || !token || !studentActiveConfigured) return

    const controller = new AbortController()
    let stopped = false
    let timer

    async function loadSessions() {
      try {
        const rows = await listActiveSessions(
          token,
          controller.signal
        )

        if (!stopped) {
          setSessions(rows)
          setErrors([])
        }
      } catch (err) {
        if (!stopped) {
          setErrors([err.message])
        }
      } finally {
        if (!stopped) {
          setLoading(false)

          // Refresh even on the scanner so manual closure is noticed.
          timer = setTimeout(loadSessions, 5000)
        }
      }
    }

    setLoading(true)
    loadSessions()

    return () => {
      stopped = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [preview, token, reload, current])

  // Load saved attendance history.
  useEffect(() => {
    if (preview || !token || !studentHistoryConfigured) return

    const controller = new AbortController()

    setHistoryLoading(true)
    setHistoryError('')

    listMyAttendance(token, controller.signal)
      .then(rows => {
        if (!controller.signal.aborted) {
          setHistory(rows)
          setHistoryReady(true)
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setHistoryError(error.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHistoryLoading(false)
        }
      })

    return () => controller.abort()
  }, [preview, token, reload, current])

  if (!current || current === '/') {
    return <Navigate
      to={`${basePath}/dashboard`}
      replace
    />
  }

  const detailsMatch = current.match(
    /^\/sessions\/([^/]+)$/
  )

  const scanMatch = current.match(
    /^\/sessions\/([^/]+)\/scan$/
  )

  const resultMatch = current.match(
    /^\/sessions\/([^/]+)\/(success|already-marked)$/
  )

  const selectedMatch = detailsMatch || scanMatch

  const selected = selectedMatch
    ? sessions.find(item =>
        encodeURIComponent(item.id) === selectedMatch[1]
      )
    : null

  async function handleScan(value) {
    const target = selected
    const scanPath = current

    if (!target) {
      throw new Error('This session is unavailable.')
    }

    if (!value || typeof value !== 'string') {
      throw new Error('No QR code was detected.')
    }

    let result

    if (preview) {
      result = demoScanResult(target, value, history)
    } else {
      result = await markStudentAttendance(
        token,
        target,
        value
      )

      if (
        result.kind === 'duplicate' &&
        !result.record.markedAt
      ) {
        const existing = history.find(
          item => item.sessionId === target.id
        )

        if (existing) {
          result = {
            ...result,
            record: existing
          }
        }
      }
    }

    if (result.record.markedAt) {
      setHistory(previous => [
        result.record,
        ...previous.filter(
          item => item.sessionId !== target.id
        )
      ])
    }

    if (currentPath.current !== scanPath) return

    setScanResult(result)

    navigate(
      `${basePath}/sessions/${encodeURIComponent(target.id)}/${
        result.kind === 'success'
          ? 'success'
          : 'already-marked'
      }`,
      { replace: true }
    )
  }

  if (scanMatch) {
    return <StudentFocusLayout
      name={name}
      basePath={basePath}
      preview={preview}
    >
      <StudentScanner
        key={scanMatch[1]}
        session={selected}
        loading={loading}
        basePath={basePath}
        preview={preview}
        onDecode={handleScan}
      />
    </StudentFocusLayout>
  }

  if (resultMatch) {
    const expectedKind =
      resultMatch[2] === 'success'
        ? 'success'
        : 'duplicate'

    if (
      !scanResult ||
      encodeURIComponent(scanResult.record.sessionId) !== resultMatch[1] ||
      scanResult.kind !== expectedKind
    ) {
      return <Navigate
        to={`${basePath}/sessions/${resultMatch[1]}`}
        replace
      />
    }

    const { record, kind } = scanResult

    if (kind === 'success') {
      return <StudentFocusLayout
        name={name}
        basePath={basePath}
        preview={preview}
        variant="success"
      >
        <AttendanceSuccess
          record={record}
          basePath={basePath}
        />
      </StudentFocusLayout>
    }

    return <StudentFocusLayout
      name={name}
      basePath={basePath}
      preview={preview}
      variant="duplicate"
    >
      <AttendanceDuplicate
        record={record}
        basePath={basePath}
      />
    </StudentFocusLayout>
  }

  return <DashboardLayout
    role="student"
    name={name}
    basePath={basePath}
    onLogout={onLogout}
    preview={preview}
  >
    {current === '/dashboard'
      ? <StudentOverview
          name={name}
          basePath={basePath}
          sessions={sessions}
          history={history}
          preview={preview}
          loading={loading || historyLoading}
          errors={[
            ...errors,
            ...(historyError ? [historyError] : [])
          ]}
          retry={() => setReload(value => value + 1)}
        />

      : current === '/sessions'
        ? <StudentActiveSessions
            sessions={sessions}
            basePath={basePath}
            loading={loading}
            errors={errors}
            retry={() => setReload(value => value + 1)}
            configured={preview || studentActiveConfigured}
          />

        : detailsMatch
          ? <StudentSessionDetails
              session={selected}
              history={history}
              historyReady={historyReady}
              loading={loading}
              basePath={basePath}
            />

          : current === '/attendance'
            ? <StudentAttendance
                history={history}
                configured={preview || studentHistoryConfigured}
                ready={historyReady}
                loading={historyLoading}
                error={historyError}
                onRetry={() => setReload(value => value + 1)}
              />

            : <Navigate
                to={`${basePath}/dashboard`}
                replace
              />
    }
  </DashboardLayout>
}
