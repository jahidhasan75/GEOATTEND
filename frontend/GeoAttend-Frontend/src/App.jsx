import { useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/Login.jsx'
import TeacherDashboard from './pages/TeacherDashboard.jsx'
import StudentDashboard from './pages/StudentDashboard.jsx'

export default function App() {
  const [session,setSession]=useState(null)
  const logout=()=>setSession(null)
  return <Routes>
    <Route path="/" element={session?<Navigate to={`/${session.user.role}/dashboard`} replace/>:<Login onLogin={setSession}/>}/>
    <Route path="/teacher/*" element={session?.user?.role==='teacher'?<TeacherDashboard session={session} onLogout={logout}/>:<Navigate to="/" replace/>}/>
    <Route path="/student/*" element={session?.user?.role==='student'?<StudentDashboard session={session} onLogout={logout}/>:<Navigate to="/" replace/>}/>
    {import.meta.env.DEV&&<>
      <Route path="/preview/teacher/*" element={<TeacherDashboard key="teacher-preview" preview onLogout={logout}/>}/>
      <Route path="/preview/student/*" element={<StudentDashboard key="student-preview" preview onLogout={logout}/>}/>
    </>}
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>
}
