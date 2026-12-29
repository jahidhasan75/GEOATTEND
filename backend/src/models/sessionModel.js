const db = require("../config/db");

// A fixed 80-minute window, measured by the database clock.
const DURATION_SECONDS = 80 * 60;
const stillOpen = (alias = "") =>
    `${alias}status = 'active' AND UNIX_TIMESTAMP(${alias}started_at) + ${DURATION_SECONDS} > UNIX_TIMESTAMP()`;
const effectiveStatus = (alias = "") =>
    `CASE WHEN ${alias}status = 'active' AND NOT (${stillOpen(alias)})
          THEN 'closed' ELSE ${alias}status END`;
const deadlineFields = `(UNIX_TIMESTAMP(s.started_at) + ${DURATION_SECONDS}) * 1000 AS expires_at_ms,
    UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3)) * 1000 AS server_now_ms`;

async function expireSessions() {
    const [result] = await db.execute(
        `UPDATE sessions SET status = 'closed'
        WHERE status = 'active'
          AND UNIX_TIMESTAMP(started_at) + ${DURATION_SECONDS} <= UNIX_TIMESTAMP()`
    );
    return result.affectedRows;
}

async function createSession(teacherId, sessionName, qrToken) {
    const [result] = await db.execute(
        `INSERT INTO sessions (teacher_id, session_name, qr_token, status)
        VALUES (?, ?, ?, 'active')`,
        [teacherId, sessionName, qrToken]
    );
    return result.insertId;
}

async function findSessionById(sessionId) {
    const [rows] = await db.execute(
        `SELECT s.id, s.teacher_id, s.session_name, s.qr_token,
            ${effectiveStatus("s.")} AS status, s.started_at,
            ${deadlineFields}, u.name AS teacher_name
        FROM sessions AS s
        INNER JOIN users AS u ON u.id = s.teacher_id
        WHERE s.id = ? LIMIT 1`,
        [sessionId]
    );
    return rows[0];
}

async function listTeacherSessions(teacherId) {
    const [rows] = await db.execute(
        `SELECT s.id, s.session_name, ${effectiveStatus("s.")} AS status,
            s.started_at, ${deadlineFields},
            (SELECT COUNT(*) FROM attendance a WHERE a.session_id = s.id)
              AS present_count
        FROM sessions AS s
        WHERE s.teacher_id = ?
        ORDER BY s.started_at DESC`,
        [teacherId]
    );
    return rows;
}

async function listActiveSessions() {
    const [rows] = await db.execute(
        `SELECT s.id, s.session_name, s.started_at, s.status,
            ${deadlineFields}, u.name AS teacher_name
        FROM sessions AS s
        INNER JOIN users AS u ON u.id = s.teacher_id
        WHERE ${stillOpen("s.")}
        ORDER BY s.started_at DESC`
    );
    return rows;
}

async function closeSession(sessionId, teacherId) {
    const [result] = await db.execute(
        `UPDATE sessions SET status = 'closed'
        WHERE id = ? AND teacher_id = ? AND status = 'active'`,
        [sessionId, teacherId]
    );
    return result.affectedRows;
}

async function findActiveSessionByToken(qrToken) {
    const [rows] = await db.execute(
        `SELECT s.id, s.session_name, s.started_at, s.status,
            ${deadlineFields}, u.name AS teacher_name
        FROM sessions AS s
        INNER JOIN users AS u ON u.id = s.teacher_id
        WHERE s.qr_token = ? AND ${stillOpen("s.")}
        LIMIT 1`,
        [qrToken]
    );
    return rows[0];
}

module.exports = {
    createSession, findSessionById, listTeacherSessions, listActiveSessions,
    closeSession, findActiveSessionByToken, expireSessions,
    stillOpen, effectiveStatus
};
