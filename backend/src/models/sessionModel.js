const db = require("../config/db");

async function createSession(teacherId, sessionName, qrToken) {
    const [result] = await db.execute(
        `INSERT INTO sessions
            (teacher_id, session_name, qr_token, status)
         VALUES (?, ?, ?, 'active')`,
        [teacherId, sessionName, qrToken]
    );

    return result.insertId;
}

async function findSessionById(sessionId) {
    const [rows] = await db.execute(
        `SELECT id, teacher_id, session_name, qr_token, status, started_at
         FROM sessions
         WHERE id = ?
         LIMIT 1`,
        [sessionId]
    );

    return rows[0];
}

async function listTeacherSessions(teacherId) {
    const [rows] = await db.execute(
        `SELECT s.id, s.session_name, s.status, s.started_at,
                COUNT(a.id) AS present_count
         FROM sessions AS s
         LEFT JOIN attendance AS a ON a.session_id = s.id
         WHERE s.teacher_id = ?
         GROUP BY s.id, s.session_name, s.status, s.started_at
         ORDER BY s.started_at DESC`,
        [teacherId]
    );

    return rows;
}

async function listActiveSessions() {
    const [rows] = await db.execute(
        `SELECT id, session_name, started_at
         FROM sessions
         WHERE status = 'active'
         ORDER BY started_at DESC`
    );

    return rows;
}

async function closeSession(sessionId, teacherId) {
    const [result] = await db.execute(
        `UPDATE sessions
         SET status = 'closed'
         WHERE id = ? AND teacher_id = ? AND status = 'active'`,
        [sessionId, teacherId]
    );

    return result.affectedRows;
}

async function findActiveSessionByToken(qrToken) {
    const [rows] = await db.execute(
        `SELECT id, session_name, started_at
         FROM sessions
         WHERE qr_token = ? AND status = 'active'
         LIMIT 1`,
        [qrToken]
    );

    return rows[0];
}

module.exports = {
    createSession,
    findSessionById,
    listTeacherSessions,
    listActiveSessions,
    closeSession,
    findActiveSessionByToken
};