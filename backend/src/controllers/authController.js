const bcrypt = require("bcrypt");
const crypto = require("crypto");
const { validationResult } = require("express-validator");

const {
    findUserByEmail
} = require("../models/userModel");

const generateToken = require("../utils/generateToken");

const dummyHash = bcrypt.hashSync(
    crypto.randomBytes(32).toString("hex"),
    12
);

// Teacher and Student Login
const login = async (req, res) => {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: errors.array()[0].msg
            });
        }

        const { email, password, role } = req.body;

        // Find account
        const user = await findUserByEmail(
            email.trim().toLowerCase()
        );

        // Verify password
        const isPasswordValid = await bcrypt.compare(
            password,
            user ? user.password_hash : dummyHash
        );

        // Validate user and role
        if (!user || !isPasswordValid || user.role !== role) {
            return res.status(401).json({
                success: false,
                message: "Invalid email, password or role"
            });
        }

        // Generate JWT token
        const token = generateToken(user);

        // Login successful
        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// Get logged-in user information
const getMe = async (req, res) => {
    return res.status(200).json({
        success: true,
        message: "User information retrieved successfully",
        user: req.user
    });
};

module.exports = {
    login,
    getMe
};