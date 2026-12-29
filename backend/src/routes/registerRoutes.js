const express = require("express");
const bcrypt = require("bcrypt");
const rateLimitModule = require("express-rate-limit");
const db = require("../config/db");

const rateLimit = rateLimitModule.rateLimit || rateLimitModule;
const router = express.Router();

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many registration attempts. Try again later."
    }
});

router.post("/", limiter, async (req, res) => {

    res.set("Cache-Control", "no-store");

    const body = req.body || {};

    const name =
        typeof body.name === "string"
        ? body.name.trim()
        : "";

    const email =
        typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password = body.password;
    const role = body.role;

    if (!name || name.length > 100) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid full name."
        });
    }

    if (
        email.length > 150 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid email address."
        });
    }

    if (
        typeof password !== "string" ||
        password.length < 8 ||
        Buffer.byteLength(password, "utf8") > 72
    ) {
        return res.status(400).json({
            success: false,
            message: "Password must contain at least 8 characters and at most 72 bytes."
        });
    }

    if (role !== "teacher" && role !== "student") {
        return res.status(400).json({
            success: false,
            message: "Invalid account role."
        });
    }

    if (role === "teacher" && process.env.NODE_ENV !== "development") {
        return res.status(403).json({ success: false, message: "Teacher accounts must be created by an administrator in production." });
    }

    try {

        const [existing] = await db.execute(
            "SELECT id FROM users WHERE email = ? LIMIT 1",
            [email]
        );

        if (existing.length) {
            return res.status(409).json({
                success: false,
                message: "An account already exists for this email."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await db.execute(
            "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
            [name, email, passwordHash, role]
        );

        return res.status(201).json({
            success: true,
            message: "Account created successfully. Please log in."
        });

    } catch (error) {

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "An account already exists for this email."
            });
        }

        console.error("Registration failed:", error.code || "unknown");

        return res.status(500).json({
            success: false,
            message: "Could not create account. Please try again."
        });
    }
});

module.exports = router;
