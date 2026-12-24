const db = require("../config/db");

// Find user by email
const findUserByEmail = async (email) => {
    const sql = `
        SELECT id, name, email, password_hash, role
        FROM users
        WHERE email = ?
        LIMIT 1
    `;

    const [rows] = await db.execute(sql, [email]);

    return rows[0];
};

// Find user by ID
const findUserById = async (id) => {
    const sql = `
        SELECT id, name, email, role
        FROM users
        WHERE id = ?
        LIMIT 1
    `;

    const [rows] = await db.execute(sql, [id]);

    return rows[0];
};

module.exports = {
    findUserByEmail,
    findUserById
};