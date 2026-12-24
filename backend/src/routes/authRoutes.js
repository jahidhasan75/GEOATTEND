const express = require("express");

const { body } = require("express-validator");
const { rateLimit } = require("express-rate-limit");

const {
    login,
    getMe
} = require("../controllers/authController");

const {
    protect
} = require("../middleware/authMiddleware");

const router = express.Router();

// Login attempt limiter
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,

    message: {
        success: false,
        message: "Too many login attempts. Try again later."
    }
});

// POST /api/auth/login
router.post(
    "/login",

    loginLimiter,

    [
        body("email")
            .isString()
            .withMessage("Email is required")
            .bail()
            .trim()
            .isEmail()
            .withMessage("Enter a valid email address")
            .isLength({ max: 150 })
            .withMessage("Email is too long"),

        body("password")
            .isString()
            .withMessage("Password is required")
            .bail()
            .notEmpty()
            .withMessage("Password is required")
            .bail()
            .custom(value => Buffer.byteLength(value) <= 72)
            .withMessage("Password is too long"),

        body("role")
            .isString()
            .withMessage("Role is required")
            .bail()
            .isIn(["teacher", "student"])
            .withMessage("Select Teacher or Student")
    ],

    login
);

// GET /api/auth/me
router.get("/me", protect, getMe);

module.exports = router;