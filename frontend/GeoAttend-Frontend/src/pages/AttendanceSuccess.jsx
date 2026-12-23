import { useEffect,useRef } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, CalendarDays, Check } from 'lucide-react'
import { formatSessionDate } from './MySessions.jsx'
import './AttendanceSuccess.css'

export default function AttendanceSuccess({record,basePath}) {
  const heading=useRef(null)
  useEffect(()=>{heading.current?.focus({preventScroll:true})},[])
  const {date,time}=formatSessionDate(record.markedAt)
  return <section className="attendance-success" aria-labelledby="attendance-success-title">
    <div className="success-celebration" aria-hidden="true">
      <div className="success-rays">
        {Array.from({length:8},(_,i)=><span key={i}/>)}
      </div>
      <div className="success-check"><Check strokeWidth={3.4}/></div>
    </div>
    <h1 id="attendance-success-title" ref={heading} tabIndex={-1}>Attendance Marked Successfully!</h1>
    <p className="success-subtitle">Your attendance has been recorded.</p>
    <article className="success-record" aria-label="Attendance record">
      <div className="success-record-main">
        <span className="success-book-icon"><BookOpen size={28} strokeWidth={2.3} aria-hidden="true"/></span>
        <div className="success-record-name"><h2>{record.name}</h2><p>{record.teacherName}</p></div>
        <span className="success-present">Present</span>
      </div>
      <div className="success-record-date"><CalendarDays size={24} aria-hidden="true"/><time dateTime={record.markedAt}>{date} · {time}</time></div>
    </article>
    <nav className="success-actions" aria-label="Attendance confirmation actions">
      <Link className="dash-button blue full success-home" to={`${basePath}/dashboard`} replace>Back to Dashboard</Link>
      <Link className="success-history" to={`${basePath}/attendance`} replace>View My Attendance</Link>
    </nav>
  </section>
}
