// Server is authoritative. Monotonic time avoids client timezone/clock changes.
export function normalizeSessionDeadline(data) {
  const expiry = Number(data?.expires_at_ms)
  const now = Number(data?.server_now_ms)
  if (!Number.isFinite(expiry) || !Number.isFinite(now) || expiry <= 0 || now <= 0) {
    return { expiresAt: null, deadlineMs: null }
  }
  return {
    expiresAt: expiry,
    deadlineMs: performance.now() + Math.max(0, expiry - now)
  }
}

export function secondsRemaining(session, now = performance.now()) {
  return Number.isFinite(session?.deadlineMs)
    ? Math.max(0, Math.ceil((session.deadlineMs - now) / 1000))
    : null
}

export function formatCountdown(seconds) {
  if (seconds == null) return 'Timer unavailable'
  return [
    Math.floor(seconds / 3600),
    Math.floor((seconds % 3600) / 60),
    seconds % 60
  ].map(value => String(value).padStart(2, '0')).join(':')
}
