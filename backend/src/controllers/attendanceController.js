
const sessionModel = require("../models/sessionModel");
const attendanceModel = require("../models/attendanceModel");

const {
    isValidLocation,
    calculateDistance
} = require("../utils/geofence");

async function mark(req, res, next) {
    try {
        const token =
            typeof req.body.token === "string"
                ? req.body.token.trim()
                : "";

        const {
            latitude,
            longitude,
            accuracy
        } = req.body;

        if (!/^[a-f0-9]{64}$/i.test(token)) {
            return res.status(400).json({
                success: false,
                message: "Invalid QR token"
            });
        }

        const session =
            await sessionModel.findActiveSessionByToken(
                token
            );

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "QR is invalid or the session is closed"
            });
        }

        if (!isValidLocation(latitude, longitude)) {
            return res.status(400).json({
                success: false,
                message: "Valid student GPS location is required"
            });
        }

        if (
            !Number.isFinite(accuracy) ||
            accuracy < 0 ||
            accuracy > 50
        ) {
            return res.status(400).json({
                success: false,
                message: "GPS accuracy is too low. Please try again."
            });
        }

        if (
            session.latitude == null ||
            session.longitude == null
        ) {
            return res.status(409).json({
                success: false,
                message: "Teacher GPS location is unavailable"
            });
        }

        const teacherLatitude =
            Number(session.latitude);

        const teacherLongitude =
            Number(session.longitude);

        const radius =
            Number(session.radius_meters);

        if (
            !isValidLocation(
                teacherLatitude,
                teacherLongitude
            ) ||
            !Number.isFinite(radius) ||
            radius <= 0
        ) {
            return res.status(409).json({
                success: false,
                message: "Invalid session geofence"
            });
        }

        const distance = calculateDistance(
            teacherLatitude,
            teacherLongitude,
            latitude,
            longitude
        );

        if (distance > radius) {
            return res.status(403).json({
                success: false,
                code: "OUTSIDE_GEOFENCE",
                message: `You are outside the allowed attendance area. Distance: ${Math.round(distance)} meters. Allowed: ${radius} meters.`,
                distance_meters: Math.round(distance),
                allowed_radius: radius
            });
        }

        try {
            await attendanceModel.markAttendance(
                session.id,
                req.user.id
            );

        } catch (error) {

            // Prevent attendance after session closes
            if (error.code === "SESSION_CLOSED") {
                return res.status(409).json({
                    success: false,
                    code: "SESSION_CLOSED",
                    message: "This session is closed"
                });
            }

            // Prevent duplicate attendance
            if (error.code === "ER_DUP_ENTRY") {
                return res.status(409).json({
                    success: false,
                    code: "DUPLICATE_ATTENDANCE",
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
                session_name: session.session_name,
                distance_meters: Math.round(distance)
            }
        });

    } catch (error) {
        next(error);
    }
}

async function myHistory(req, res, next) {
    try {
        const attendance =
            await attendanceModel.listStudentAttendance(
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

async function sessionList(req, res, next) {
    try {
        const sessionId =
            Number(req.params.sessionId);

        if (
            !Number.isSafeInteger(sessionId) ||
            sessionId < 1
        ) {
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
