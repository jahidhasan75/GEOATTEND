const sessionModel = require("../models/sessionModel");
const attendanceModel = require("../models/attendanceModel");

async function mark(req, res, next) {
    try {
        const token =
            typeof req.body.token === "string"
                ? req.body.token.trim()
                : "";

        if (!/^[a-f0-9]{64}$/i.test(token)) {
            return res.status(400).json({
                success: false,
                message: "Invalid QR token"
            });
        }

        const session =
            await sessionModel.findActiveSessionByToken(token);

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "QR is invalid or the session is closed"
            });
        }

        try {
            await attendanceModel.markAttendance(
                session.id,
                req.user.id
            );
        } catch (error) {
            if (error.code === "ER_DUP_ENTRY") {
                return res.status(409).json({
                    success: false,
                    message: "Attendance already marked for this session"
                });
            }

            throw error;
        }

        return res.status(201).json({
            success: true,
            message: "Attendance marked successfully",
            attendance: {
                session_id: session.id,
                session_name: session.session_name
            }
        });
    } catch (error) {
        next(error);
    }
}

async function myHistory(req, res, next) {
    try {
        const attendance =
            await attendanceModel.listStudentAttendance(req.user.id);

        return res.status(200).json({
            success: true,
            attendance
        });
    } catch (error) {
        next(error);
    }
}

async function sessionList(req, res, next) {
    try {
        const sessionId = Number(req.params.sessionId);

        if (!Number.isSafeInteger(sessionId) || sessionId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid session ID"
            });
        }

        const session =
            await attendanceModel.findSessionOwnedByTeacher(
                sessionId,
                req.user.id
            );

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Session not found"
            });
        }

        const attendance =
            await attendanceModel.listSessionAttendance(
                sessionId,
                req.user.id
            );

        return res.status(200).json({
            success: true,
            attendance
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    mark,
    myHistory,
    sessionList
};
