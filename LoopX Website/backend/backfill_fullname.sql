-- ============================================================
-- LoopX :: Back-fill denormalized full_name in role tables
-- Run once after adding the full_name column to customers/concierges.
-- ============================================================

-- Ensure the column exists (no-op if already present)
-- ALTER TABLE customers  ADD COLUMN full_name VARCHAR(150);
-- ALTER TABLE concierges ADD COLUMN full_name VARCHAR(150);

UPDATE customers c
JOIN users u ON u.user_id = c.user_id
SET c.full_name = u.full_name
WHERE c.full_name IS NULL OR c.full_name <> u.full_name;

UPDATE concierges co
JOIN users u ON u.user_id = co.user_id
SET co.full_name = u.full_name
WHERE co.full_name IS NULL OR co.full_name <> u.full_name;
