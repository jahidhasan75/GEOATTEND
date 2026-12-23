import { Link } from 'react-router-dom'
import { Menu } from 'lucide-react'
import './StudentFocusLayout.css'

export default function StudentFocusLayout({name,basePath,preview,variant,children}) {
  const resultLayout=variant==='success'||variant==='duplicate'
  return <div className={`student-focus-layout${resultLayout?' success-layout':''}${variant==='duplicate'?' duplicate-layout':''}`}>
    <header className="student-focus-header">
      <Link to={`${basePath}/dashboard`} className="student-focus-brand" aria-label="GeoAttend dashboard"><span className="student-focus-pin" aria-hidden="true"><span/></span><span>Geo<span className="student-focus-brand-accent">Attend</span></span></Link>
      <div className="student-focus-profile">{preview&&<span className="preview-tag">Preview</span>}{variant==='duplicate'&&<span className="profile-avatar" aria-label={name}>{name.charAt(0).toUpperCase()}</span>}{resultLayout?<details className="focus-menu">
        <summary aria-label="Open navigation menu"><Menu size={28}/></summary>
        <nav aria-label="Student navigation"><Link to={`${basePath}/dashboard`}>Overview</Link><Link to={`${basePath}/sessions`}>Active Sessions</Link><Link to={`${basePath}/attendance`}>My Attendance</Link></nav>
      </details>:<span className="profile-avatar" aria-label={name}>{name.charAt(0).toUpperCase()}</span>}</div>
    </header>
    <main className="student-focus-content">{children}</main>
  </div>
}
