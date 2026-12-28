-- Fresh installation only. Existing installations should use migrations.
CREATE DATABASE IF NOT EXISTS geoattend CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE geoattend;
CREATE TABLE IF NOT EXISTS users (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(150) NOT NULL,
 email VARCHAR(255) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL,
 role ENUM('teacher','student') NOT NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS sessions (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 teacher_id INT UNSIGNED NOT NULL,
 session_name VARCHAR(150) NOT NULL,
 qr_token CHAR(64) NOT NULL UNIQUE,
 status ENUM('active','closed') NOT NULL DEFAULT 'active',
 started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 latitude DECIMAL(10,7) NULL,
 longitude DECIMAL(10,7) NULL,
 radius_meters INT UNSIGNED NOT NULL DEFAULT 100,
 FOREIGN KEY (teacher_id) REFERENCES users(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS attendance (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 session_id INT UNSIGNED NOT NULL,
 student_id INT UNSIGNED NOT NULL,
 marked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_session_student (session_id,student_id),
 FOREIGN KEY (session_id) REFERENCES sessions(id),
 FOREIGN KEY (student_id) REFERENCES users(id)
) ENGINE=InnoDB;
