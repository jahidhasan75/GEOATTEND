
const db = require("../config/db");

async function createSession(
    teacherId,
    sessionName,
    qrToken,
    latitude,
    longitude,
    radiusMeters = 100
) {
    const [result] = await db.execute(
        `INSERT INTO sessions
        (
            teacher_id,
            session_name,
            qr_token,
            status,
            latitude,
            longitude,
            radius_meters
        )
        VALUES (?, ?, ?, 'active', ?, ?, ?)`,
        [
            teacherId,
            sessionName,
            qrToken,
            latitude,
            longitude,
            radiusMeters
        ]
    );

    return result.insertId;
}

async function findSessionById(sessionId) {
    const [rows] = await db.execute(
        `SELECT
            s.id,
            s.teacher_id,
            s.session_name,
            s.qr_token,
            s.status,
            s.started_at,
            s.latitude,
            s.longitude,
            s.radius_meters,
            u.name AS teacher_name
        FROM sessions AS s
        INNER JOIN users AS u
            ON u.id = s.teacher_id
        WHERE s.id = ?
        LIMIT 1`,
        [sessionId]
    );

    return rows[0];
}

async function listTeacherSessions(teacherId) {
    const [rows] = await db.execute(
        `SELECT
            s.id,
            s.session_name,
            s.status,
            s.started_at,
            s.radius_meters,
            COUNT(a.id) AS present_count
        FROM sessions AS s
        LEFT JOIN attendance AS a
            ON a.session_id = s.id
        WHERE s.teacher_id = ?
        GROUP BY
            s.id,
            s.session_name,
            s.status,
            s.started_at,
            s.radius_meters
        ORDER BY s.started_at DESC`,
        [teacherId]
    );

    return rows;
}

async function listActiveSessions() {
    const [rows] = await db.execute(
        `SELECT
            s.id,
            s.session_name,
            s.started_at,
            s.status,
            s.radius_meters,
            u.name AS teacher_name
        FROM sessions AS s
        INNER JOIN users AS u
            ON u.id = s.teacher_id
        WHERE s.status = 'active'
            AND s.latitude IS NOT NULL
            AND s.longitude IS NOT NULL
        ORDER BY s.started_at DESC`
    );

    return rows;
}

async function closeSession(sessionId, teacherId) {
    const [result] = await db.execute(
        `UPDATE sessions
        SET status = 'closed'
        WHERE id = ?
            AND teacher_id = ?
            AND status = 'active'`,
        [sessionId, teacherId]
    );

    return result.affectedRows;
}

async function findActiveSessionByToken(qrToken) {
    const [rows] = await db.execute(
        `SELECT
            s.id,
            s.session_name,
            s.started_at,
            s.status,
            s.latitude,
            s.longitude,
            s.radius_meters,
            u.name AS teacher_name
        FROM sessions AS s
        INNER JOIN users AS u
            ON u.id = s.teacher_id
        WHERE s.qr_token = ?
            AND s.status = 'active'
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
