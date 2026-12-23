const express = require("express");
const cors = require("cors");

const app = express();

app.use(
    cors({
        origin: process.env.CLIENT_ORIGIN
    })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "GeoAttend Backend is running successfully"
    });
});

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        project: "GeoAttend",
        status: "Running",
        timestamp: new Date().toISOString()
    });
});

module.exports = app;