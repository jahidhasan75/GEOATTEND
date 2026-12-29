import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, CalendarDays, CalendarClock, Info } from 'lucide-react'
import { formatSessionDate } from './MySessions.jsx'
import './StudentActiveSessions.css'
import SessionCountdown from '../components/SessionCountdown.jsx'

const colors=['blue','green','orange']
export default function StudentActiveSessions({sessions,basePath,loading,errors,retry,configured}) {
  return <section className="student-active-page">
    <header className="student-welcome active-sessions-welcome">
      <h1>Active Sessions</h1>
      <p>Choose an active class session to mark your attendance.</p>
    </header>
    <div className="student-session-banner"><span className="student-banner-icon"><Info size={30}/></span><p>Open your class session and scan the QR code displayed by your teacher.</p></div>
    {!configured&&<p className="teacher-data-note">Active sessions will appear when the student sessions API is configured.</p>}
    {errors.length>0&&<div className="session-list-error" role="alert"><span>{errors.join(' ')}</span><button className="dash-button" onClick={retry}>Retry</button></div>}
    <div className="student-active-grid">
      {sessions.map((item,index)=>{
        const {date,time}=formatSessionDate(item.startedAt)
        return <article key={item.id} className="dash-card student-session-card">
          <div className="student-session-card-header">
            <span className={`student-book-icon ${colors[index%colors.length]}`}><BookOpen size={35}/></span>
            <div><h2>{item.name}</h2><p>{item.teacherName}</p></div>
          </div>
          <div className="student-session-card-meta">
            <div className="session-start-line"><CalendarClock size={24}/><strong>{time}</strong><span className="dash-status">Active</span></div>
            <div className="session-date-line"><CalendarDays size={22}/><span>{date}</span></div>
          </div>
          <SessionCountdown session={item}/>
          <Link className="dash-button blue full student-open-session" to={`${basePath}/sessions/${encodeURIComponent(item.id)}`}>Open Session <ArrowRight size={23}/></Link>
        </article>
      })}
    </div>
    {!sessions.length&&<section className="dash-card dash-empty"><CalendarDays size={38}/><p>{loading?'Loading active sessions…':'No active sessions available.'}</p>{configured&&!loading&&<button className="dash-button" onClick={retry}>Refresh</button>}</section>}
  </section>
}
