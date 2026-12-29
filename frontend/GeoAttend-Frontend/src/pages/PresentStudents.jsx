import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
  UsersRound
} from 'lucide-react'

import { formatSessionDate } from './MySessions.jsx'
import { demoPresentStudents } from '../data/teacherDemo.js'

import {
  listPresentStudents,
  presentListConfigured
} from '../services/attendance.js'

import './PresentStudents.css'

const PAGE_SIZE = 6

function initials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('')
}

export default function PresentStudents({
  sessions,
  selectedId,
  teacherName,
  basePath,
  preview,
  token,
  onCountChange,
  sessionLoading
}) {
  const navigate = useNavigate()

  const chosen = selectedId
    ? sessions.find(item => String(item.id) === selectedId)
    : sessions.find(item => item.status === 'active')
      || sessions[0]

  const sessionId = chosen?.id

  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)

  const [result, setResult] = useState({
    id: null,
    rows: []
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [readyId, setReadyId] = useState(null)

  useEffect(() => {
    setQuery('')
    setPage(1)
  }, [sessionId])

  // Automatically refresh the present students list.
  useEffect(() => {
    if (
      preview ||
      !sessionId ||
      !presentListConfigured ||
      !token
    ) return

    const controller = new AbortController()
    let timer
    let stopped = false

    async function load() {
      try {
        const rows = await listPresentStudents(
          token,
          sessionId,
          controller.signal
        )

        if (stopped) return

        setResult({
          id: sessionId,
          rows
        })

        setReadyId(sessionId)
        setError('')

        onCountChange?.(sessionId, rows.length)

      } catch (err) {
        if (!stopped) {
          setError(
            err.message || 'Unable to load attendance.'
          )
        }
      } finally {
        if (!stopped) {
          setLoading(false)

          if (chosen?.status === 'active') {
            timer = setTimeout(load, 5000)
          }
        }
      }
    }

    setLoading(true)
    setError('')
    load()

    return () => {
      stopped = true
      controller.abort()
      clearTimeout(timer)
    }
  }, [
    preview,
    sessionId,
    token,
    reload,
    chosen?.status,
    onCountChange
  ])

  if (!chosen) {
    return <>
      <h1 className="dash-page-heading">
        Session Attendance
      </h1>

      <section className="dash-card dash-empty">
        <p>
          {sessionLoading
            ? 'Loading session…'
            : 'No session selected or available.'}
        </p>

        <Link
          className="dash-button blue"
          to={`${basePath}/sessions`}
        >
          Back to Sessions
        </Link>
      </section>
    </>
  }

  const data = preview
    ? demoPresentStudents(chosen)
    : result.id === sessionId
      ? result.rows
      : []

  const present = preview
    ? data.length
    : readyId === sessionId
      ? data.length
      : (chosen.present ?? '—')

  const search = query.trim().toLowerCase()

  const filtered = data.filter(item =>
    item.name.toLowerCase().includes(search) ||
    item.id.toLowerCase().includes(search)
  )

  const pages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  )

  const currentPage = Math.min(page, pages)

  const rows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  )

  const { date, time } =
    formatSessionDate(chosen.startedAt)

  const back = chosen.status === 'active'
    ? `${basePath}/sessions/${encodeURIComponent(chosen.id)}/qr`
    : `${basePath}/sessions`

  return <>
    <div className="teacher-welcome attendance-welcome">
      <div>
        <h1>Session Attendance</h1>
        <p>View students who marked their attendance.</p>
      </div>

      {!selectedId && sessions.length > 1 &&
        <label className="attendance-session-select">

          <span className="sr-only">
            Select session
          </span>

          <select
            value={chosen.id}
            onChange={event =>
              navigate(
                `${basePath}/attendance?session=${encodeURIComponent(event.target.value)}`
              )
            }
          >
            {sessions.map(item =>
              <option value={item.id} key={item.id}>
                {item.name}
              </option>
            )}
          </select>
        </label>
      }
    </div>

    <section className="dash-card attendance-overview">

      <div className="attendance-session-name">
        <span className="attendance-book">
          <BookOpen size={30}/>
        </span>

        <div>
          <strong>{chosen.name}</strong>
          <span>{teacherName}</span>
        </div>
      </div>

      <div className="attendance-session-date">
        <CalendarDays size={25}/>
        <span>{date} · {time}</span>
      </div>

      <div className="attendance-session-status">
        <span className="dash-status">
          {chosen.status === 'active'
            ? 'Active'
            : 'Completed'}
        </span>
      </div>

      <div className="attendance-count">
        <UsersRound size={32}/>
        <strong>{present}</strong>
        <span>Students Present</span>
      </div>
    </section>

    <section className="dash-card attendance-list-card">

      <div className="attendance-list-header">
        <h2>Present Students</h2>

        <label className="attendance-search">
          <Search size={23}/>

          <span className="sr-only">
            Search by student name or ID
          </span>

          <input
            type="search"
            placeholder="Search by student name or ID..."
            value={query}
            onChange={event => {
              setQuery(event.target.value)
              setPage(1)
            }}
          />
        </label>
      </div>

      {!preview && !presentListConfigured &&
        <p className="session-list-notice">
          Attendance records will appear when the present-list API is configured.
        </p>
      }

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

      <div className="attendance-table-scroll">
        <table className="attendance-table">

          <thead>
            <tr>
              <th scope="col">No.</th>
              <th scope="col">Student Name</th>
              <th scope="col">Student ID</th>
              <th scope="col">Marked At</th>
              <th scope="col">Status</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((item, index) => {
              const rowIndex =
                (currentPage - 1) * PAGE_SIZE + index

              return <tr key={item.id}>

                <td>{rowIndex + 1}</td>

                <td>
                  <div className="attendance-student">
                    <span
                      className={`attendance-initial color-${rowIndex % 4}`}
                    >
                      {initials(item.name)}
                    </span>

                    <strong>{item.name}</strong>
                  </div>
                </td>

                <td>{item.id}</td>

                <td>
                  <span className="attendance-time">
                    <Clock size={19}/>
                    {formatSessionDate(item.markedAt).time}
                  </span>
                </td>

                <td>
                  <span className="dash-status attendance-present">
                    <CheckCircle2 size={18}/>
                    Present
                  </span>
                </td>

              </tr>
            })}

            {rows.length === 0 &&
              <tr>
                <td colSpan={5}>
                  <p className="dash-empty">
                    {loading
                      ? 'Loading attendance…'
                      : query
                        ? 'No students match your search.'
                        : 'No attendance records available.'}
                  </p>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <div className="attendance-list-footer">

        <Link
          className="dash-button blue"
          to={back}
        >
          <ArrowLeft size={21}/>

          {chosen.status === 'active'
            ? 'Back to Session'
            : 'Back to Sessions'}
        </Link>

        <nav
          className="session-pagination attendance-pagination"
          aria-label="Attendance pages"
        >
          <button
            type="button"
            aria-label="Previous page"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft size={22}/>
          </button>

          <button
            type="button"
            className="selected"
            aria-current="page"
            aria-label={`Page ${currentPage} of ${pages}`}
          >
            {currentPage}
          </button>

          <button
            type="button"
            aria-label="Next page"
            disabled={currentPage === pages}
            onClick={() => setPage(currentPage + 1)}
          >
            <ChevronRight size={22}/>
          </button>
        </nav>
      </div>
    </section>
  </>
}