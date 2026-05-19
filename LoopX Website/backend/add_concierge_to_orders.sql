-- ============================================================
-- LoopX — Track which concierge reviewed each order.
-- ============================================================

ALTER TABLE orders
  ADD COLUMN concierge_id INT NULL AFTER customer_id,
  ADD CONSTRAINT fk_orders_concierge
    FOREIGN KEY (concierge_id) REFERENCES concierges(user_id)
    ON DELETE SET NULL;

-- Verify
DESCRIBE orders;
