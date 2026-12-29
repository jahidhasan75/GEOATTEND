import { useState } from 'react'
import { GraduationCap, UserRound, Mail, LockKeyhole, Eye, EyeOff } from 'lucide-react'
import { login } from '../services/auth.js'
import campus from '../assets/campus.webp'
import './Login.css'
import RegisterForm from './RegisterForm.jsx'

export default function Login({ onLogin }) {
  const [role, setRole] = useState('teacher')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [registerRole, setRegisterRole] = useState(null)
  const [notice, setNotice] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const session = await login({ email: email.trim(), password, role })
      onLogin(session)
    } catch (err) {
      setError(err.message || 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-screen">
      <section className="brand-panel" aria-label="About GeoAttend">
        <div className="brand-logo">
          <span className="brand-pin" aria-hidden="true"><span /></span>
          <span>Geo<span className="brand-accent">Attend</span></span>
        </div>
        <div className="campus-image">
          <img src={campus} alt="Eastern University campus" />
        </div>
        <div className="brand-copy">
          <h2>Smart Attendance<br />for a <span className="brand-accent">Smarter Campus</span></h2>
          <p>Simple. Reliable. Efficient.</p>
          <span className="accent-line" aria-hidden="true" />
        </div>
      </section>

      <section className="auth-panel" aria-labelledby="login-title">
        <div className="auth-content">
          {/* GEOATTEND_REGISTER_V1 */}
          {registerRole ? <RegisterForm role={registerRole}
            onBack={() => setRegisterRole(null)}
            onCreated={account => {
              setRole(account.role)
              setEmail(account.email)
              setPassword('')
              setError('')
              setNotice('Account created successfully. You can now log in.')
              setRegisterRole(null)
            }} /> : <>
          <header className="login-heading">
            <h1 id="login-title">Welcome to GeoAttend</h1>
            <p>Choose your role to continue</p>
          </header>

          {notice && <p className="registration-success" role="status">{notice}</p>}
          <form onSubmit={handleSubmit}>
            <div className="role-group" role="group" aria-label="Choose your role">
              {[['teacher', GraduationCap, 'Teacher'], ['student', UserRound, 'Student']].map(([value, Icon, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`role-button ${role === value ? 'selected' : ''}`}
                  aria-pressed={role === value}
                  disabled={loading}
                  onClick={() => { setRole(value); setError('') }}
                >
                  <Icon aria-hidden="true" size={30} strokeWidth={2.2} />
                  {label}
                </button>
              ))}
            </div>

            <label className="input-box">
              <Mail aria-hidden="true" size={25} />
              <span className="sr-only">Email Address</span>
              <input type="email" autoComplete="username" placeholder="Email Address"
                value={email} required disabled={loading} onChange={e => setEmail(e.target.value)} />
            </label>

            <div className="input-box">
              <LockKeyhole aria-hidden="true" size={25} />
              <label className="sr-only" htmlFor="password">Password</label>
              <input id="password" type={showPassword ? 'text' : 'password'}
                autoComplete="current-password" placeholder="Password"
                value={password} required disabled={loading} onChange={e => setPassword(e.target.value)} />
              <button type="button" className="password-toggle"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={25} /> : <Eye size={25} />}
              </button>
            </div>

            {error && <p className="login-error" role="alert">{error}</p>}

            <button className="primary-button" type="submit" disabled={loading}>
              {loading ? 'Logging in…' : 'Login'}
            </button>
          </form>
          <div className="registration-options">
            <button type="button" disabled={loading} onClick={() => { setNotice(''); setError(''); setRegisterRole('teacher') }}>
              Create Teacher Account
            </button>
            <button type="button" disabled={loading} onClick={() => { setNotice(''); setError(''); setRegisterRole('student') }}>
              Create Student Account
            </button>
          </div>
          <p className="auth-footer">A Smart Attendance Management System</p>
          </>}
        </div>
      </section>
    </main>
  )
}
