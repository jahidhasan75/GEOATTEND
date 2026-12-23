import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, CalendarDays, ChevronLeft, ChevronRight, Clock, CodeXml, Database, Laptop, Monitor, Plus, Settings, UsersRound } from 'lucide-react'
import './MySessions.css'

const filters = [['all','All Sessions'],['active','Active'],['completed','Completed']]
const icons = {laptop:Laptop,monitor:Monitor,code:CodeXml,database:Database,settings:Settings,book:BookOpen}
const PAGE_SIZE = 5

export function formatSessionDate(startedAt) {
  if (!startedAt) return {date:'—',time:'—'}
  const d = new Date(startedAt)
  if (Number.isNaN(d.getTime())) return {date:'—',time:'—'}
  return {
    date:d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}),
    time:d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})
  }
}

export default function MySessions({ sessions, basePath, loading, error, onRetry, configured }) {
  const [filter,setFilter] = useState('all')
  const [page,setPage] = useState(1)
  const filtered = sessions.filter(s=>filter==='all'||s.status===filter)
  const pageCount = Math.max(1,Math.ceil(filtered.length/PAGE_SIZE))
  const currentPage = Math.min(page,pageCount)
  const rows = filtered.slice((currentPage-1)*PAGE_SIZE,currentPage*PAGE_SIZE)

  return <>
    <div className="teacher-welcome sessions-welcome"><div><h1>My Sessions</h1><p>View and manage your class sessions.</p></div><Link className="dash-button orange" to={`${basePath}/sessions/new`} state={{returnTo:'sessions'}}><Plus size={23}/> Create New Session</Link></div>
    <section className="dash-card session-list-card">
      <div className="session-filters" role="group" aria-label="Filter sessions">{filters.map(([value,label])=><button type="button" key={value} className={filter===value?'selected':''} aria-pressed={filter===value} onClick={()=>{setFilter(value);setPage(1)}}>{label}</button>)}</div>
      {!configured&&<p className="session-list-notice">Saved session history will appear when the session list API is configured.</p>}
      {error&&<div className="session-list-error" role="alert"><span>{error}</span><button className="dash-button" onClick={onRetry}>Retry</button></div>}
      <div className="session-table-scroll">
        <table className="session-table">
          <thead><tr><th scope="col">Session Name</th><th scope="col">Date</th><th scope="col">Start Time</th><th scope="col">Present</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead>
          <tbody>
            {rows.map(item=>{const Icon=icons[item.icon]||BookOpen;const {date,time}=formatSessionDate(item.startedAt);const active=item.status==='active';return <tr key={item.id}>
              <td><div className="session-name-cell"><span className="session-table-icon"><Icon size={25}/></span><strong>{item.name}</strong></div></td>
              <td><span className="session-table-meta"><CalendarDays size={18}/>{date}</span></td>
              <td><span className="session-table-meta"><Clock size={18}/>{time}</span></td>
              <td><span className="session-table-present"><UsersRound size={22}/><strong>{item.present??'—'}</strong></span></td>
              <td><span className={`dash-status table-status ${active?'active':'completed'}`}>{active?'Active':'Completed'}</span></td>
              <td><Link className={`dash-button session-table-action ${active?'blue':''}`} to={active?`${basePath}/sessions/${encodeURIComponent(item.id)}/qr`:`${basePath}/attendance?session=${encodeURIComponent(item.id)}`}>{active?'View Session':'View Attendance'} <ArrowRight size={18}/></Link></td>
            </tr>})}
            {rows.length===0&&<tr><td colSpan={6}><div className="dash-empty">{loading?'Loading sessions…':error?'Unable to load sessions.':filter==='all'?'No sessions available.':`No ${filter} sessions.`}</div></td></tr>}
          </tbody>
        </table>
      </div>
      <nav className="session-pagination" aria-label="Session pages">
        <button type="button" className="page-direction" disabled={currentPage===1} onClick={()=>setPage(currentPage-1)}><ChevronLeft size={19}/> Previous</button>
        {Array.from({length:pageCount},(_,i)=>i+1).filter(p=>p===1||p===pageCount||Math.abs(p-currentPage)<=1).map((p,i,arr)=><span key={p} className="page-number-wrap">{i>0&&p-arr[i-1]>1&&<span className="page-ellipsis">…</span>}<button type="button" className={currentPage===p?'selected':''} aria-current={p===currentPage?'page':undefined} aria-label={`Page ${p}`} onClick={()=>setPage(p)}>{p}</button></span>)}
        <button type="button" className="page-direction" disabled={currentPage===pageCount} onClick={()=>setPage(currentPage+1)}>Next <ChevronRight size={19}/></button>
      </nav>
    </section>
  </>
}
