const API_URL = (
    import.meta.env.VITE_API_URL ||
    'http://127.0.0.1:5000'
).replace(/\/$/, '')

const PRESENT_PATH =
    import.meta.env.VITE_SESSION_ATTENDANCE_PATH ||
    '/api/attendance/sessions/:sessionId'

export const presentListConfigured = Boolean(
    PRESENT_PATH && PRESENT_PATH.includes(':sessionId')
)

export async function listPresentStudents(
    token,
    sessionId,
    signal
) {
    if (!presentListConfigured) {
        throw new Error('Attendance API is not configured yet.')
    }

    if (!token) {
        throw new Error('Please log in again.')
    }

    const path = PRESENT_PATH.replace(
        ':sessionId',
        encodeURIComponent(sessionId)
    )

    const response = await fetch(API_URL + path, {
        headers: {
            Authorization: `Bearer ${token}`
        },
        signal: signal || AbortSignal.timeout(10000)
    })

    const data = await response.json().catch(() => null)

    if (!response.ok || data?.success === false) {
        throw new Error(
            typeof data?.message === 'string'
                ? data.message
                : 'Unable to load attendance.'
        )
    }

    const records = Array.isArray(data)
        ? data
        : data?.attendance

    if (!Array.isArray(records)) {
        throw new Error('Unexpected attendance API response.')
    }

    const result = []
    const seen = new Set()

    for (const record of records) {
        const id =
            record.student_id ?? record.student?.id

        const name =
            record.student_name ??
            record.student?.name ??
            record.name

        if (id == null || !name) {
            throw new Error('Unexpected student record.')
        }

        if (seen.has(String(id))) continue

        seen.add(String(id))

        result.push({
            id: String(id),
            name: String(name),
            markedAt: record.marked_at || null
        })
    }

    return result.sort(
        (a, b) =>
            (Date.parse(a.markedAt) || 0) -
            (Date.parse(b.markedAt) || 0)
    )
}