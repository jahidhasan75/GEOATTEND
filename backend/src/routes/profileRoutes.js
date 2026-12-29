const express = require("express");
const bcrypt = require("bcrypt");
const rateLimitModule = require("express-rate-limit");
const { protect } = require("../middleware/authMiddleware");
const db = require("../config/db");

const rateLimit =
    rateLimitModule.rateLimit || rateLimitModule;

const router = express.Router();

router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

router.use(protect);

async function getProfile(id) {

    const [rows] = await db.execute(
        "SELECT id, name, email, role FROM users WHERE id = ? LIMIT 1",
        [id]
    );

    return rows[0] || null;
}

router.get("/", async (req, res, next) => {

    try {

        const user = await getProfile(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found."
            });
        }

        res.json({
            success: true,
            user
        });

    } catch (error) {
        next(error);
    }
});

router.patch("/", async (req, res, next) => {

    const name =
        typeof req.body?.name === "string"
        ? req.body.name.trim()
        : "";

    if (!name || name.length > 100) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid full name (max 100 characters)."
        });
    }

    try {

        await db.execute(
            "UPDATE users SET name = ? WHERE id = ?",
            [name, req.user.id]
        );

        const user = await getProfile(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found."
            });
        }

        res.json({
            success: true,
            user,
            message: "Profile updated successfully."
        });

    } catch (error) {
        next(error);
    }
});

const passwordLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,

    keyGenerator: req =>
        "profile-" + String(req.user.id),

    message: {
        success: false,
        message: "Too many password change attempts. Please try again later."
    }
});

router.patch("/password", passwordLimiter, async (req, res, next) => {

    const {
        currentPassword,
        newPassword
    } = req.body || {};

    if (
        typeof currentPassword !== "string" ||
        !currentPassword ||
        Buffer.byteLength(currentPassword, "utf8") > 72
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter your current password."
        });
    }

    if (
        typeof newPassword !== "string" ||
        newPassword.length < 8 ||
        Buffer.byteLength(newPassword, "utf8") > 72
    ) {
        return res.status(400).json({
            success: false,
            message: "New password must contain at least 8 characters and at most 72 bytes."
        });
    }

    if (currentPassword === newPassword) {
        return res.status(400).json({
            success: false,
            message: "Choose a different new password."
        });
    }

    try {

        const [rows] = await db.execute(
            "SELECT password_hash FROM users WHERE id = ? LIMIT 1",
            [req.user.id]
        );

        if (!rows.length) {
            return res.status(404).json({
                success: false,
                message: "Account not found."
            });
        }

        const previousHash = rows[0].password_hash;

        if (!await bcrypt.compare(
            currentPassword,
            previousHash
        )) {
            return res.status(403).json({
                success: false,
                message: "Current password is incorrect."
            });
        }

        const newHash =
            await bcrypt.hash(newPassword, 12);

        const [result] = await db.execute(
            "UPDATE users SET password_hash = ? WHERE id = ? AND password_hash = ?",
            [
                newHash,
                req.user.id,
                previousHash
            ]
        );

        if (result.affectedRows !== 1) {
            return res.status(409).json({
                success: false,
                message: "Password was changed recently. Please try again."
            });
        }

        res.json({
            success: true,
            message: "Password changed successfully."
        });

    } catch (error) {
        next(error);
    }
});

module.exports = router;
