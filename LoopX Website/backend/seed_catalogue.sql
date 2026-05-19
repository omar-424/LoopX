-- ============================================================
--  LoopX :: Renumber the catalogue + seed watch_specs
--
--  Before: brand_id = 100, watch_id = 101..108  (out of sequence)
--  After : brand_id = 6,   watch_id = 10..17    (contiguous w/ existing data)
--
--  Also seeds watch_specs for every catalogue piece so the
--  product detail can later read movement / case / crystal etc.
--
--  Idempotent: safe to re-run.
-- ============================================================

START TRANSACTION;

-- 0) Wipe the old seeded rows if they exist (cascades to watch_specs/order_items via FKs)
DELETE FROM watches WHERE watch_id BETWEEN 101 AND 108;
DELETE FROM brands  WHERE brand_id = 100;

-- 1) House brand at brand_id = 6 ------------------------------------
INSERT INTO brands (brand_id, brand_name, country_origin)
VALUES (6, 'LoopX Atelier', 'Switzerland')
ON DUPLICATE KEY UPDATE
  brand_name     = VALUES(brand_name),
  country_origin = VALUES(country_origin);

-- 2) Catalogue watches at watch_id = 10..17 -------------------------
INSERT INTO watches
  (watch_id, brand_id, model_name,            reference_number, price,    watch_condition, stock_count)
VALUES
  (10, 6, 'Aurum Edition',         'LX-AUR-001', 142000.00, 'New', 1),
  (11, 6, 'Argent Legacy',         'LX-ARG-002', 128500.00, 'New', 1),
  (12, 6, 'Leon Sport',            'LX-LEO-003',  86000.00, 'New', 1),
  (13, 6, 'Mirage Bleu',           'LX-MIR-004',  74200.00, 'New', 1),
  (14, 6, 'Velocity Chronograph',  'LX-VEL-005',  98000.00, 'New', 1),
  (15, 6, 'Notorious Edition',     'LX-NOT-006', 210000.00, 'New', 1),
  (16, 6, 'Obsidian Noir',         'LX-OBS-007',  92500.00, 'New', 1),
  (17, 6, 'Chronos Infinity',      'LX-CHR-008', 165000.00, 'New', 1)
ON DUPLICATE KEY UPDATE
  brand_id         = VALUES(brand_id),
  model_name       = VALUES(model_name),
  reference_number = VALUES(reference_number),
  price            = VALUES(price),
  watch_condition  = VALUES(watch_condition),
  stock_count      = VALUES(stock_count);

-- 3) Specifications for every catalogue watch -----------------------
--    Mirrors the material / character described in the front-end card.
--    Crystal types are mixed (Sapphire / Mineral / Hesalite) for variety.
INSERT INTO watch_specs
  (watch_id, movement,    case_material,             water_resistance_m, crystal_type)
VALUES
  (10, 'Automatic', '18k Rose Gold',           100, 'Sapphire'),
  (11, 'Automatic', 'Brushed Platinum',         50, 'Mineral'),
  (12, 'Automatic', 'Forged Carbon',           300, 'Sapphire'),
  (13, 'Automatic', 'Stainless Steel',         100, 'Hesalite'),
  (14, 'Automatic', 'Titanium / Ceramic',      200, 'Sapphire'),
  (15, 'Automatic', '24k Gold / Obsidian',      50, 'Mineral'),
  (16, 'Manual',    'Blackened Titanium',      100, 'Hesalite'),
  (17, 'Automatic', 'Sapphire / Platinum',      50, 'Sapphire')
ON DUPLICATE KEY UPDATE
  movement           = VALUES(movement),
  case_material      = VALUES(case_material),
  water_resistance_m = VALUES(water_resistance_m),
  crystal_type       = VALUES(crystal_type);

COMMIT;

-- 4) Verify ---------------------------------------------------------
SELECT b.brand_id, b.brand_name, w.watch_id, w.model_name, w.price,
       s.movement, s.case_material, s.water_resistance_m, s.crystal_type
FROM   watches w
JOIN   brands  b ON b.brand_id = w.brand_id
LEFT JOIN watch_specs s ON s.watch_id = w.watch_id
WHERE  b.brand_id = 6
ORDER  BY w.watch_id;
