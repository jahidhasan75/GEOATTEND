// Confirm both URL and response shape with the backend teammate.
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')
const LOGIN_PATH = import.meta.env.VITE_LOGIN_PATH || '/api/auth/login'

export async function login({ email, password, role }) {
  let response
  try {
    response = await fetch(API_URL + LOGIN_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role }),
      signal: AbortSignal.timeout(10000),
    })
  } catch {
    throw new Error('Cannot connect to the server. Please try again.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(typeof data?.message === 'string' ? data.message : 'Login failed. Check your credentials.')
  }
  if (!data?.user || typeof data.token !== 'string' || !data.token) {
    throw new Error('Unexpected server response. Check the login API.')
  }
  const actualRole = String(data.user.role || '').toLowerCase()
  if (actualRole !== role) {
    throw new Error('Please choose the role associated with your account.')
  }
  return { token: data.token, user: { ...data.user, role: actualRole } }
}
