import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { UserRound, LockKeyhole, Save, Eye, EyeOff } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout.jsx'
import './ProfilePage.css'

const API_URL = (
  import.meta.env.VITE_API_URL ||
  'http://127.0.0.1:5000'
).replace(/\/$/, '')

async function profileRequest(
  token,
  suffix = '',
  method = 'GET',
  body,
  signal
) {

  let response

  try {

    response = await fetch(
      API_URL + '/api/profile' + suffix,
      {
        method,

        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token
        },

        ...(body ? {
          body: JSON.stringify(body)
        } : {}),

        signal: signal
          ? AbortSignal.any([
              signal,
              AbortSignal.timeout(10000)
            ])
          : AbortSignal.timeout(10000)
      }
    )

  } catch (error) {

    if (signal?.aborted) throw error

    throw new Error(
      'Cannot connect to the server. Please try again.'
    )
  }

  const data = await response.json().catch(() => null)

  if (!response.ok || data?.success !== true) {
    throw new Error(
      data?.message || 'Profile request failed.'
    )
  }

  return data
}

export default function ProfilePage({
  session,
  onLogout,
  onUserChange
}) {

  const navigate = useNavigate()

  const [user, setUser] = useState(session.user)
  const [name, setName] = useState(session.user.name || '')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [retry, setRetry] = useState(0)
  const [saving, setSaving] = useState(false)
  const [changing, setChanging] = useState(false)

  const [profileError, setProfileError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordChanged, setPasswordChanged] = useState(false)

  const token = session.token
  const role = session.user.role

  useEffect(() => {

    const controller = new AbortController()

    setLoading(true)
    setLoadError('')

    profileRequest(
      token,
      '',
      'GET',
      undefined,
      controller.signal
    )
      .then(data => {

        if (!controller.signal.aborted) {
          setUser(data.user)
          setName(data.user.name)
        }

      })
      .catch(err => {

        if (!controller.signal.aborted) {
          setLoadError(err.message)
        }

      })
      .finally(() => {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      })

    return () => controller.abort()

  }, [token, retry])

  async function saveProfile(event) {

    event.preventDefault()

    if (saving || changing || passwordChanged) return

    setProfileError('')
    setProfileSuccess('')
    setSaving(true)

    try {

      const data = await profileRequest(
        token,
        '',
        'PATCH',
        { name: name.trim() }
      )

      setUser(data.user)
      setName(data.user.name)
      onUserChange(data.user)

      setProfileSuccess(
        'Profile updated successfully.'
      )

    } catch (error) {

      setProfileError(error.message)

    } finally {
      setSaving(false)
    }
  }

  async function changePassword(event) {

    event.preventDefault()

    if (saving || changing || passwordChanged) return

    setPasswordError('')

    if (newPassword !== confirmPassword) {
      setPasswordError(
        'New passwords do not match.'
      )
      return
    }

    if (new TextEncoder().encode(newPassword).length > 72) {
      setPasswordError('New password is too long.')
      return
    }

    setChanging(true)

    try {

      await profileRequest(
        token,
        '/password',
        'PATCH',
        { currentPassword, newPassword }
      )

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordChanged(true)

    } catch (error) {

      setPasswordError(error.message)

    } finally {
      setChanging(false)
    }
  }

  function signInAgain() {

    onLogout()
    navigate('/', { replace: true })
  }

  const busy =
    loading ||
    !!loadError ||
    saving ||
    changing ||
    passwordChanged

  return <DashboardLayout
    role={role}
    name={user.name || 'Account'}
    basePath={'/' + role}
    onLogout={onLogout}
  >

    <h1 className="dash-page-heading">My Profile</h1>

    {loadError &&
      <div className="dash-card geo-profile-error" role="alert">
        <p>{loadError}</p>

        <button
          className="dash-button"
          type="button"
          onClick={()=>setRetry(n=>n+1)}
        >
          Retry
        </button>

      </div>
    }

    {loading &&
      <p role="status">Loading profile...</p>
    }

    <div className="geo-profile-grid">

      <section className="dash-card geo-profile-card">

        <div className="geo-profile-heading">

          <span className="geo-profile-avatar">
            {(user.name || 'U').charAt(0).toUpperCase()}
          </span>

          <div>
            <h2>{user.name || 'My Account'}</h2>

            <span className="dash-status">
              {role === 'teacher' ? 'Teacher' : 'Student'}
            </span>
          </div>

        </div>

        <h3>
          <UserRound size={22}/> Personal Information
        </h3>

        <form
          className="geo-profile-form"
          onSubmit={saveProfile}
        >

          <label>
            Full Name

            <input
              autoComplete="name"
              value={name}
              onChange={event=>setName(event.target.value)}
              maxLength={100}
              required
              disabled={busy}
            />

          </label>

          <label>
            Email Address

            <input
              value={user.email || ''}
              readOnly
              type="email"
            />

          </label>

          <label>
            Account Role

            <input
              value={role === 'teacher' ? 'Teacher' : 'Student'}
              readOnly
            />

          </label>

          {profileError &&
            <p className="geo-profile-error" role="alert">
              {profileError}
            </p>
          }

          {profileSuccess &&
            <p className="geo-profile-success" role="status">
              {profileSuccess}
            </p>
          }

          <button
            type="submit"
            className="dash-button blue"
            disabled={busy}
          >
            <Save size={18}/>

            {saving ? 'Saving...' : 'Save Changes'}

          </button>

        </form>

      </section>

      <section className="dash-card geo-profile-card">

        <h2 className="geo-profile-security">
          <LockKeyhole size={25}/> Change Password
        </h2>

        <p className="geo-profile-caption">
          Use at least 8 characters for your new password.
        </p>

        {passwordChanged ?

          <div role="status" className="geo-profile-success">

            <p>
              Password changed successfully.
              Please sign in with your new password.
            </p>

            <button
              className="dash-button blue"
              type="button"
              onClick={signInAgain}
            >
              Sign in again
            </button>

          </div>

          :

          <form
            className="geo-profile-form"
            onSubmit={changePassword}
          >

            <label>
              Current Password

              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={currentPassword}
                onChange={e=>setCurrentPassword(e.target.value)}
                required
                maxLength={72}
                disabled={busy}
              />

            </label>

            <label>
              New Password

              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={e=>setNewPassword(e.target.value)}
                required
                minLength={8}
                maxLength={72}
                disabled={busy}
              />

            </label>

            <label>
              Confirm New Password

              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={e=>setConfirmPassword(e.target.value)}
                required
                minLength={8}
                maxLength={72}
                disabled={busy}
              />

            </label>

            <button
              className="geo-profile-toggle"
              type="button"
              onClick={()=>setShowPassword(value=>!value)}
              disabled={busy}
            >

              {showPassword
                ? <EyeOff size={18}/>
                : <Eye size={18}/>
              }

              {showPassword
                ? 'Hide passwords'
                : 'Show passwords'
              }

            </button>

            {passwordError &&
              <p className="geo-profile-error" role="alert">
                {passwordError}
              </p>
            }

            <button
              type="submit"
              className="dash-button orange"
              disabled={busy}
            >

              <LockKeyhole size={18}/>

              {changing
                ? 'Updating...'
                : 'Change Password'
              }

            </button>

          </form>

        }

      </section>

    </div>

  </DashboardLayout>
}
