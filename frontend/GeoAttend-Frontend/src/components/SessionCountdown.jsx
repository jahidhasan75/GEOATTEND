import { useEffect, useState } from 'react'
import { Clock } from 'lucide-react'
import { formatCountdown, secondsRemaining } from '../utils/sessionTimer.js'

export function useSessionCountdown(session) {
  const [, tick] = useState(0)
  const deadline = session?.deadlineMs

  useEffect(() => {
    if (!Number.isFinite(deadline) || deadline <= performance.now()) return
    const timer = setInterval(() => {
      tick(value => value + 1)
      if (performance.now() >= deadline) clearInterval(timer)
    }, 250)
    return () => clearInterval(timer)
  }, [deadline])

  const remaining = secondsRemaining(session)
  return {
    remaining,
    expired: remaining === 0 || (session != null && session.status !== 'active')
  }
}

export default function SessionCountdown({ session }) {
  const { remaining, expired } = useSessionCountdown(session)
  if (!session || remaining == null) return null
  return <div style={{
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    gap: 8, flexWrap: 'wrap', margin: '12px 0', padding: '10px 14px',
    borderRadius: 10, background: expired ? '#fef2f2' : '#eff6ff',
    color: expired ? '#b91c1c' : '#1d4ed8', fontWeight: 700,
    fontVariantNumeric: 'tabular-nums'
  }}>
    <Clock size={20} aria-hidden="true"/>
    <span>{expired ? 'Session ended' : 'Time remaining: ' + formatCountdown(remaining)}</span>
  </div>
}
