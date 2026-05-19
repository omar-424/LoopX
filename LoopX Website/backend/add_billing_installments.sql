-- ============================================================
--  LoopX :: Extend orders with billing address & installment plan
--  Run inside your LoopX schema (USE loopx_db; if needed)
-- ============================================================

START TRANSACTION;

-- 1) Make sure payment_method exists (older builds added it manually)
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payment_method VARCHAR(40) NULL AFTER status;

-- 2) Billing address columns (captured from the Checkout form)
--    `street_address` is the street/villa/suite line; city/zip/country are separate.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS street_address  VARCHAR(255) NULL AFTER payment_method,
  ADD COLUMN IF NOT EXISTS billing_city    VARCHAR(100) NULL AFTER street_address,
  ADD COLUMN IF NOT EXISTS billing_zip     VARCHAR(20)  NULL AFTER billing_city,
  ADD COLUMN IF NOT EXISTS billing_country VARCHAR(100) NULL AFTER billing_zip;

-- 3) Installment plan columns
--    installment_plan_id : 'full' | '3m' | '6m' | '12m' | '24m'
--    installment_months  : 1, 3, 6, 12, 24
--    installment_monthly : monetary value charged each month
--    installment_interest: total interest applied on top of base subtotal
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS installment_plan_id  VARCHAR(10)    NULL AFTER billing_country,
  ADD COLUMN IF NOT EXISTS installment_months   TINYINT UNSIGNED NULL AFTER installment_plan_id,
  ADD COLUMN IF NOT EXISTS installment_monthly  DECIMAL(12,2)  NULL AFTER installment_months,
  ADD COLUMN IF NOT EXISTS installment_interest DECIMAL(12,2)  NULL AFTER installment_monthly;

-- 4) Sensible CHECK constraints (MySQL 8.0.16+)
ALTER TABLE orders
  ADD CONSTRAINT chk_orders_installment_months
    CHECK (installment_months IS NULL OR installment_months IN (1, 3, 6, 12, 24)),
  ADD CONSTRAINT chk_orders_installment_plan_id
    CHECK (installment_plan_id IS NULL OR installment_plan_id IN ('full','3m','6m','12m','24m'));

COMMIT;

-- 5) Verify
SHOW COLUMNS FROM orders;
