import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { House, CalendarDays, UsersRound, LogOut, Menu, ChevronDown, X, Zap, Clock } from 'lucide-react'
import campus from '../assets/campus.webp'
import './DashboardLayout.css'
import { UserRound } from 'lucide-react'

export default function DashboardLayout({ role, name, basePath, onLogout, preview, activeNav, children }) {
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window === 'undefined' || window.innerWidth > 760)
  const [profileOpen, setProfileOpen] = useState(false)
  const links = role === 'teacher'
    ? [['Overview', House, 'dashboard'], ['My Sessions', CalendarDays, 'sessions'], ['Attendance', UsersRound, 'attendance']]
    : [['Overview', House, 'dashboard'], ['Active Sessions', Zap, 'sessions'], ['My Attendance', Clock, 'attendance']]

  // GEOATTEND_PROFILE_V1
  if (!preview) links.push(['Profile', UserRound, 'profile'])

  function logout() {
    onLogout?.()
    navigate('/', { replace: true })
  }

  return (
    <div className={`dashboard-layout ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
      {sidebarOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className="dashboard-sidebar" aria-label={`${role} navigation`}>
        <div className="sidebar-brand">
          <span className="sidebar-brand-pin" aria-hidden="true"><span /></span>
          <span>GeoAttend</span>
          <button className="sidebar-close" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}><X size={22} /></button>
        </div>
        <nav className="dashboard-nav">
          {links.map(([label, Icon, path]) => {
            const closeMobile=()=>{if(window.innerWidth<=760)setSidebarOpen(false)}
            const to=`${basePath}/${path}`
            const content=<><Icon size={23} aria-hidden="true"/><span>{label}</span></>
            return activeNav
              ? <Link key={path} to={to} className={path===activeNav?'active':''} aria-current={path===activeNav?'page':undefined} onClick={closeMobile}>{content}</Link>
              : <NavLink key={path} to={to} end={path==='dashboard'} onClick={closeMobile}>{content}</NavLink>
          })}
        </nav>
        <div className="sidebar-campus" aria-hidden="true"><img src={campus} alt="" /></div>
        <button className="sidebar-logout" onClick={logout}><LogOut size={23} /> Logout</button>
      </aside>
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <button className="menu-toggle" aria-label="Toggle sidebar" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(v => !v)}><Menu size={29} /></button>
          <div className="topbar-right">
            {preview && <span className="preview-tag">Preview</span>}
            <div className="profile-wrap">
              <button className="profile-button" aria-expanded={profileOpen} onClick={() => setProfileOpen(v => !v)}>
                <span className="profile-avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
                <span className="profile-label"><strong>{name}</strong><span>{role === 'teacher' ? 'Teacher' : 'Student'} <ChevronDown size={15} /></span></span>
              </button>
              {profileOpen && <div className="profile-menu">{!preview && <button onClick={() => { setProfileOpen(false); navigate(basePath + "/profile") }}><UserRound size={17}/> My Profile</button>}<button onClick={logout}><LogOut size={17} /> Logout</button></div>}
            </div>
          </div>
        </header>
        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  )
}
