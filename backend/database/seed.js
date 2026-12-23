require("dotenv").config();

const bcrypt = require("bcrypt");
const crypto = require("crypto");
const db = require("../src/config/db");

const users = [
    {
        name: "Demo Teacher",
        email: "teacher@geoattend.com",
        role: "teacher"
    },
    {
        name: "Demo Student",
        email: "student@geoattend.com",
        role: "student"
    }
];

const seedUsers = async () => {
    try {
        console.log("================================");
        console.log("GeoAttend User Creation Started");
        console.log("================================");

        for (const user of users) {

            // Check existing user
            const [existingUser] = await db.execute(
                "SELECT id FROM users WHERE email = ?",
                [user.email]
            );

            if (existingUser.length > 0) {
                console.log(`${user.email} already exists`);
                continue;
            }

            // Generate random demo password
            const password = crypto.randomBytes(12).toString("hex");

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 12);

            // Insert user
            const sql = `
                INSERT INTO users
                (name, email, password_hash, role)
                VALUES (?, ?, ?, ?)
            `;

            await db.execute(sql, [
                user.name,
                user.email,
                hashedPassword,
                user.role
            ]);

            console.log("--------------------------------");
            console.log("Account Created Successfully");
            console.log(`Name: ${user.name}`);
            console.log(`Email: ${user.email}`);
            console.log(`Password: ${password}`);
            console.log(`Role: ${user.role}`);
        }

        console.log("================================");
        console.log("User Creation Completed");
        console.log("================================");

    } catch (error) {
        console.error("User Creation Failed");
        console.error(error.message);
        process.exitCode = 1;

    } finally {
        await db.end();
    }
};

seedUsers();