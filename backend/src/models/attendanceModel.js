
const db = require("../config/db");

async function markAttendance(sessionId, studentId) {
    const [result] = await db.execute(
        `INSERT INTO attendance
            (session_id, student_id)
         SELECT id, ?
         FROM sessions
         WHERE id = ?
           AND status = 'active'`,
        [studentId, sessionId]
    );

    if (result.affectedRows === 0) {
        const error = new Error("Session is closed");
        error.code = "SESSION_CLOSED";
        throw error;
    }

    return result.insertId;
}

async function listStudentAttendance(studentId) {
    const [rows] = await db.execute(
        `SELECT
            a.id,
            a.session_id,
            a.student_id,
            a.marked_at,
            s.session_name,
            s.started_at,
            s.status,
            u.name AS teacher_name
        FROM attendance AS a
        INNER JOIN sessions AS s
            ON s.id = a.session_id
        INNER JOIN users AS u
            ON u.id = s.teacher_id
        WHERE a.student_id = ?
        ORDER BY a.marked_at DESC`,
        [studentId]
    );

    return rows;
}

async function findSessionOwnedByTeacher(
    sessionId,
    teacherId
) {
    const [rows] = await db.execute(
        `SELECT
            id,
            teacher_id,
            session_name,
            status,
            started_at
        FROM sessions
        WHERE id = ?
          AND teacher_id = ?
        LIMIT 1`,
        [sessionId, teacherId]
    );

    return rows[0];
}

async function listSessionAttendance(
    sessionId,
    teacherId
) {
    const [rows] = await db.execute(
        `SELECT
            a.id,
            a.session_id,
            a.student_id,
            u.name AS student_name,
            u.email AS student_email,
            a.marked_at
        FROM attendance AS a
        INNER JOIN users AS u
            ON u.id = a.student_id
        INNER JOIN sessions AS s
            ON s.id = a.session_id
        WHERE a.session_id = ?
          AND s.teacher_id = ?
        ORDER BY a.marked_at DESC`,
        [sessionId, teacherId]
    );

    return rows;
}

module.exports = {
    markAttendance,
    listStudentAttendance,
    findSessionOwnedByTeacher,
    listSessionAttendance
};
