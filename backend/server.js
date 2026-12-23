require("dotenv").config();

const app = require("./src/app");
const db = require("./src/config/db");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        // Check database connection and users table
        await db.query(
            "SELECT id, name, email, password_hash, role FROM users LIMIT 0"
        );

        console.log("================================");
        console.log("MySQL Database Connected Successfully");
        console.log(`Database: ${process.env.DB_NAME}`);

        // Start Express server
        app.listen(PORT, "127.0.0.1", () => {
            console.log("GeoAttend Backend Server");
            console.log(`Server running on http://127.0.0.1:${PORT}`);
            console.log(`Environment: ${process.env.NODE_ENV}`);
            console.log("================================");
        });

    } catch (error) {
        console.error("Database Connection Failed");
        console.error("Error:", error.message);

        await db.end();
        process.exitCode = 1;
    }
};

startServer();