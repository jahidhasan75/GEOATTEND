-- Run only on legacy sessions table without these three columns.
USE geoattend;
ALTER TABLE sessions
 ADD COLUMN latitude DECIMAL(10,7) NULL,
 ADD COLUMN longitude DECIMAL(10,7) NULL,
 ADD COLUMN radius_meters INT UNSIGNED NOT NULL DEFAULT 100;
