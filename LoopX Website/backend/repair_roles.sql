-- ============================================================
-- LoopX :: Repair role tables + add concierge profile view
-- Run this once in phpMyAdmin (or `mysql` CLI) on the loopx DB.
-- ============================================================

-- 1) Remove orphaned role rows (whose user no longer exists)
DELETE FROM concierges WHERE user_id NOT IN (SELECT user_id FROM users);
DELETE FROM customers  WHERE user_id NOT IN (SELECT user_id FROM users);

-- 2) Back-fill missing customer rows for users marked as Customer
INSERT INTO customers (user_id, loyalty_tier, total_spent)
SELECT u.user_id, 'Silver', 0.00
FROM users u
LEFT JOIN customers c ON u.user_id = c.user_id
WHERE u.user_type = 'Customer' AND c.user_id IS NULL;

-- 3) Back-fill missing concierge rows for users marked as Concierge
INSERT INTO concierges (user_id, expertise_area, years_experience)
SELECT u.user_id, NULL, 0
FROM users u
LEFT JOIN concierges co ON u.user_id = co.user_id
WHERE u.user_type = 'Concierge' AND co.user_id IS NULL;

-- 4) Profile view that joins users + concierges
--    (mirrors the existing view_customer_profiles)
CREATE OR REPLACE VIEW view_concierge_profiles AS
SELECT u.user_id,
       u.full_name,
       u.email,
       u.phone,
       co.expertise_area,
       co.years_experience
FROM users u
JOIN concierges co ON u.user_id = co.user_id;
