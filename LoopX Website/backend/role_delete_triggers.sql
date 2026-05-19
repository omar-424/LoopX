-- ============================================================
-- LoopX :: Bidirectional cascade between users <-> role tables
-- ============================================================
-- Forward direction (users -> customers / concierges) is already
-- handled by ON DELETE CASCADE on the FKs in the schema.
--
-- These triggers add the reverse direction:
--   DELETE FROM customers   -> also DELETE the matching users row
--   DELETE FROM concierges  -> also DELETE the matching users row
-- The follow-up DELETE on users will then cascade back, but the
-- row in this table is already gone so nothing else happens.
-- ============================================================

DROP TRIGGER IF EXISTS trg_customers_after_delete;
DROP TRIGGER IF EXISTS trg_concierges_after_delete;

DELIMITER $$

CREATE TRIGGER trg_customers_after_delete
AFTER DELETE ON customers
FOR EACH ROW
BEGIN
  DELETE FROM users WHERE user_id = OLD.user_id;
END$$

CREATE TRIGGER trg_concierges_after_delete
AFTER DELETE ON concierges
FOR EACH ROW
BEGIN
  DELETE FROM users WHERE user_id = OLD.user_id;
END$$

DELIMITER ;
