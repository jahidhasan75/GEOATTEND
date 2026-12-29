import { useState } from 'react'
import { UserRound, Mail, LockKeyhole, ArrowLeft } from 'lucide-react'
import './RegisterForm.css'

const API_URL = (
  import.meta.env.VITE_API_URL ||
  'http://127.0.0.1:5000'
).replace(/\/$/, '')

export default function RegisterForm({ role, onBack, onCreated }) {

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const teacher = role === 'teacher'
  const title = teacher ? 'Teacher' : 'Student'

  async function submit(event) {

    event.preventDefault()

    if (loading) return

    setError('')

    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError('Password is too long.')
      return
    }

    setLoading(true)

    try {

      const response = await fetch(API_URL + '/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          role
        }),
        signal: AbortSignal.timeout(15000)
      })

      const data = await response.json().catch(() => null)

      if (!response.ok || data?.success !== true) {
        throw new Error(
          data?.message || 'Account creation failed.'
        )
      }

      onCreated({
        email: email.trim().toLowerCase(),
        role
      })

    } catch (err) {

      setError(
        err.name === 'TypeError'
        ? 'Cannot connect to the server. Please try again.'
        : err.message
      )

    } finally {
      setLoading(false)
    }
  }

  return <div className="register-form">

    <button
      className="register-back"
      type="button"
      onClick={onBack}
      disabled={loading}
    >
      <ArrowLeft size={19}/> Back to Login
    </button>

    <header className="login-heading">
      <h1>Create {title} Account</h1>
      <p>Enter your details to get started.</p>
    </header>

    <form onSubmit={submit}>

      <label className="input-box">
        <UserRound size={23} aria-hidden="true"/>
        <span className="sr-only">Full Name</span>

        <input
          autoComplete="name"
          placeholder="Full Name"
          value={name}
          onChange={e=>setName(e.target.value)}
          required
          maxLength={100}
          disabled={loading}
        />
      </label>

      <label className="input-box">
        <Mail size={23} aria-hidden="true"/>
        <span className="sr-only">Email Address</span>

        <input
          type="email"
          autoComplete="email"
          placeholder="Email Address"
          value={email}
          onChange={e=>setEmail(e.target.value)}
          required
          maxLength={150}
          disabled={loading}
        />
      </label>

      <label className="input-box">
        <LockKeyhole size={23} aria-hidden="true"/>
        <span className="sr-only">Password</span>

        <input
          type="password"
          autoComplete="new-password"
          placeholder="Password (at least 8 characters)"
          value={password}
          onChange={e=>setPassword(e.target.value)}
          required
          minLength={8}
          maxLength={72}
          disabled={loading}
        />
      </label>

      <label className="input-box">
        <LockKeyhole size={23} aria-hidden="true"/>
        <span className="sr-only">Confirm Password</span>

        <input
          type="password"
          autoComplete="new-password"
          placeholder="Confirm Password"
          value={confirm}
          onChange={e=>setConfirm(e.target.value)}
          required
          minLength={8}
          maxLength={72}
          disabled={loading}
        />
      </label>

      {error &&
        <p className="login-error" role="alert">
          {error}
        </p>
      }

      <button
        className="primary-button"
        type="submit"
        disabled={loading}
      >
        {loading
          ? 'Creating Account...'
          : 'Create ' + title + ' Account'}
      </button>

    </form>

  </div>
}
