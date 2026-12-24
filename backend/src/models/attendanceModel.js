const db = require("../config/db");

async function markAttendance(sessionId, studentId) {
    const [result] = await db.execute(
        `INSERT INTO attendance (session_id, student_id)
         VALUES (?, ?)`,
        [sessionId, studentId]
    );

    return result.insertId;
}

async function listStudentAttendance(studentId) {
    const [rows] = await db.execute(
        `SELECT
            a.id,
            a.session_id,
            s.session_name,
            a.marked_at
         FROM attendance AS a
         INNER JOIN sessions AS s ON s.id = a.session_id
         WHERE a.student_id = ?
         ORDER BY a.marked_at DESC`,
        [studentId]
    );

    return rows;
}

async function listSessionAttendance(sessionId, teacherId) {
    const [rows] = await db.execute(
        `SELECT
            a.id,
            a.student_id,
            u.name AS student_name,
            u.email AS student_email,
            a.marked_at
         FROM attendance AS a
         INNER JOIN users AS u ON u.id = a.student_id
         INNER JOIN sessions AS s ON s.id = a.session_id
         WHERE a.session_id = ? AND s.teacher_id = ?
         ORDER BY a.marked_at ASC`,
        [sessionId, teacherId]
    );

    return rows;
}

async function findSessionOwnedByTeacher(sessionId, teacherId) {
    const [rows] = await db.execute(
        `SELECT id
         FROM sessions
         WHERE id = ? AND teacher_id = ?
         LIMIT 1`,
        [sessionId, teacherId]
    );

    return rows[0];
}

module.exports = {
    markAttendance,
    listStudentAttendance,
    listSessionAttendance,
    findSessionOwnedByTeacher
};