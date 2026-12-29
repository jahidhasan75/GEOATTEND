const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const sessionRoutes = require("./routes/sessionRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");

const app = express();

// CORS
app.use(
    cors({
        origin: process.env.CLIENT_ORIGIN || "http://localhost:5173"
    })
);

// JSON ও form request পড়া
app.use(express.json({ limit: "10kb" }));
app.use(
    express.urlencoded({
        extended: true,
        limit: "10kb"
    })
);

// Home
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "GeoAttend Backend is running successfully"
    });
});

// Health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        project: "GeoAttend",
        status: "Running",
        timestamp: new Date().toISOString()
    });
});

// Authentication APIs
// GEOATTEND_REGISTER_V1
app.use("/api/auth/register", require("./routes/registerRoutes"));

// GEOATTEND_PROFILE_V1
app.use("/api/profile", require("./routes/profileRoutes"));

app.use(
    "/api/auth",
    (req, res, next) => {
        res.set("Cache-Control", "no-store");
        next();
    },
    authRoutes
);

// Teacher ও Student Session APIs
app.use("/api/sessions", sessionRoutes);

// Attendance APIs
app.use("/api/attendance", attendanceRoutes);

// অচেনা Route
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `API route not found: ${req.method} ${req.originalUrl}`
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error("Server Error:", err.message);

    if (err.status === 400 || err.status === 413) {
        return res.status(err.status).json({
            success: false,
            message: "Invalid request body"
        });
    }

    return res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

module.exports = app;