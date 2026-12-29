require("dotenv").config();

const app = require("./src/app");
const db = require("./src/config/db");
const { expireSessions } = require("./src/models/sessionModel");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        // Validate JWT configuration
        if (
            !process.env.JWT_SECRET ||
            process.env.JWT_SECRET.length < 64
        ) {
            throw new Error(
                "JWT_SECRET is missing or too short"
            );
        }

        // Check database
        await db.query(
            "SELECT id, name, email, password_hash, role FROM users LIMIT 0"
        );

        // Catch up on sessions that expired while the server was offline.
        await expireSessions();

        let expiring = false;
        setInterval(async () => {
            if (expiring) return;
            expiring = true;
            try {
                await expireSessions();
            } catch (error) {
                console.error("Session expiry check failed:", error.message);
            } finally {
                expiring = false;
            }
        }, 5000).unref();

        console.log("================================");
        console.log("MySQL Database Connected Successfully");
        console.log(`Database: ${process.env.DB_NAME}`);
        console.log("JWT Configuration Successful");

        app.listen(PORT, "127.0.0.1", () => {
            console.log("GeoAttend Backend Server");
            console.log(`Server running on http://127.0.0.1:${PORT}`);
            console.log(`Environment: ${process.env.NODE_ENV}`);
            console.log("================================");
        });

    } catch (error) {
        console.error("Server Startup Failed");
        console.error("Error:", error.message);

        await db.end();

        process.exitCode = 1;
    }
};

startServer();
