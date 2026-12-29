import { normalizeSessionDeadline } from '../utils/sessionTimer.js'

const API_URL = (
    import.meta.env.VITE_API_URL ||
    'http://127.0.0.1:5000'
).replace(/\/$/, '')

const ACTIVE_PATH = '/api/sessions/active'
const HISTORY_PATH = '/api/attendance/history'
const VERIFY_PATH = '/api/sessions/verify-qr'
const MARK_PATH = '/api/attendance/mark'

export const studentActiveConfigured = true
export const studentHistoryConfigured = true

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
        throw new Error('Cannot connect to the student API.')
    }

    const data = await response.json().catch(() => null)

    return { response, data }
}

async function get(path, token, signal) {
    const { response, data } = await request(
        path,
        token,
        {
            method: 'GET',
            signal
        }
    )

    if (!response.ok || data?.success === false) {
        throw new Error(
            data?.message || 'Unable to load student data.'
        )
    }

    return data
}

export async function listActiveSessions(token, signal) {
    const data = await get(ACTIVE_PATH, token, signal)

    const records = Array.isArray(data)
        ? data
        : data?.sessions

    if (!Array.isArray(records)) {
        throw new Error('Unexpected active-session API response.')
    }

    return records
        .filter(item =>
            String(item.status || 'active')
                .toLowerCase() === 'active'
        )
        .map(item => {
            if (item.id == null || !item.session_name) {
                throw new Error('Unexpected class session.')
            }

            return {
                id: String(item.id),
                name: item.session_name,
                teacherName:
                    item.teacher_name ||
                    item.teacher?.name ||
                    'Unknown teacher',
                startedAt: item.started_at || null,
                ...normalizeSessionDeadline(item),
                status: 'active'
            }
        })
}

export async function listMyAttendance(token, signal) {
    const data = await get(HISTORY_PATH, token, signal)

    const records = Array.isArray(data)
        ? data
        : data?.attendance

    if (!Array.isArray(records)) {
        throw new Error('Unexpected attendance API response.')
    }

    return records.map(item => {
        if (
            item.session_id == null ||
            !item.session_name ||
            !item.marked_at
        ) {
            throw new Error('Unexpected attendance record.')
        }

        return {
            id: String(item.id ?? item.session_id),
            sessionId: String(item.session_id),
            name: item.session_name,
            teacherName:
                item.teacher_name ||
                item.teacher?.name ||
                'Unknown teacher',
            startedAt: item.started_at || null,
            markedAt: item.marked_at
        }
    }).sort((a, b) =>
        (Date.parse(b.markedAt) || 0) -
        (Date.parse(a.markedAt) || 0)
    )
}

function extractQRToken(value) {
    const raw = String(value || '').trim()

    if (/^[a-fA-F0-9]{64}$/.test(raw)) {
        return raw
    }

    let parsed

    try {
        parsed = JSON.parse(raw)
    } catch {
        throw new Error('Invalid GeoAttend QR code.')
    }

    if (
        parsed?.type !== 'geoattend-session' ||
        typeof parsed.token !== 'string' ||
        !/^[a-fA-F0-9]{64}$/.test(parsed.token)
    ) {
        throw new Error('Invalid GeoAttend QR code.')
    }

    return parsed.token
}

export async function verifySessionQR(token, qrToken) {
    const { response, data } = await request(
        VERIFY_PATH,
        token,
        {
            method: 'POST',
            body: JSON.stringify({
                token: qrToken
            })
        }
    )

    if (!response.ok || data?.success === false) {
        throw new Error(
            data?.message || 'Invalid or expired QR code.'
        )
    }

    if (data?.session?.id == null) {
        throw new Error('Unable to verify session.')
    }

    return data.session
}

export async function markStudentAttendance(
    token,
    session,
    qrToken
) {
    if (!session?.id) {
        throw new Error('Please select an active session.')
    }

    const validToken = extractQRToken(qrToken)

    const verifiedSession = await verifySessionQR(
        token,
        validToken
    )

    if (
        String(verifiedSession.id) !==
        String(session.id)
    ) {
        throw new Error(
            'This QR code belongs to another class session.'
        )
    }

    const { response, data } = await request(
        MARK_PATH,
        token,
        {
            method: 'POST',
            body: JSON.stringify({
                token: validToken
            })
        }
    )

    const duplicate =
        response.status === 409 &&
        (
            data?.code === 'DUPLICATE_ATTENDANCE' ||
            /already marked|duplicate/i.test(
                data?.message || ''
            )
        )

    if (
        !duplicate &&
        (!response.ok || data?.success === false)
    ) {
        throw new Error(
            data?.message || 'Unable to mark attendance.'
        )
    }

    let history

    try {
        history = await listMyAttendance(token)
    } catch {
        throw new Error(
            'Attendance was accepted or already recorded, but history could not be loaded. Please check your attendance history.'
        )
    }

    const savedRecord = history.find(
        item =>
            String(item.sessionId) === String(session.id)
    )

    if (!savedRecord) {
        throw new Error(
            'Attendance record could not be loaded. Please check your history.'
        )
    }

    return {
        kind: duplicate ? 'duplicate' : 'success',
        record: {
            ...savedRecord,
            teacherName:
                savedRecord.teacherName === 'Unknown teacher'
                    ? session.teacherName
                    : savedRecord.teacherName,
            startedAt:
                savedRecord.startedAt || session.startedAt
        }
    }
}
