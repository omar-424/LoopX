/*
 * schema.services.js — Admin-only schema mutation API.
 *
 * Lets the Admin dashboard add columns to a fixed allow-list of tables
 * (ALTER TABLE ... ADD COLUMN) and inspect the current column list.
 *
 * Security notes
 * --------------
 * - Both the table name and the column name are validated against strict
 *   allow-lists / regexes BEFORE going anywhere near a SQL string. Neither is
 *   parameterizable in mysql2, so they MUST be sanitized manually.
 * - The column type is mapped from a small enum to a literal SQL fragment.
 * - Existing/baseline columns can never be dropped through this endpoint.
 *   We maintain a server-side allow-list of "protected" columns per table;
 *   DROP COLUMN is rejected for any column in that list. Only admin-added
 *   ("extra") columns can be removed.
 */
const express = require('express');

// Tables the admin is allowed to extend. Anything else returns 400.
const ALLOWED_TABLES = new Set([
  'customers',
  'concierges',
  'orders',
  'watches',
  'watch_specs',
  'brands',
  'ambassadors',
]);

// Columns that are part of the application's baseline schema and must NEVER
// be dropped via the schema API. Mirrors the frontend's BASELINE_COLUMNS.
const PROTECTED_COLUMNS = {
  customers:   new Set(['user_id', 'full_name', 'email', 'phone', 'loyalty_tier', 'total_spent',
                        'password_hash', 'user_type', 'created_at']),
  concierges:  new Set(['user_id', 'full_name', 'email', 'phone', 'expertise_area', 'years_experience',
                        'password_hash', 'user_type', 'created_at']),
  orders:      new Set(['order_id', 'customer_id', 'concierge_id', 'order_date', 'total_amount',
                        'status', 'payment_method', 'street_address', 'billing_city', 'billing_zip',
                        'billing_country', 'installment_plan_id', 'installment_months',
                        'installment_monthly', 'installment_interest']),
  watches:     new Set(['watch_id', 'brand_id', 'model_name', 'reference_number', 'price',
                        'watch_condition', 'stock_count']),
  watch_specs: new Set(['watch_id', 'movement', 'case_material', 'water_resistance_m', 'crystal_type']),
  brands:      new Set(['brand_id', 'brand_name', 'country_origin']),
  ambassadors: new Set(['id', 'name', 'occupation', 'networth', 'image_filename', 'created_at']),
};

// Maps the friendly type the UI sends to the SQL fragment we splice in.
const TYPE_MAP = {
  text:    'VARCHAR(255) NULL',
  int:     'INT NULL',
  decimal: 'DECIMAL(12,2) NULL',
  date:    'DATE NULL',
  bool:    'TINYINT(1) NULL DEFAULT 0',
};

// MySQL identifier rules: letters/digits/underscore, must start with a letter
// or underscore, 1-64 chars. We intentionally forbid backticks/quotes.
const COLUMN_NAME_RE = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;

class SchemaController {
  constructor(db) {
    this.db = db;
    this.router = express.Router();
    this.router.get('/:table/columns', (req, res) => this.listColumns(req, res));
    this.router.post('/:table/columns', (req, res) => this.addColumn(req, res));
    this.router.delete('/:table/columns/:column', (req, res) => this.dropColumn(req, res));
  }

  async listColumns(req, res) {
    const { table } = req.params;
    if (!ALLOWED_TABLES.has(table)) {
      return res.status(400).json({ error: `Table '${table}' is not editable.` });
    }
    this.db.query(
      `SELECT COLUMN_NAME AS name, DATA_TYPE AS type, IS_NULLABLE AS nullable
         FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?
        ORDER BY ORDINAL_POSITION`,
      [table],
      (err, rows) => {
        if (err) return res.status(500).json({ error: 'Failed to read columns', details: err.message });
        res.json(rows);
      }
    );
  }

  async addColumn(req, res) {
    const { table } = req.params;
    const { column_name, column_type } = req.body || {};

    if (!ALLOWED_TABLES.has(table)) {
      return res.status(400).json({ error: `Table '${table}' is not editable.` });
    }
    if (typeof column_name !== 'string' || !COLUMN_NAME_RE.test(column_name)) {
      return res.status(400).json({
        error: 'column_name must start with a letter/underscore and contain only letters, digits or underscores (max 64 chars).',
      });
    }
    const sqlType = TYPE_MAP[column_type];
    if (!sqlType) {
      return res.status(400).json({
        error: `column_type must be one of: ${Object.keys(TYPE_MAP).join(', ')}.`,
      });
    }

    // Both `table` and `column_name` have already been validated against
    // strict regexes/allow-lists, so splicing them into the DDL is safe.
    // sqlType is taken verbatim from TYPE_MAP, never from the request.
    const sql = `ALTER TABLE \`${table}\` ADD COLUMN \`${column_name}\` ${sqlType}`;
    this.db.query(sql, (err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to add column', details: err.message });
      }
      res.status(201).json({ table, column_name, column_type, message: 'Column added.' });
    });
  }

  async dropColumn(req, res) {
    const { table, column } = req.params;

    if (!ALLOWED_TABLES.has(table)) {
      return res.status(400).json({ error: `Table '${table}' is not editable.` });
    }
    if (typeof column !== 'string' || !COLUMN_NAME_RE.test(column)) {
      return res.status(400).json({ error: 'Invalid column name.' });
    }
    const protectedSet = PROTECTED_COLUMNS[table] || new Set();
    if (protectedSet.has(column)) {
      return res.status(400).json({
        error: `Column '${column}' is part of the baseline schema and cannot be dropped.`,
      });
    }

    // Both `table` and `column` are validated above, so splicing into DDL is safe.
    const sql = `ALTER TABLE \`${table}\` DROP COLUMN \`${column}\``;
    this.db.query(sql, (err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to drop column', details: err.message });
      }
      res.json({ table, column, message: 'Column dropped.' });
    });
  }
}

module.exports = (db) => new SchemaController(db).router;
