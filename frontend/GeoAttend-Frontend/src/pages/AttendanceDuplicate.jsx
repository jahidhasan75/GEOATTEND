import { useEffect,useRef } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays,Clock,Info,Laptop } from 'lucide-react'
import { formatSessionDate } from './MySessions.jsx'
import './AttendanceDuplicate.css'

export default function AttendanceDuplicate({record,basePath}){
  const heading=useRef(null)
  useEffect(()=>{heading.current?.focus({preventScroll:true})},[])
  const hasOriginal=Boolean(record.markedAt&&Number.isFinite(Date.parse(record.markedAt)))
  const {date,time}=formatSessionDate(hasOriginal?record.markedAt:record.startedAt)
  return <section className="attendance-success attendance-duplicate" aria-labelledby="duplicate-title">
    <div className="success-celebration duplicate-celebration" aria-hidden="true">
      <div className="success-rays">{Array.from({length:8},(_,i)=><span key={i}/>)}</div>
      <div className="duplicate-halo"><span className="duplicate-icon">i</span></div>
    </div>
    <h1 ref={heading} id="duplicate-title" tabIndex={-1}>Attendance Already Marked</h1>
    <p className="success-subtitle">You have already marked your attendance for this session.</p>
    <article className="success-record duplicate-record" aria-label="Existing attendance record">
      <div className="success-record-main">
        <span className="success-book-icon"><Laptop size={31} aria-hidden="true"/></span>
        <div className="success-record-name"><h2>{record.name}</h2><p>{record.teacherName}</p></div>
        <span className="success-present">Present</span>
      </div>
      <div className="success-record-date"><CalendarDays size={23} aria-hidden="true"/><span>{hasOriginal?date:date==='—'?'Date unavailable':`Session date: ${date}`}</span></div>
      <div className="success-record-date"><Clock size={23} aria-hidden="true"/>{hasOriginal?<span>Originally Marked At <time dateTime={record.markedAt}>{time}</time></span>:<span>Original check-in time unavailable</span>}</div>
    </article>
    <aside className="duplicate-notice"><Info size={28} aria-hidden="true"/><p>Only one attendance record is allowed per session.</p></aside>
    <nav className="success-actions duplicate-actions" aria-label="Attendance result actions">
      <Link className="dash-button full duplicate-back" to={`${basePath}/dashboard`} replace>Back to Dashboard</Link>
      <Link className="dash-button blue full success-home" to={`${basePath}/attendance`} replace>View My Attendance</Link>
    </nav>
  </section>
}
