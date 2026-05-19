import React, { useEffect, useState, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import './ConciergeDashboard.css';
import './AdminDashboard.css';
import { useBag } from '../context/BagContext';
import {
  UsersAPI,
  CustomersAPI,
  ConciergesAPI,
  OrdersAPI,
  WatchesAPI,
  WatchSpecsAPI,
  BrandsAPI,
  AmbassadorsAPI,
  SchemaAPI,
} from '../utils/api';
import { buildMatcher } from '../utils/searchQuery';

/* ---------- Helpers ---------- */
const fmtCurrency = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
    .format(Number(n) || 0);

const fmtDate = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const ORDER_STATUSES   = ['Pending', 'Authenticating', 'Shipped', 'Delivered'];
const PAYMENT_METHODS  = ['Credit Card', 'Bank Transfer', 'Cash', 'Crypto'];
const LOYALTY_TIERS    = ['Silver', 'Gold', 'Platinum'];
const WATCH_CONDITIONS = ['New', 'Pre-owned', 'Vintage'];
const MOVEMENTS        = ['Automatic', 'Manual', 'Quartz'];
const CRYSTAL_TYPES    = ['Sapphire', 'Mineral', 'Hesalite'];

const API_ORIGIN = process.env.REACT_APP_API_URL || 'http://localhost:3000';

const TABS = [
  { id: 'customers',  label: 'Customers'  },
  { id: 'concierges', label: 'Concierges' },
  { id: 'orders',     label: 'Orders'     },
  { id: 'watches',    label: 'Watches'    },
  { id: 'watch_specs', label: 'Watch Specs' },
  { id: 'brands',     label: 'Brands'     },
  { id: 'ambassadors', label: 'Ambassadors' },
];

// Tables whose schema the admin is allowed to extend. Mirrors the backend
// allow-list in schema.services.js. The keys map directly to admin-tab ids.
const SCHEMA_TABLES = {
  customers:   'customers',
  concierges:  'concierges',
  orders:      'orders',
  watches:     'watches',
  watch_specs: 'watch_specs',
  brands:      'brands',
  ambassadors: 'ambassadors',
};

// Baseline columns we already render/handle in the hard-coded UI. Anything
// the schema API returns that is NOT in this set is treated as an "extra"
// admin-added column and auto-rendered in both the table and modal.
const BASELINE_COLUMNS = {
  customers:   new Set(['user_id', 'full_name', 'email', 'phone', 'loyalty_tier', 'total_spent']),
  concierges:  new Set(['user_id', 'full_name', 'email', 'phone', 'expertise_area', 'years_experience']),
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

// Maps the schema API's reported MySQL DATA_TYPE to the modal input type our
// generic AdminModal already understands.
const sqlTypeToInputType = (t) => {
  const lower = String(t || '').toLowerCase();
  if (['int', 'tinyint', 'smallint', 'mediumint', 'bigint', 'decimal', 'float', 'double'].includes(lower)) return 'number';
  if (['date', 'datetime', 'timestamp'].includes(lower)) return 'text';
  return 'text';
};

/* =====================================================================
   Modal — generic create/edit form driven by a `fields` schema
   ===================================================================== */
function AdminModal({ title, eyebrow, fields, initial, onSubmit, onClose, submitLabel = 'Save' }) {
  const [values, setValues] = useState(() => {
    const v = {};
    fields.forEach((f) => {
      v[f.name] = initial?.[f.name] != null ? String(initial[f.name]) : (f.default ?? '');
    });
    return v;
  });
  const [busy, setBusy]   = useState(false);
  const [error, setError] = useState('');

  // ESC closes the modal (unless mid-save).
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const change = (name, val) => setValues((prev) => ({ ...prev, [name]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      // Coerce numeric fields back to numbers; pass empty strings as null.
      const payload = {};
      fields.forEach((f) => {
        const raw = values[f.name];
        if (raw === '' || raw == null) {
          payload[f.name] = null;
        } else if (f.type === 'number') {
          const n = Number(raw);
          payload[f.name] = Number.isNaN(n) ? null : n;
        } else {
          payload[f.name] = raw;
        }
      });
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.displayMessage || err.response?.data?.error || err.message || 'Save failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}
    >
      <form className="admin-modal" onSubmit={handleSubmit}>
        {eyebrow && <span className="admin-modal-eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        <p className="admin-modal-sub">All fields marked <em>required</em> must be filled.</p>

        {error && <div className="admin-modal-error">{error}</div>}

        <div className="admin-form-grid">
          {fields.map((f) => (
            <div key={f.name} className={`admin-field ${f.full ? 'full' : ''}`}>
              <label htmlFor={`adm-${f.name}`}>
                {f.label}{f.required ? ' *' : ''}
              </label>
              {f.options ? (
                <select
                  id={`adm-${f.name}`}
                  value={values[f.name]}
                  onChange={(e) => change(f.name, e.target.value)}
                  required={f.required}
                  disabled={f.disabled}
                >
                  {!f.required && <option value="">—</option>}
                  {f.options.map((opt) => (
                    <option key={opt.value ?? opt} value={opt.value ?? opt}>
                      {opt.label ?? opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`adm-${f.name}`}
                  type={f.type || 'text'}
                  value={values[f.name]}
                  onChange={(e) => change(f.name, e.target.value)}
                  placeholder={f.placeholder || ''}
                  required={f.required}
                  disabled={f.disabled}
                  step={f.step}
                  min={f.min}
                  max={f.max}
                />
              )}
            </div>
          ))}
        </div>

        <div className="admin-modal-actions">
          <button type="button" className="admin-modal-cancel" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="admin-modal-save" disabled={busy}>
            {busy ? 'Saving…' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

/* =====================================================================
   AdminDashboard
   ===================================================================== */
function AdminDashboard() {
  const { user } = useBag();

  // Hooks must be called before any conditional return.
  const [tab, setTab]         = useState('customers');
  const [search, setSearch]   = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [tabFilter, setTabFilter]       = useState('All');
  // `loading` is still set during reload but no longer surfaced in the UI now
  // that the manual Refresh button is gone (data refreshes live after CRUD).
  const [, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const [customers,  setCustomers]  = useState([]);
  const [concierges, setConcierges] = useState([]);
  const [orders,     setOrders]     = useState([]);
  const [watches,    setWatches]    = useState([]);
  const [watchSpecs, setWatchSpecs] = useState([]);
  const [brands,     setBrands]     = useState([]);
  const [ambassadors, setAmbassadors] = useState([]);
  // Live column listings per table, fetched from /schema/:table/columns.
  // Used both to detect admin-added "extra" columns and to drive the
  // Add-Column dialog. Shape: { [table]: [{name, type, nullable}] }
  const [tableColumns, setTableColumns] = useState({});

  const [modal, setModal] = useState(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cs, cn, os, ws, sp, bs, am] = await Promise.all([
        CustomersAPI.allProfiles(),
        ConciergesAPI.list(),
        OrdersAPI.list(),
        WatchesAPI.list(),
        WatchSpecsAPI.list().catch(() => []),
        BrandsAPI.list(),
        AmbassadorsAPI.list().catch(() => []),
      ]);
      setCustomers(cs);
      setConcierges(cn);
      setOrders(os);
      setWatches(ws);
      setWatchSpecs(sp || []);
      setBrands(bs);
      setAmbassadors(am || []);

      // Refresh the column metadata for every editable table in parallel.
      // Failures are non-fatal (the dashboard still works with baseline
      // columns) so we swallow per-table errors with `.catch(() => [])`.
      const tables = Object.keys(SCHEMA_TABLES);
      const colLists = await Promise.all(
        tables.map((t) => SchemaAPI.columns(t).catch(() => []))
      );
      const next = {};
      tables.forEach((t, i) => { next[t] = colLists[i] || []; });
      setTableColumns(next);
    } catch (e) {
      setError(e.displayMessage || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  // Reset the per-tab dropdown filter whenever the user switches tabs so a
  // stale selection (e.g. "Gold" on Customers) doesn't accidentally wipe out
  // a different tab's table.
  useEffect(() => { setTabFilter('All'); }, [tab]);

  // --- Auth gate (after hooks) ---
  if (!user)                  return <Navigate to="/signin"  replace />;
  if (user.role !== 'admin')  return <Navigate to="/products" replace />;

  const customerMap = new Map(customers.map((c) => [c.user_id, c]));
  const conciergeMap = new Map(concierges.map((c) => [c.user_id, c]));
  const brandMap    = new Map(brands.map((b) => [b.brand_id, b]));
  const watchSpecMap = new Map(watchSpecs.map((s) => [s.watch_id, s]));

  const stats = {
    customers:  customers.length,
    concierges: concierges.length,
    orders:     orders.length,
    watches:    watches.length,
    revenue:    orders.reduce((s, o) => s + Number(o.total_amount || 0), 0),
    avgOrder:   orders.length ? orders.reduce((s, o) => s + Number(o.total_amount || 0), 0) / orders.length : 0,
    lowStock:   watches.filter((w) => Number(w.stock_count) <= 2).length,
  };

  /* ---------- Filtering ----------
   * Postman-style query: free words match anywhere; `key:value` targets a
   * single field; quoted values keep spaces; `-` prefix negates.
   * Examples:
   *   tier:platinum
   *   status:Pending payment:cash
   *   name:"mohamed ahmed" -tier:silver
   */
  const customerMatch = buildMatcher(search, {
    id:    (c) => `#${c.user_id}`,
    name:  (c) => c.full_name,
    email: (c) => c.email,
    phone: (c) => c.phone,
    tier:  (c) => c.loyalty_tier,
    spent: (c) => String(c.total_spent ?? ''),
  });
  const conciergeMatch = buildMatcher(search, {
    id:        (c) => `#${c.user_id}`,
    name:      (c) => c.full_name,
    email:     (c) => c.email,
    expertise: (c) => c.expertise_area,
    years:     (c) => String(c.years_experience ?? ''),
  });
  const orderMatch = buildMatcher(search, {
    id:       (o) => `lx-${String(o.order_id).padStart(5, '0')} #${o.order_id}`,
    order:    (o) => `lx-${String(o.order_id).padStart(5, '0')}`,
    status:   (o) => o.status,
    payment:  (o) => o.payment_method,
    total:    (o) => String(o.total_amount ?? ''),
    customer: (o) => customerMap.get(o.customer_id)?.full_name,
    client:   (o) => customerMap.get(o.customer_id)?.full_name,
    email:    (o) => customerMap.get(o.customer_id)?.email,
    reviewer: (o) => o.concierge_id ? conciergeMap.get(o.concierge_id)?.full_name : '',
    city:     (o) => o.billing_city,
    country:  (o) => o.billing_country,
  });
  const watchMatch = buildMatcher(search, {
    id:        (w) => `#${w.watch_id}`,
    brand:     (w) => brandMap.get(w.brand_id)?.brand_name,
    model:     (w) => w.model_name,
    ref:       (w) => w.reference_number,
    price:     (w) => String(w.price ?? ''),
    condition: (w) => w.watch_condition,
    stock:     (w) => String(w.stock_count ?? ''),
  });
  const brandMatch = buildMatcher(search, {
    id:      (b) => `#${b.brand_id}`,
    brand:   (b) => b.brand_name,
    name:    (b) => b.brand_name,
    country: (b) => b.country_origin,
  });
  const ambassadorMatch = buildMatcher(search, {
    id:         (a) => `#${a.id}`,
    name:       (a) => a.name,
    occupation: (a) => a.occupation,
    networth:   (a) => a.networth,
  });
  const watchSpecMatch = buildMatcher(search, {
    id:        (s) => `#${s.watch_id}`,
    watch:     (s) => `#${s.watch_id}`,
    movement:  (s) => s.movement,
    material:  (s) => s.case_material,
    crystal:   (s) => s.crystal_type,
    water:     (s) => String(s.water_resistance_m ?? ''),
  });

  const visibleCustomers  = customers.filter(customerMatch)
    .filter((c) => tabFilter === 'All' || (c.loyalty_tier || 'Silver') === tabFilter);
  const visibleConcierges = concierges.filter(conciergeMatch)
    .filter((c) => tabFilter === 'All' || (c.expertise_area || '—') === tabFilter);
  const visibleOrders = orders
    .filter(orderMatch)
    .filter((o) => statusFilter === 'All' || o.status === statusFilter)
    .filter((o) => tabFilter === 'All' || o.payment_method === tabFilter)
    .sort((a, b) => new Date(b.order_date || 0) - new Date(a.order_date || 0));
  const visibleWatches     = watches.filter(watchMatch)
    .filter((w) => tabFilter === 'All' || w.watch_condition === tabFilter);
  const visibleBrands      = brands.filter(brandMatch)
    .filter((b) => tabFilter === 'All' || (b.country_origin || '—') === tabFilter);
  const visibleAmbassadors = ambassadors.filter(ambassadorMatch)
    .filter((a) => tabFilter === 'All' || (a.occupation || '—') === tabFilter);
  const visibleWatchSpecs = watchSpecs.filter(watchSpecMatch)
    .filter((s) => tabFilter === 'All' || (s.movement || '—') === tabFilter);

  /* ---------- CRUD handlers ---------- */
  const confirmDelete = (label) =>
    window.confirm(`Delete ${label}? This action cannot be undone.`);

  // Customers — backed by users + customers tables
  const customerCreate = async (p) => {
    const created = await UsersAPI.create({
      full_name: p.full_name,
      email:     p.email,
      phone:     p.phone || null,
      user_type: 'Customer',
      password:  p.password || 'changeme123',
    });
    if (p.loyalty_tier || p.total_spent != null) {
      await CustomersAPI.update(created.user_id, {
        loyalty_tier: p.loyalty_tier || 'Silver',
        total_spent:  p.total_spent != null ? p.total_spent : 0,
      });
    }
    await reload();
  };
  const customerUpdate = async (row, p) => {
    await CustomersAPI.update(row.user_id, {
      loyalty_tier: p.loyalty_tier || 'Silver',
      total_spent:  p.total_spent  != null ? p.total_spent : 0,
      ...extraValues('customers', p),
    });
    await reload();
  };
  const customerDelete = async (row) => {
    if (!confirmDelete(`customer "${row.full_name}"`)) return;
    await UsersAPI.remove(row.user_id);
    await reload();
  };

  // Concierges
  const conciergeCreate = async (p) => {
    const created = await UsersAPI.create({
      full_name: p.full_name,
      email:     p.email,
      phone:     p.phone || null,
      user_type: 'Concierge',
      password:  p.password || 'changeme123',
    });
    await ConciergesAPI.update(created.user_id, {
      expertise_area:   p.expertise_area || null,
      years_experience: p.years_experience != null ? p.years_experience : 0,
    });
    await reload();
  };
  const conciergeUpdate = async (row, p) => {
    await ConciergesAPI.update(row.user_id, {
      expertise_area:   p.expertise_area || null,
      years_experience: p.years_experience != null ? p.years_experience : 0,
      ...extraValues('concierges', p),
    });
    await reload();
  };
  const conciergeDelete = async (row) => {
    if (!confirmDelete(`concierge "${row.full_name}"`)) return;
    await UsersAPI.remove(row.user_id);
    await reload();
  };

  // Orders — full row payload (preserves billing/installment columns)
  const orderUpdate = async (row, p) => {
    // p.concierge_id is null when the user picks the empty option, or a
    // number after the modal coerces the select value (type:'number' below).
    // Use `in` to distinguish "field omitted" from "explicitly cleared".
    const nextConcierge = ('concierge_id' in p) ? p.concierge_id : (row.concierge_id ?? null);
    await OrdersAPI.update(row.order_id, {
      customer_id:          row.customer_id,
      concierge_id:         nextConcierge,
      total_amount:         p.total_amount != null ? p.total_amount : row.total_amount,
      status:               p.status        || row.status,
      payment_method:       p.payment_method || row.payment_method,
      street_address:       row.street_address       || null,
      billing_city:         row.billing_city         || null,
      billing_zip:          row.billing_zip          || null,
      billing_country:      row.billing_country      || null,
      installment_plan_id:  row.installment_plan_id  || null,
      installment_months:   row.installment_months   || null,
      installment_monthly:  row.installment_monthly  != null ? row.installment_monthly  : null,
      installment_interest: row.installment_interest != null ? row.installment_interest : null,
      ...extraValues('orders', p),
    });
    await reload();
  };
  const orderDelete = async (row) => {
    if (!confirmDelete(`order LX-${String(row.order_id).padStart(5, '0')}`)) return;
    await OrdersAPI.remove(row.order_id);
    await reload();
  };

  // Watches
  const watchCreate = async (p) => {
    const created = await WatchesAPI.create({
      brand_id:         p.brand_id != null ? p.brand_id : null,
      model_name:       p.model_name,
      reference_number: p.reference_number || null,
      price:            p.price,
      watch_condition:  p.watch_condition || 'New',
      stock_count:      p.stock_count != null ? p.stock_count : 1,
    });
    // After the watch row is inserted, attach its specs (1-to-1 by watch_id).
    // We only POST if at least one spec field was supplied so we don't store
    // an all-null row needlessly.
    const newId = created?.watch_id;
    const hasSpecs =
      p.movement || p.case_material || p.water_resistance_m != null || p.crystal_type;
    if (newId && hasSpecs) {
      try {
        await WatchSpecsAPI.create({
          watch_id:           newId,
          movement:           p.movement           || null,
          case_material:      p.case_material      || null,
          water_resistance_m: p.water_resistance_m != null ? p.water_resistance_m : null,
          crystal_type:       p.crystal_type       || null,
        });
      } catch (e) {
        // Surface to the modal: rethrow so the user sees the error and the
        // watch row is still in DB (admin can edit later).
        throw e;
      }
    }
    await reload();
  };
  const watchUpdate = async (row, p) => {
    await WatchesAPI.update(row.watch_id, {
      brand_id:         p.brand_id != null ? p.brand_id : null,
      model_name:       p.model_name,
      reference_number: p.reference_number || null,
      price:            p.price,
      watch_condition:  p.watch_condition || 'New',
      stock_count:      p.stock_count != null ? p.stock_count : 1,
      ...extraValues('watches', p),
    });
    // Upsert specs (1-to-1, keyed by watch_id). If a spec row exists we PUT,
    // otherwise we POST. Only touch when at least one spec field is present.
    const hasSpecs =
      p.movement || p.case_material || p.water_resistance_m != null || p.crystal_type;
    if (hasSpecs) {
      const specPayload = {
        movement:           p.movement           || null,
        case_material:      p.case_material      || null,
        water_resistance_m: p.water_resistance_m != null ? p.water_resistance_m : null,
        crystal_type:       p.crystal_type       || null,
      };
      const existing = watchSpecMap.get(row.watch_id);
      if (existing) {
        await WatchSpecsAPI.update(row.watch_id, specPayload);
      } else {
        await WatchSpecsAPI.create({ watch_id: row.watch_id, ...specPayload });
      }
    }
    await reload();
  };
  const watchDelete = async (row) => {
    if (!confirmDelete(`watch "${row.model_name}"`)) return;
    await WatchesAPI.remove(row.watch_id);
    await reload();
  };

  // Brands
  const brandCreate = async (p) => {
    await BrandsAPI.create({
      brand_name:     p.brand_name,
      country_origin: p.country_origin || null,
    });
    await reload();
  };
  const brandUpdate = async (row, p) => {
    await BrandsAPI.update(row.brand_id, {
      brand_name:     p.brand_name,
      country_origin: p.country_origin || null,
      ...extraValues('brands', p),
    });
    await reload();
  };
  const brandDelete = async (row) => {
    const inUse = watches.some((w) => w.brand_id === row.brand_id);
    if (inUse) {
      window.alert(`Cannot delete "${row.brand_name}" — it's still assigned to one or more watches.`);
      return;
    }
    if (!confirmDelete(`brand "${row.brand_name}"`)) return;
    await BrandsAPI.remove(row.brand_id);
    await reload();
  };

  /* ---------- Modal field schemas ---------- */
  const customerFields = (isEdit) => [
    { name: 'full_name',    label: 'Full Name', required: !isEdit, disabled: isEdit, full: true },
    { name: 'email',        label: 'Email',     type: 'email', required: !isEdit, disabled: isEdit },
    { name: 'phone',        label: 'Phone',     placeholder: 'optional' },
    !isEdit && { name: 'password', label: 'Initial Password', type: 'text', placeholder: 'min. 6 characters' },
    { name: 'loyalty_tier', label: 'Loyalty Tier', options: LOYALTY_TIERS, default: 'Silver' },
    { name: 'total_spent',  label: 'Total Spent', type: 'number', step: '0.01', min: 0, default: 0 },
  ].filter(Boolean);

  const conciergeFields = (isEdit) => [
    { name: 'full_name',        label: 'Full Name', required: !isEdit, disabled: isEdit, full: true },
    { name: 'email',            label: 'Email',     type: 'email', required: !isEdit, disabled: isEdit },
    { name: 'phone',            label: 'Phone',     placeholder: 'optional' },
    !isEdit && { name: 'password', label: 'Initial Password', type: 'text', placeholder: 'min. 6 characters' },
    { name: 'expertise_area',   label: 'Expertise Area', placeholder: 'e.g. Vintage Patek', full: true },
    { name: 'years_experience', label: 'Years Experience', type: 'number', min: 0, default: 0 },
  ].filter(Boolean);

  const orderFields = () => [
    { name: 'status',         label: 'Status',         options: ORDER_STATUSES,  required: true },
    { name: 'payment_method', label: 'Payment Method', options: PAYMENT_METHODS, required: true },
    { name: 'concierge_id',   label: 'Reviewed By', type: 'number', options: concierges.map((c) => ({
        value: String(c.user_id),
        label: `${c.full_name} (#${c.user_id})`,
      })), full: true },
    { name: 'total_amount',   label: 'Total Amount',   type: 'number', step: '0.01', min: 0, full: true },
  ];

  const watchFields = (isCreate = false) => {
    const base = [
      { name: 'brand_id',         label: 'Brand', options: [
          ...brands.map((b) => ({ value: String(b.brand_id), label: `${b.brand_name} (#${b.brand_id})` })),
        ]
      },
      { name: 'model_name',       label: 'Model Name', required: true },
      { name: 'reference_number', label: 'Reference Number', placeholder: 'optional' },
      { name: 'price',            label: 'Price', type: 'number', step: '0.01', min: 0, required: true },
      { name: 'watch_condition',  label: 'Condition', options: WATCH_CONDITIONS, default: 'New' },
      { name: 'stock_count',      label: 'Stock Count', type: 'number', min: 0, default: 1 },
    ];
    // Specs are now collected for both create and edit (1-to-1 with watches).
    return [
      ...base,
      { name: 'movement',           label: 'Movement', options: MOVEMENTS, full: true },
      { name: 'case_material',      label: 'Case Material', placeholder: 'e.g. Stainless Steel' },
      { name: 'water_resistance_m', label: 'Water Resistance (m)', type: 'number', min: 0, step: '1' },
      { name: 'crystal_type',       label: 'Crystal Type', options: CRYSTAL_TYPES, full: true },
    ];
  };

  const brandFields = () => [
    { name: 'brand_name',     label: 'Brand Name',     required: true, full: true },
    { name: 'country_origin', label: 'Country of Origin', placeholder: 'e.g. Switzerland', full: true },
  ];

  const ambassadorFields = () => [
    { name: 'name',           label: 'Name',       required: true, full: true },
    { name: 'occupation',     label: 'Occupation', required: true, full: true },
    { name: 'networth',       label: 'Net Worth',  required: true, placeholder: 'e.g. $500M' },
    { name: 'image_filename', label: 'Image Filename', required: true, placeholder: 'e.g. Messi.jpg' },
  ];

  // Watch specs (standalone). On create we need the user to pick which watch
  // the spec row belongs to; on edit the watch_id is fixed.
  const watchSpecFields = (isCreate) => {
    // Only watches that don't already have a spec row are valid create targets.
    const taken = new Set(watchSpecs.map((s) => s.watch_id));
    const watchOptions = watches
      .filter((w) => isCreate ? !taken.has(w.watch_id) : true)
      .map((w) => ({ value: String(w.watch_id), label: `#${w.watch_id} — ${w.model_name}` }));
    return [
      isCreate && { name: 'watch_id', label: 'Watch', type: 'number', options: watchOptions, required: true, full: true },
      { name: 'movement',           label: 'Movement', options: MOVEMENTS, full: true },
      { name: 'case_material',      label: 'Case Material', placeholder: 'e.g. Stainless Steel' },
      { name: 'water_resistance_m', label: 'Water Resistance (m)', type: 'number', min: 0, step: '1' },
      { name: 'crystal_type',       label: 'Crystal Type', options: CRYSTAL_TYPES, full: true },
    ].filter(Boolean);
  };

  /* ---------- Extra-column helpers ----------
   * Any column the schema API reports that isn't in BASELINE_COLUMNS for
   * that table is treated as an admin-added "extra" column. We auto-render
   * it as a table cell AND as a modal input so a new column is usable
   * immediately after creation, without code changes.
   */
  const getExtraColumns = (table) => {
    const baseline = BASELINE_COLUMNS[table] || new Set();
    return (tableColumns[table] || []).filter((c) => !baseline.has(c.name));
  };
  const extraFields = (table) => getExtraColumns(table).map((c) => ({
    name: c.name,
    label: c.name,
    type:  sqlTypeToInputType(c.type),
    full:  true,
  }));
  // Pull just the extra-column entries out of a submitted modal payload so we
  // can spread them into the body sent to the entity's update/create call.
  const extraValues = (table, payload) => {
    const out = {};
    getExtraColumns(table).forEach((c) => {
      if (c.name in payload) out[c.name] = payload[c.name];
    });
    return out;
  };

  // Drop an admin-added column. Confirms and reloads on success. The backend
  // refuses to drop any baseline column, so this is only callable on extras.
  const dropExtraColumn = async (table, column) => {
    if (!window.confirm(
      `Drop column "${column}" from ${table}?\n\nThis will permanently delete all data in that column. This action cannot be undone.`
    )) return;
    try {
      await SchemaAPI.dropColumn(table, column);
      await reload();
    } catch (e) {
      window.alert(e.response?.data?.error || e.message || 'Failed to drop column.');
    }
  };

  // JSX helpers to spread admin-added columns into the existing tables.
  // Inserted just before the "Actions" column in every renderer.
  const renderExtraHeaders = (table) =>
    getExtraColumns(table).map((c) => (
      <th key={`xh-${c.name}`}>
        <span className="admin-extra-th">
          {c.name}
          <button
            type="button"
            className="admin-col-drop"
            title={`Drop column "${c.name}"`}
            onClick={() => dropExtraColumn(table, c.name)}
          >
            ×
          </button>
        </span>
      </th>
    ));
  const renderExtraCells = (table, row) =>
    getExtraColumns(table).map((c) => {
      const v = row[c.name];
      return (
        <td key={`xc-${c.name}`} className="muted">
          {v == null || v === '' ? '—' : String(v)}
        </td>
      );
    });

  // Watch Specs (standalone tab) — keyed by watch_id (PK & FK)
  const watchSpecCreate = async (p) => {
    await WatchSpecsAPI.create({
      watch_id:           p.watch_id,
      movement:           p.movement           || null,
      case_material:      p.case_material      || null,
      water_resistance_m: p.water_resistance_m != null ? p.water_resistance_m : null,
      crystal_type:       p.crystal_type       || null,
      ...extraValues('watch_specs', p),
    });
    await reload();
  };
  const watchSpecUpdate = async (row, p) => {
    await WatchSpecsAPI.update(row.watch_id, {
      movement:           p.movement           || null,
      case_material:      p.case_material      || null,
      water_resistance_m: p.water_resistance_m != null ? p.water_resistance_m : null,
      crystal_type:       p.crystal_type       || null,
      ...extraValues('watch_specs', p),
    });
    await reload();
  };
  const watchSpecDelete = async (row) => {
    if (!confirmDelete(`specs for watch #${row.watch_id}`)) return;
    await WatchSpecsAPI.remove(row.watch_id);
    await reload();
  };

  // Ambassadors
  const ambassadorCreate = async (p) => {
    await AmbassadorsAPI.create({
      name:           p.name,
      occupation:     p.occupation,
      networth:       p.networth,
      image_filename: p.image_filename,
    });
    await reload();
  };
  const ambassadorUpdate = async (row, p) => {
    await AmbassadorsAPI.update(row.id, {
      name:           p.name           ?? row.name,
      occupation:     p.occupation     ?? row.occupation,
      networth:       p.networth       ?? row.networth,
      image_filename: p.image_filename ?? row.image_filename,
      ...extraValues('ambassadors', p),
    });
    await reload();
  };
  const ambassadorDelete = async (row) => {
    if (!confirmDelete(`ambassador "${row.name}"`)) return;
    await AmbassadorsAPI.remove(row.id);
    await reload();
  };

  /* ---------- Renderers ---------- */
  const renderCustomers = () => (
    <div className="concierge-card">
      <div className="concierge-table-wrap">
        <table className="concierge-table">
          <thead>
            <tr>
              <th>ID</th><th>Name</th><th>Email</th><th>Phone</th>
              <th>Tier</th><th>Total Spent</th>
              {renderExtraHeaders('customers')}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleCustomers.length === 0 && (
              <tr><td colSpan={7 + getExtraColumns('customers').length} className="empty">No customers found.</td></tr>
            )}
            {visibleCustomers.map((c) => (
              <tr key={c.user_id}>
                <td className="mono">#{c.user_id}</td>
                <td>{c.full_name || '—'}</td>
                <td className="muted">{c.email || '—'}</td>
                <td className="muted">{c.phone || '—'}</td>
                <td>
                  <span className={`tier-pill tier-${(c.loyalty_tier || 'Silver').toLowerCase()}`}>
                    {c.loyalty_tier || 'Silver'}
                  </span>
                </td>
                <td className="mono">{fmtCurrency(c.total_spent)}</td>
                {renderExtraCells('customers', c)}
                <td>
                  <div className="admin-action-group">
                    <button className="admin-action" onClick={() => setModal({ kind: 'customer-edit', data: c })}>Edit</button>
                    <button className="admin-action danger" onClick={() => customerDelete(c)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderConcierges = () => (
    <div className="concierge-card">
      <div className="concierge-table-wrap">
        <table className="concierge-table">
          <thead>
            <tr>
              <th>ID</th><th>Name</th><th>Expertise</th>
              <th>Years</th>
              {renderExtraHeaders('concierges')}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleConcierges.length === 0 && (
              <tr><td colSpan={5 + getExtraColumns('concierges').length} className="empty">No concierges found.</td></tr>
            )}
            {visibleConcierges.map((c) => (
              <tr key={c.user_id}>
                <td className="mono">#{c.user_id}</td>
                <td>{c.full_name || '—'}</td>
                <td>{c.expertise_area || <span className="muted">—</span>}</td>
                <td className="mono">{c.years_experience ?? 0}</td>
                {renderExtraCells('concierges', c)}
                <td>
                  <div className="admin-action-group">
                    <button className="admin-action" onClick={() => setModal({ kind: 'concierge-edit', data: c })}>Edit</button>
                    <button className="admin-action danger" onClick={() => conciergeDelete(c)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderOrders = () => (
    <div className="concierge-card">
      <div className="concierge-table-wrap">
        <table className="concierge-table">
          <thead>
            <tr>
              <th>Order</th><th>Customer</th><th>Date</th>
              <th>Total</th><th>Payment</th><th>Status</th><th>Reviewed By</th>
              {renderExtraHeaders('orders')}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleOrders.length === 0 && (
              <tr><td colSpan={8 + getExtraColumns('orders').length} className="empty">No orders found.</td></tr>
            )}
            {visibleOrders.map((o) => {
              const c = customerMap.get(o.customer_id);
              const reviewer = o.concierge_id ? conciergeMap.get(o.concierge_id) : null;
              return (
                <tr key={o.order_id}>
                  <td className="mono">LX-{String(o.order_id).padStart(5, '0')}</td>
                  <td>
                    {c?.full_name || `Customer #${o.customer_id}`}
                    <div className="muted">{c?.email || ''}</div>
                  </td>
                  <td className="muted">{fmtDate(o.order_date)}</td>
                  <td className="mono">{fmtCurrency(o.total_amount)}</td>
                  <td className="muted">{o.payment_method || '—'}</td>
                  <td>
                    <span className={`status-pill status-${(o.status || 'pending').toLowerCase()}`}>
                      {o.status}
                    </span>
                  </td>
                  <td>
                    {reviewer
                      ? reviewer.full_name
                      : <span className="muted">—</span>}
                  </td>
                  {renderExtraCells('orders', o)}
                  <td>
                    <div className="admin-action-group">
                      <button className="admin-action" onClick={() => setModal({ kind: 'order-edit', data: o })}>Edit</button>
                      <button className="admin-action danger" onClick={() => orderDelete(o)}>Delete</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderWatches = () => (
    <div className="concierge-card">
      <div className="concierge-table-wrap">
        <table className="concierge-table">
          <thead>
            <tr>
              <th>ID</th><th>Brand</th><th>Model</th><th>Ref.</th>
              <th>Price</th><th>Condition</th><th>Stock</th>
              {renderExtraHeaders('watches')}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleWatches.length === 0 && (
              <tr><td colSpan={8 + getExtraColumns('watches').length} className="empty">No watches found.</td></tr>
            )}
            {visibleWatches.map((w) => {
              const b = brandMap.get(w.brand_id);
              const stock = Number(w.stock_count) || 0;
              const stockClass = stock === 0 ? 'stock-oos' : stock <= 2 ? 'stock-low' : 'stock-ok';
              return (
                <tr key={w.watch_id}>
                  <td className="mono">#{w.watch_id}</td>
                  <td>{b?.brand_name || <span className="muted">—</span>}</td>
                  <td>{w.model_name}</td>
                  <td className="mono muted">{w.reference_number || '—'}</td>
                  <td className="mono">{fmtCurrency(w.price)}</td>
                  <td className="muted">{w.watch_condition}</td>
                  <td><span className={`stock-pill ${stockClass}`}>{stock}</span></td>
                  {renderExtraCells('watches', w)}
                  <td>
                    <div className="admin-action-group">
                      <button className="admin-action" onClick={() => setModal({ kind: 'watch-edit', data: w })}>Edit</button>
                      <button className="admin-action danger" onClick={() => watchDelete(w)}>Delete</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderBrands = () => (
    <div className="concierge-card">
      <div className="concierge-table-wrap">
        <table className="concierge-table">
          <thead>
            <tr>
              <th>ID</th><th>Brand</th><th>Country</th><th>Watches</th>
              {renderExtraHeaders('brands')}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleBrands.length === 0 && (
              <tr><td colSpan={5 + getExtraColumns('brands').length} className="empty">No brands found.</td></tr>
            )}
            {visibleBrands.map((b) => {
              const count = watches.filter((w) => w.brand_id === b.brand_id).length;
              return (
                <tr key={b.brand_id}>
                  <td className="mono">#{b.brand_id}</td>
                  <td>{b.brand_name}</td>
                  <td className="muted">{b.country_origin || '—'}</td>
                  <td className="mono">{count}</td>
                  {renderExtraCells('brands', b)}
                  <td>
                    <div className="admin-action-group">
                      <button className="admin-action" onClick={() => setModal({ kind: 'brand-edit', data: b })}>Edit</button>
                      <button className="admin-action danger" onClick={() => brandDelete(b)}>Delete</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderAmbassadors = () => (
    <div className="concierge-card">
      <div className="concierge-table-wrap">
        <table className="concierge-table">
          <thead>
            <tr>
              <th>ID</th><th>Image</th><th>Name</th><th>Occupation</th>
              <th>Net Worth</th>
              {renderExtraHeaders('ambassadors')}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleAmbassadors.length === 0 && (
              <tr><td colSpan={6 + getExtraColumns('ambassadors').length} className="empty">No ambassadors found.</td></tr>
            )}
            {visibleAmbassadors.map((a) => (
              <tr key={a.id}>
                <td className="mono">#{a.id}</td>
                <td>
                  {a.image_filename ? (
                    <img
                      src={`${API_ORIGIN}/images/ambassadors/${a.image_filename}`}
                      alt={a.name}
                      style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: '50%' }}
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : <span className="muted">—</span>}
                </td>
                <td>{a.name}</td>
                <td className="muted">{a.occupation || '—'}</td>
                <td className="mono">{a.networth || '—'}</td>
                {renderExtraCells('ambassadors', a)}
                <td>
                  <div className="admin-action-group">
                    <button className="admin-action" onClick={() => setModal({ kind: 'ambassador-edit', data: a })}>Edit</button>
                    <button className="admin-action danger" onClick={() => ambassadorDelete(a)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderWatchSpecs = () => (
    <div className="concierge-card">
      <div className="concierge-table-wrap">
        <table className="concierge-table">
          <thead>
            <tr>
              <th>Watch</th><th>Model</th><th>Movement</th><th>Case Material</th>
              <th>Water Resistance</th><th>Crystal</th>
              {renderExtraHeaders('watch_specs')}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleWatchSpecs.length === 0 && (
              <tr><td colSpan={7 + getExtraColumns('watch_specs').length} className="empty">No watch specs found.</td></tr>
            )}
            {visibleWatchSpecs.map((s) => {
              const w = watches.find((x) => x.watch_id === s.watch_id);
              return (
                <tr key={s.watch_id}>
                  <td className="mono">#{s.watch_id}</td>
                  <td>{w ? w.model_name : <span className="muted">—</span>}</td>
                  <td className="muted">{s.movement || '—'}</td>
                  <td className="muted">{s.case_material || '—'}</td>
                  <td className="mono">{s.water_resistance_m != null ? `${s.water_resistance_m} m` : '—'}</td>
                  <td className="muted">{s.crystal_type || '—'}</td>
                  {renderExtraCells('watch_specs', s)}
                  <td>
                    <div className="admin-action-group">
                      <button className="admin-action" onClick={() => setModal({ kind: 'watch_spec-edit', data: s })}>Edit</button>
                      <button className="admin-action danger" onClick={() => watchSpecDelete(s)}>Delete</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  /* ---------- Modal config ---------- */
  let modalNode = null;
  if (modal) {
    const close = () => setModal(null);
    // Spread the admin-added columns onto every entity's field list so the
    // modal knows about them automatically.
    const withExtras = (table, fields) => [...fields, ...extraFields(table)];
    if (modal.kind === 'customer-create') {
      modalNode = (
        <AdminModal
          eyebrow="New Customer"
          title="Create Customer"
          submitLabel="Create"
          fields={withExtras('customers', customerFields(false))}
          initial={null}
          onSubmit={customerCreate}
          onClose={close}
        />
      );
    } else if (modal.kind === 'customer-edit') {
      modalNode = (
        <AdminModal
          eyebrow="Edit Customer"
          title={modal.data.full_name || `Customer #${modal.data.user_id}`}
          fields={withExtras('customers', customerFields(true))}
          initial={modal.data}
          onSubmit={(p) => customerUpdate(modal.data, p)}
          onClose={close}
        />
      );
    } else if (modal.kind === 'concierge-create') {
      modalNode = (
        <AdminModal
          eyebrow="New Concierge"
          title="Create Concierge"
          submitLabel="Create"
          fields={withExtras('concierges', conciergeFields(false))}
          initial={null}
          onSubmit={conciergeCreate}
          onClose={close}
        />
      );
    } else if (modal.kind === 'concierge-edit') {
      modalNode = (
        <AdminModal
          eyebrow="Edit Concierge"
          title={modal.data.full_name || `Concierge #${modal.data.user_id}`}
          fields={withExtras('concierges', conciergeFields(true))}
          initial={modal.data}
          onSubmit={(p) => conciergeUpdate(modal.data, p)}
          onClose={close}
        />
      );
    } else if (modal.kind === 'order-edit') {
      modalNode = (
        <AdminModal
          eyebrow="Edit Order"
          title={`LX-${String(modal.data.order_id).padStart(5, '0')}`}
          fields={withExtras('orders', orderFields())}
          initial={modal.data}
          onSubmit={(p) => orderUpdate(modal.data, p)}
          onClose={close}
        />
      );
    } else if (modal.kind === 'watch-create') {
      modalNode = (
        <AdminModal
          eyebrow="New Watch"
          title="Create Watch"
          submitLabel="Create"
          fields={withExtras('watches', watchFields(true))}
          initial={null}
          onSubmit={watchCreate}
          onClose={close}
        />
      );
    } else if (modal.kind === 'watch-edit') {
      const specs = watchSpecMap.get(modal.data.watch_id) || {};
      const initial = { ...modal.data, ...specs };
      modalNode = (
        <AdminModal
          eyebrow="Edit Watch"
          title={modal.data.model_name}
          fields={withExtras('watches', watchFields(false))}
          initial={initial}
          onSubmit={(p) => watchUpdate(modal.data, p)}
          onClose={close}
        />
      );
    } else if (modal.kind === 'watch_spec-create') {
      modalNode = (
        <AdminModal
          eyebrow="New Watch Specs"
          title="Create Watch Specs"
          submitLabel="Create"
          fields={withExtras('watch_specs', watchSpecFields(true))}
          initial={null}
          onSubmit={watchSpecCreate}
          onClose={close}
        />
      );
    } else if (modal.kind === 'watch_spec-edit') {
      modalNode = (
        <AdminModal
          eyebrow="Edit Watch Specs"
          title={`Watch #${modal.data.watch_id}`}
          fields={withExtras('watch_specs', watchSpecFields(false))}
          initial={modal.data}
          onSubmit={(p) => watchSpecUpdate(modal.data, p)}
          onClose={close}
        />
      );
    } else if (modal.kind === 'brand-create') {
      modalNode = (
        <AdminModal
          eyebrow="New Brand"
          title="Create Brand"
          submitLabel="Create"
          fields={withExtras('brands', brandFields())}
          initial={null}
          onSubmit={brandCreate}
          onClose={close}
        />
      );
    } else if (modal.kind === 'brand-edit') {
      modalNode = (
        <AdminModal
          eyebrow="Edit Brand"
          title={modal.data.brand_name}
          fields={withExtras('brands', brandFields())}
          initial={modal.data}
          onSubmit={(p) => brandUpdate(modal.data, p)}
          onClose={close}
        />
      );
    } else if (modal.kind === 'ambassador-create') {
      modalNode = (
        <AdminModal
          eyebrow="New Ambassador"
          title="Create Ambassador"
          submitLabel="Create"
          fields={withExtras('ambassadors', ambassadorFields())}
          initial={null}
          onSubmit={ambassadorCreate}
          onClose={close}
        />
      );
    } else if (modal.kind === 'ambassador-edit') {
      modalNode = (
        <AdminModal
          eyebrow="Edit Ambassador"
          title={modal.data.name}
          fields={withExtras('ambassadors', ambassadorFields())}
          initial={modal.data}
          onSubmit={(p) => ambassadorUpdate(modal.data, p)}
          onClose={close}
        />
      );
    } else if (modal.kind === 'schema-add-column') {
      // Special schema-mutation modal: ALTER TABLE ... ADD COLUMN.
      // `data.table` is the entity (tab) the admin clicked from.
      const targetTable = modal.data.table;
      modalNode = (
        <AdminModal
          eyebrow="Schema"
          title={`Add column to "${targetTable}"`}
          submitLabel="Add Column"
          fields={[
            { name: 'column_name', label: 'Column Name', required: true, full: true,
              placeholder: 'lowercase, letters/digits/underscore' },
            { name: 'column_type', label: 'Column Type', required: true, full: true,
              options: [
                { value: 'text',    label: 'Text (VARCHAR 255)' },
                { value: 'int',     label: 'Integer' },
                { value: 'decimal', label: 'Decimal (12,2)' },
                { value: 'date',    label: 'Date' },
                { value: 'bool',    label: 'Boolean' },
              ],
              default: 'text',
            },
          ]}
          initial={null}
          onSubmit={async (p) => {
            await SchemaAPI.addColumn(targetTable, p.column_name, p.column_type);
            await reload();
          }}
          onClose={close}
        />
      );
    } else if (modal.kind === 'schema-manage-columns') {
      // Lists every column for the table; admin-added ones get a Drop button.
      // Baseline columns are marked "protected" and have no drop action.
      const targetTable = modal.data.table;
      const baseline = BASELINE_COLUMNS[targetTable] || new Set();
      const cols = tableColumns[targetTable] || [];
      modalNode = (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}
        >
          <div className="admin-modal">
            <span className="admin-modal-eyebrow">Schema</span>
            <h2>Columns in "{targetTable}"</h2>
            <p className="admin-modal-sub">
              Baseline columns are part of the application schema and cannot be dropped.
              Only admin-added columns can be removed.
            </p>
            <div className="admin-col-list">
              {cols.length === 0 && <div className="muted">No columns reported.</div>}
              {cols.map((c) => {
                const isBaseline = baseline.has(c.name);
                return (
                  <div key={c.name} className="admin-col-row">
                    <div className="admin-col-info">
                      <strong>{c.name}</strong>
                      <span className="muted"> · {c.type}{c.nullable === 'NO' ? ' · NOT NULL' : ''}</span>
                    </div>
                    {isBaseline ? (
                      <span className="admin-col-tag">protected</span>
                    ) : (
                      <button
                        type="button"
                        className="admin-action danger"
                        onClick={async () => {
                          await dropExtraColumn(targetTable, c.name);
                          // Refresh modal data after drop
                          setModal({ kind: 'schema-manage-columns', data: { table: targetTable } });
                        }}
                      >
                        Drop
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="admin-modal-actions">
              <button type="button" className="admin-modal-cancel" onClick={close}>Close</button>
            </div>
          </div>
        </div>
      );
    }
  }

  const createKindForTab = {
    customers:   'customer-create',
    concierges:  'concierge-create',
    watches:     'watch-create',
    watch_specs: 'watch_spec-create',
    brands:      'brand-create',
    ambassadors: 'ambassador-create',
  };
  const createLabelForTab = {
    customers:   '+ New Customer',
    concierges:  '+ New Concierge',
    watches:     '+ New Watch',
    watch_specs: '+ New Spec',
    brands:      '+ New Brand',
    ambassadors: '+ New Ambassador',
  };

  const TAB_COUNTS = {
    customers:   customers.length,
    concierges:  concierges.length,
    orders:      orders.length,
    watches:     watches.length,
    watch_specs: watchSpecs.length,
    brands:      brands.length,
    ambassadors: ambassadors.length,
  };
  const VISIBLE_COUNTS = {
    customers:   visibleCustomers.length,
    concierges:  visibleConcierges.length,
    orders:      visibleOrders.length,
    watches:     visibleWatches.length,
    watch_specs: visibleWatchSpecs.length,
    brands:      visibleBrands.length,
    ambassadors: visibleAmbassadors.length,
  };

  /* ---------- Per-tab dropdown filter config ---------- */
  const uniqueValues = (rows, getter) => {
    const set = new Set();
    rows.forEach((r) => {
      const v = getter(r);
      if (v != null && v !== '') set.add(v);
    });
    return Array.from(set).sort();
  };
  // Options are derived from the *actual* rows in each entity so the dropdown
  // only ever shows values that exist in the current data set. We still seed
  // with the canonical enum lists so the dropdown is meaningful even before
  // the first row of that category arrives.
  const mergeUnique = (seed, derived) => {
    const set = new Set([...(seed || []), ...derived]);
    return Array.from(set);
  };
  const tabFilterConfig = {
    customers:   { label: 'Tier',       options: mergeUnique(LOYALTY_TIERS,    uniqueValues(customers,   (c) => c.loyalty_tier)) },
    concierges:  { label: 'Expertise',  options: uniqueValues(concierges,  (c) => c.expertise_area) },
    orders:      { label: 'Payment',    options: mergeUnique(PAYMENT_METHODS,  uniqueValues(orders,      (o) => o.payment_method)) },
    watches:     { label: 'Condition',  options: mergeUnique(WATCH_CONDITIONS, uniqueValues(watches,     (w) => w.watch_condition)) },
    watch_specs: { label: 'Movement',   options: mergeUnique(MOVEMENTS,        uniqueValues(watchSpecs,  (s) => s.movement)) },
    brands:      { label: 'Country',    options: uniqueValues(brands,      (b) => b.country_origin) },
    ambassadors: { label: 'Occupation', options: uniqueValues(ambassadors, (a) => a.occupation) },
  };
  const currentFilter = tabFilterConfig[tab];

  /* ---------- Render ---------- */
  return (
    <div className="concierge-page admin-page">
      <header className="concierge-hero">
        <span className="concierge-eyebrow">Admin Console</span>
        <h1>Operations Command</h1>
        <p className="concierge-tagline">
          Welcome, {(user.name || 'Administrator').split(' ')[0]}. Manage every customer, concierge,
          order, and timepiece across the LoopX platform.
        </p>
      </header>

      <section className="concierge-stats">
        <div className="stat-card"><span className="stat-label">Customers</span><strong>{stats.customers}</strong><span className="stat-sub">total accounts</span></div>
        <div className="stat-card"><span className="stat-label">Concierges</span><strong>{stats.concierges}</strong><span className="stat-sub">active staff</span></div>
        <div className="stat-card"><span className="stat-label">Orders</span><strong>{stats.orders}</strong><span className="stat-sub">avg {fmtCurrency(stats.avgOrder)}</span></div>
        <div className="stat-card"><span className="stat-label">Revenue</span><strong>{fmtCurrency(stats.revenue)}</strong><span className="stat-sub">gross</span></div>
        <div className="stat-card"><span className="stat-label">Inventory</span><strong>{stats.watches}</strong><span className="stat-sub">{stats.lowStock} low-stock</span></div>
      </section>

      <nav className="concierge-tabs" aria-label="Admin sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`concierge-tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label} <span className="admin-tab-count">{TAB_COUNTS[t.id]}</span>
          </button>
        ))}
      </nav>

      <div className="concierge-toolbar">
        <input
          className="concierge-search"
          type="search"
          placeholder={`Search ${tab}…`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="admin-result-count">
          {VISIBLE_COUNTS[tab]} of {TAB_COUNTS[tab]}
        </span>
        <div className="admin-toolbar-right">
          {currentFilter && (
            <select
              className="admin-filter-select"
              value={tabFilter}
              onChange={(e) => setTabFilter(e.target.value)}
              aria-label={`Filter by ${currentFilter.label}`}
            >
              <option value="All">All {currentFilter.label}s</option>
              {currentFilter.options.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          )}
          {createKindForTab[tab] && (
            <button
              className="admin-create-btn"
              onClick={() => setModal({ kind: createKindForTab[tab], data: null })}
            >
              {createLabelForTab[tab]}
            </button>
          )}
          {SCHEMA_TABLES[tab] && (
            <button
              type="button"
              className="admin-create-btn admin-add-column-btn"
              onClick={() => setModal({ kind: 'schema-add-column', data: { table: SCHEMA_TABLES[tab] } })}
              title={`Add a column to ${SCHEMA_TABLES[tab]}`}
            >
              + Add Column
            </button>
          )}
          {SCHEMA_TABLES[tab] && (
            <button
              type="button"
              className="admin-create-btn admin-add-column-btn"
              onClick={() => setModal({ kind: 'schema-manage-columns', data: { table: SCHEMA_TABLES[tab] } })}
              title={`Manage / drop columns in ${SCHEMA_TABLES[tab]}`}
            >
              Manage Columns
            </button>
          )}
        </div>
      </div>

      {tab === 'orders' && (
        <div className="concierge-filters admin-status-filters">
          {['All', ...ORDER_STATUSES].map((s) => (
            <button
              key={s}
              type="button"
              className={`filter-chip ${statusFilter === s ? 'active' : ''}`}
              onClick={() => setStatusFilter(s)}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {error && <div className="concierge-error">{error}</div>}

      {tab === 'customers'  && renderCustomers()}
      {tab === 'concierges' && renderConcierges()}
      {tab === 'orders'     && renderOrders()}
      {tab === 'watches'    && renderWatches()}
      {tab === 'watch_specs' && renderWatchSpecs()}
      {tab === 'brands'     && renderBrands()}
      {tab === 'ambassadors' && renderAmbassadors()}

      {modalNode}
    </div>
  );
}

export default AdminDashboard;
