import { useState } from 'react'
import { BookOpen, CalendarDays, UserRoundCheck, Search, Laptop, Network, CodeXml, Database, Settings, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatSessionDate } from './MySessions.jsx'
import { attendancePage,summarizeAttendance } from '../utils/attendanceHistory.js'
import './StudentAttendance.css'

function subjectIcon(name){
  const value=String(name).toLowerCase()
  if(value.includes('network'))return Network
  if(value.includes('development'))return CodeXml
  if(value.includes('database'))return Database
  if(value.includes('engineering'))return Settings
  if(value.includes('web')||value.includes('computer'))return Laptop
  return BookOpen
}

export default function StudentAttendance({history,configured,ready,loading,error,onRetry}){
  const [query,setQuery]=useState('')
  const [page,setPage]=useState(1)
  const summary=summarizeAttendance(history)
  const {rows,pageCount,currentPage,total,first,last}=attendancePage(history,query,page)
  const hasData=ready||history.length>0
  const stats=[
    ['Total Attendance Records',summary.total,BookOpen,'blue'],
    ['This Month',summary.month,CalendarDays,'green'],
    ["Today's Check-ins",summary.today,UserRoundCheck,'orange']
  ]
  const pageStart=Math.max(1,Math.min(currentPage-2,pageCount-4))
  const pageNumbers=Array.from({length:Math.min(5,pageCount)},(_,index)=>pageStart+index)
  return <section className="student-attendance-page">
    <header className="student-welcome"><h1>My Attendance</h1><p>View your personal attendance records.</p></header>
    {!configured&&<p className="teacher-data-note">{history.length?'Only records confirmed during this visit are shown. Configure the attendance history API to load all records.':'Your saved attendance records will appear when the attendance history API is configured.'}</p>}
    {error&&<div className="session-list-error" role="alert"><span>{error}{hasData?' Showing previously loaded records.':''}</span><button type="button" className="dash-button" onClick={onRetry}>Retry</button></div>}
    <div className="student-attendance-stats student-stats">
      {stats.map(([label,count,Icon,color])=><article className="dash-card student-stat" key={label}>
        <span className={`stat-icon ${color}`}><Icon size={33} aria-hidden="true"/></span>
        <div><h3>{label}</h3><strong>{hasData?count:'—'}</strong></div>
      </article>)}
    </div>
    <section className="dash-card student-history-card" aria-labelledby="student-history-title">
      <header className="student-history-heading">
        <h2 id="student-history-title">Attendance History</h2>
        <label className="student-history-search"><Search size={22} aria-hidden="true"/><span className="sr-only">Search session name</span><input type="search" value={query} placeholder="Search session..." onChange={event=>{setQuery(event.target.value);setPage(1)}}/></label>
      </header>
      {loading&&hasData&&<p className="history-refresh" role="status">Refreshing attendance records…</p>}
      <div className="student-history-table-wrap">
        <table className="student-history-table">
          <thead><tr>{['Session Name','Teacher','Date','Marked At','Status'].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>
            {rows.map(record=>{
              const Icon=subjectIcon(record.name)
              const {date,time}=formatSessionDate(record.markedAt)
              return <tr key={record.id}>
                <td><span className="history-subject"><Icon size={26} aria-hidden="true"/><strong>{record.name}</strong></span></td>
                <td>{record.teacherName}</td>
                <td>{date}</td>
                <td>{time}</td>
                <td><span className="history-present"><span><Check size={13} strokeWidth={3} aria-hidden="true"/></span>Present</span></td>
              </tr>
            })}
            {rows.length===0&&<tr className="student-history-empty"><td colSpan={5}><div className="dash-empty">{!hasData?error?'Unable to load attendance records.':configured?'Loading attendance records…':'Attendance history is not configured.':query.trim()?'No matching sessions found.':'No attendance records yet.'}</div></td></tr>}
          </tbody>
        </table>
      </div>
      <footer className="student-history-footer">
        <p aria-live="polite">{hasData?(total? `Showing ${first} to ${last} of ${total} records`:'Showing 0 records'):'Attendance records unavailable'}</p>
        <nav className="student-history-pagination" aria-label="Attendance history pages">
          <button type="button" aria-label="Previous page" disabled={currentPage===1} onClick={()=>setPage(currentPage-1)}><ChevronLeft size={19}/></button>
          {pageNumbers.map(number=><button type="button" key={number} aria-label={`Page ${number}`} aria-current={number===currentPage?'page':undefined} className={number===currentPage?'selected':''} onClick={()=>setPage(number)}>{number}</button>)}
          <button type="button" aria-label="Next page" disabled={currentPage===pageCount} onClick={()=>setPage(currentPage+1)}><ChevronRight size={19}/></button>
        </nav>
      </footer>
    </section>
  </section>
}
