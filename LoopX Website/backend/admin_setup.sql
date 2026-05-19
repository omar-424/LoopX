-- ============================================================
-- LoopX — Admin role setup
-- Run once to enable Admin user_type and seed a default admin.
-- ============================================================

-- 1) Make sure the users.user_type ENUM accepts 'Admin'.
--    (Safe to re-run: it just rewrites the column definition.)
ALTER TABLE users
  MODIFY COLUMN user_type ENUM('Customer', 'Concierge', 'Admin') NOT NULL DEFAULT 'Customer';

-- 2) Seed a default admin account if one doesn't exist yet.
--    Email:    admin@loopx.com
--    Password: admin123   (change after first sign-in)
INSERT INTO users (full_name, email, phone, user_type, password)
SELECT 'LoopX Admin', 'admin@loopx.com', NULL, 'Admin', 'admin123'
WHERE NOT EXISTS (
  SELECT 1 FROM users WHERE user_type = 'Admin'
);

-- Verify
SELECT user_id, full_name, email, user_type FROM users WHERE user_type = 'Admin';
