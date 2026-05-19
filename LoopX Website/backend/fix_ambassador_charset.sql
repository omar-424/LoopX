-- Repair charset on ambassadors and fix the corrupted "Suárez" row.
-- Run once against your MySQL database.

ALTER TABLE ambassadors
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

UPDATE ambassadors
SET name = 'Luis Suárez'
WHERE image_filename = 'Suarez.jpg';
