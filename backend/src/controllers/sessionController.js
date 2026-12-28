
const crypto = require("crypto");
const QRCode = require("qrcode");
const sessionModel = require("../models/sessionModel");

const {
    isValidLocation
} = require("../utils/geofence");

async function create(req, res, next) {
    try {
        const sessionName =
            typeof req.body.session_name === "string"
                ? req.body.session_name.trim()
                : "";

        const {
            latitude,
            longitude,
            accuracy
        } = req.body;

        const radiusMeters = 100;

        if (!sessionName || sessionName.length > 150) {
            return res.status(400).json({
                success: false,
                message: "Valid session name is required"
            });
        }

        if (!isValidLocation(latitude, longitude)) {
            return res.status(400).json({
                success: false,
                message: "Valid teacher GPS location is required"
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

        const qrToken = crypto
            .randomBytes(32)
            .toString("hex");

        const id = await sessionModel.createSession(
            req.user.id,
            sessionName,
            qrToken,
            latitude,
            longitude,
            radiusMeters
        );

        return res.status(201).json({
            success: true,
            message: "Session created successfully",
            session: {
                id,
                session_name: sessionName,
                status: "active",
                radius_meters: radiusMeters
            }
        });

    } catch (error) {
        next(error);
    }
}

async function mine(req, res, next) {
    try {
        const sessions =
            await sessionModel.listTeacherSessions(
                req.user.id
            );

        return res.status(200).json({
            success: true,
            sessions
        });

    } catch (error) {
        next(error);
    }
}

async function active(req, res, next) {
    try {
        const sessions =
            await sessionModel.listActiveSessions();

        return res.status(200).json({
            success: true,
            sessions
        });

    } catch (error) {
        next(error);
    }
}

async function qr(req, res, next) {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid session ID"
            });
        }

        const session =
            await sessionModel.findSessionById(id);

        if (
            !session ||
            String(session.teacher_id) !== String(req.user.id)
        ) {
            return res.status(404).json({
                success: false,
                message: "Session not found"
            });
        }

        if (session.status !== "active") {
            return res.status(409).json({
                success: false,
                message: "This session is closed"
            });
        }

        if (
            session.latitude == null ||
            session.longitude == null
        ) {
            return res.status(409).json({
                success: false,
                message: "This old session has no GPS location. Close it and create a new session."
            });
        }

        const qrPayload = JSON.stringify({
            type: "geoattend-session",
            token: session.qr_token
        });

        const qrImage = await QRCode.toDataURL(
            qrPayload,
            {
                errorCorrectionLevel: "M",
                margin: 4,
                width: 600
            }
        );

        return res.status(200).json({
            success: true,
            session: {
                id: session.id,
                session_name: session.session_name,
                status: session.status,
                started_at: session.started_at,
                radius_meters: session.radius_meters
            },
            qr_image: qrImage
        });

    } catch (error) {
        next(error);
    }
}

async function close(req, res, next) {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid session ID"
            });
        }

        const changed =
            await sessionModel.closeSession(
                id,
                req.user.id
            );

        if (!changed) {
            return res.status(404).json({
                success: false,
                message: "Active session not found for this teacher"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Session closed"
        });

    } catch (error) {
        next(error);
    }
}

async function verifyQr(req, res, next) {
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
            await sessionModel.findActiveSessionByToken(
                token
            );

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "QR is invalid or the session is closed"
            });
        }

        if (
            session.latitude == null ||
            session.longitude == null
        ) {
            return res.status(409).json({
                success: false,
                message: "Session GPS location is unavailable"
            });
        }

        return res.status(200).json({
            success: true,
            session: {
                id: session.id,
                session_name: session.session_name,
                started_at: session.started_at,
                teacher_name: session.teacher_name,
                status: session.status,
                radius_meters: session.radius_meters
            }
        });

    } catch (error) {
        next(error);
    }
}

module.exports = {
    create,
    mine,
    active,
    qr,
    close,
    verifyQr
};
