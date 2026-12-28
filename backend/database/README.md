# GeoAttend database handoff
MySQL/MariaDB (XAMPP). Schema reconstructed from the backend queries and known database structure, not an exact live database export. Verify against SHOW CREATE TABLE users, sessions, attendance before replacing any existing schema. No live data or credentials included. SQL has not been executed in this environment.

Fresh database: import schema.sql in phpMyAdmin. It already includes geofencing; do not run migration afterward. Existing database: back up first, inspect SHOW COLUMNS FROM sessions; run migrations/001_add_geofencing.sql only if all three columns are absent. Do not run if partially migrated. Never drop existing tables.

Accounts: create local teacher/student accounts with bcrypt password hashes (not plaintext), using the existing backend seed workflow. No account records are included.

Git: from repository root, coordinate with backend owner and create a database branch from the agreed backend base (example: git switch -c database). Copy only the database files into backend/database (or database/ if repository root is already backend). Review git diff and stage only the intended files. Commit and push your database branch, then open a pull request. Do not overwrite existing schema without comparison. Do not commit .env, SQL dumps containing user data, or credentials.
