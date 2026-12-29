import { normalizeSessionDeadline } from '../utils/sessionTimer.js'

const API_URL = (
    import.meta.env.VITE_API_URL ||
    'http://127.0.0.1:5000'
).replace(/\/$/, '')

const CREATE_PATH = '/api/sessions'
const LIST_PATH = '/api/sessions/mine'

export const sessionListConfigured = true

function normalizeSession(data) {
    if (data?.id == null) {
        throw new Error('Unexpected session API response.')
    }

    const status = String(data.status || '').toLowerCase()
    const count = data.present_count ?? data.present

    return {
        id: String(data.id),
        name: data.session_name || data.name || 'Class session',
        present: count == null ? null : Number(count),
        qrValue: null,
        qrImage: data.qr_image || null,
        startedAt: data.started_at || null,
        ...normalizeSessionDeadline(data),
        status: ['closed', 'ended'].includes(status)
            ? 'completed'
            : status,
        icon: 'book'
    }
}

async function request(path, token, options = {}) {
    if (!token) {
        throw new Error('Please log in again.')
    }

    let response

    try {
        response = await fetch(API_URL + path, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            signal: options.signal || AbortSignal.timeout(10000)
        })
    } catch {
        throw new Error('Cannot connect to the session API.')
    }

    const data = await response.json().catch(() => null)

    if (!response.ok || data?.success === false) {
        throw new Error(
            data?.message || 'Session request failed.'
        )
    }

    return data
}

export async function getSessionQR(token, sessionId, signal) {
    const data = await request(
        `/api/sessions/${encodeURIComponent(sessionId)}/qr`,
        token,
        {
            method: 'GET',
            signal
        }
    )

    if (!data?.qr_image) {
        throw new Error('QR image unavailable.')
    }

    return data
}

export async function createSession(token, name) {
    const sessionName = String(name || '').trim()

    if (!sessionName || sessionName.length > 150) {
        throw new Error('Enter a valid session name.')
    }

    const data = await request(
        CREATE_PATH,
        token,
        {
            method: 'POST',
            body: JSON.stringify({
                session_name: sessionName
            })
        }
    )

    return normalizeSession({
        ...data.session,
        present_count: 0
    })
}

export async function listTeacherSessions(token, signal) {
    const data = await request(
        LIST_PATH,
        token,
        {
            method: 'GET',
            signal
        }
    )

    if (!Array.isArray(data?.sessions)) {
        throw new Error('Unexpected session list API response.')
    }

    return data.sessions
        .map(normalizeSession)
        .sort((a, b) =>
            (Date.parse(b.startedAt) || 0) -
            (Date.parse(a.startedAt) || 0)
        )
}

export async function closeSession(token, sessionId) {
    return request(
        `/api/sessions/${encodeURIComponent(sessionId)}/close`,
        token,
        {
            method: 'PATCH'
        }
    )
}
