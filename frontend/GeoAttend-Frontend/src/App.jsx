import { useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/Login.jsx'
import TeacherDashboard from './pages/TeacherDashboard.jsx'
import StudentDashboard from './pages/StudentDashboard.jsx'
import ProfilePage from './pages/ProfilePage.jsx'

export default function App() {
  const [session,setSession]=useState(null)
  const logout=()=>setSession(null)
  return <Routes>
    <Route path="/" element={session?<Navigate to={`/${session.user.role}/dashboard`} replace/>:<Login onLogin={setSession}/>}/>
    {/* GEOATTEND_PROFILE_V1 */}
    <Route path="/teacher/profile" element={session?.user?.role==='teacher'?<ProfilePage session={session} onLogout={logout} onUserChange={user=>setSession(previous=>previous && String(previous.user.id)===String(user.id)?{...previous,user:{...previous.user,...user}}:previous)}/>:<Navigate to="/" replace/>}/>
    <Route path="/student/profile" element={session?.user?.role==='student'?<ProfilePage session={session} onLogout={logout} onUserChange={user=>setSession(previous=>previous && String(previous.user.id)===String(user.id)?{...previous,user:{...previous.user,...user}}:previous)}/>:<Navigate to="/" replace/>}/>
    <Route path="/teacher/*" element={session?.user?.role==='teacher'?<TeacherDashboard session={session} onLogout={logout}/>:<Navigate to="/" replace/>}/>
    <Route path="/student/*" element={session?.user?.role==='student'?<StudentDashboard session={session} onLogout={logout}/>:<Navigate to="/" replace/>}/>
    {import.meta.env.DEV&&<>
      <Route path="/preview/teacher/*" element={<TeacherDashboard key="teacher-preview" preview onLogout={logout}/>}/>
      <Route path="/preview/student/*" element={<StudentDashboard key="student-preview" preview onLogout={logout}/>}/>
    </>}
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>
}
