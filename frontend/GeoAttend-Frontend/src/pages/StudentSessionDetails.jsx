import { Link } from 'react-router-dom'
import { ArrowLeft, CalendarDays, CheckCircle2, Clock, Info, Laptop, Percent, ScanLine, UserRound } from 'lucide-react'
import classroomArt from '../assets/scan-illustration.png'
import { formatSessionDate } from './MySessions.jsx'
import './StudentSessionDetails.css'
import SessionCountdown, { useSessionCountdown } from '../components/SessionCountdown.jsx'

export default function StudentSessionDetails({session,history,historyReady,loading,basePath}) {
  const { expired } = useSessionCountdown(session)
  const backPath=`${basePath}/sessions`
  if(!session || expired) return <>
    <Link className="dash-link student-details-back" to={backPath}><ArrowLeft size={21}/> Back to Active Sessions</Link>
    <h1 className="dash-page-heading">Session Details</h1>
    <section className="dash-card dash-empty"><p>{loading && !expired?'Loading session…':'This active session is closed or expired.'}</p><Link className="dash-button blue" to={backPath}>Go Back</Link></section>
  </>
  const {date,time}=formatSessionDate(session.startedAt)
  const marked=history.some(record=>String(record.sessionId)===String(session.id))
  const status=marked?'Present':historyReady?'Not Marked':'Unknown'
  const statusClass=marked?'marked':historyReady?'pending':'unknown'
  return <section className="student-details-page">
    <Link className="dash-link student-details-back" to={backPath}><ArrowLeft size={23}/> Back to Active Sessions</Link>
    <h1 className="dash-page-heading">Session Details</h1>
    <div className="student-details-grid">
      <article className="dash-card student-details-main">
        <header className="student-details-title">
          <span className="details-session-icon"><Laptop size={43}/></span>
          <div><h2>{session.name}</h2><span className="dash-status">Active</span></div>
        </header>
        <div className="details-metadata">
          <div><UserRound size={25}/><span>{session.teacherName}</span></div>
          <div><CalendarDays size={25}/><span>{date}</span></div>
          <div><Clock size={25}/><span>Started At {time}</span></div>
        </div>
        <SessionCountdown session={session}/>
        <div className={`details-attendance-status ${statusClass}`}>
          <span className="details-status-icon">{marked?<CheckCircle2 size={30}/>:historyReady?<Percent size={30}/>:<Info size={30}/>}</span>
          <div><span>Attendance Status</span><strong>{status}</strong></div>
        </div>
        <div className="student-details-actions">
          <Link className="dash-button blue full" to={`${basePath}/sessions/${encodeURIComponent(session.id)}/scan`}><ScanLine size={28}/> Scan QR Code</Link>
          <Link className="dash-button full" to={backPath}>Go Back</Link>
        </div>
      </article>
      <aside className="dash-card student-scan-guide">
        <img className="scan-guide-illustration" src={classroomArt} alt="University student pointing a phone at a classroom projector screen"/>
        <div className="scan-guide-instructions">
          <h2><span><Info size={23}/></span>How to mark your attendance:</h2>
          <ol>
            <li><span>1</span><p>Allow camera access.</p></li>
            <li><span>2</span><p>Point your camera at the teacher’s QR code.</p></li>
            <li><span>3</span><p>Wait for attendance confirmation.</p></li>
          </ol>
        </div>
      </aside>
    </div>
  </section>
}
