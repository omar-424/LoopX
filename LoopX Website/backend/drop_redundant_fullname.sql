-- ============================================================
-- LoopX :: Drop redundant full_name from role tables
-- full_name belongs ONLY on users (single source of truth).
-- view_customer_profiles / view_concierge_profiles already
-- expose full_name via JOIN, so the API still returns it.
-- ============================================================

-- Run only the lines whose column actually exists.
-- (If a column doesn't exist, MySQL will error on that line — skip it.)

ALTER TABLE customers  DROP COLUMN full_name;
ALTER TABLE concierges DROP COLUMN full_name;

-- (Optional) If your views were created BEFORE the column existed,
-- they're already correct. If you altered them, recreate:
CREATE OR REPLACE VIEW view_customer_profiles AS
SELECT u.user_id, u.full_name, u.email, c.loyalty_tier, c.total_spent, u.phone
FROM users u
JOIN customers c ON u.user_id = c.user_id;

CREATE OR REPLACE VIEW view_concierge_profiles AS
SELECT u.user_id, u.full_name, u.email, u.phone, co.expertise_area, co.years_experience
FROM users u
JOIN concierges co ON u.user_id = co.user_id;
