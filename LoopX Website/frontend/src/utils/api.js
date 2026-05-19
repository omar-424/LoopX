// LoopX API service layer.
// Each table from the schema gets its own object with thin wrappers around the
// REST routes exposed by the OOP services in /Backend.
//
// Schema reference (kept in sync with /Backend SQL):
//   users(user_id, full_name, email, password, phone, user_type)
//   customers(user_id, loyalty_tier, total_spent)              -- PK = users.user_id
//   concierges(user_id, expertise_area, years_experience)      -- PK = users.user_id
//   brands(brand_id, brand_name, country_origin)
//   watches(watch_id, brand_id, model_name, reference_number, price, watch_condition, stock_count)
//   watch_specs(watch_id, movement, case_material, water_resistance_m, crystal_type)
//   orders(order_id, customer_id, order_date, total_amount, status, payment_method)
//   order_items(item_id, order_id, watch_id, price)            -- historical price
//
// Views:
//   view_user_auth          -> /views/auth                   (POST { email, password })
//   view_customer_profiles  -> /views/customer-profiles[/id]
import api from './axiosConfig';

// ---------- Users ----------
export const UsersAPI = {
  list:    ()         => api.get('/users').then(r => r.data),
  get:     (id)       => api.get(`/users/${id}`).then(r => r.data),
  search:  (q)        => api.get('/users/search', { params: { q } }).then(r => r.data),
  create:  (payload)  => api.post('/users', payload).then(r => r.data),
  update:  (id, p)    => api.put(`/users/${id}`, p).then(r => r.data),
  remove:  (id)       => api.delete(`/users/${id}`).then(r => r.data),
  // Convenience login by email -> hits the unified view (preferred).
  login:   (email, password) =>
    api.post('/views/auth', { email, password }).then(r => r.data),
};

// ---------- Customers ----------
export const CustomersAPI = {
  list:   ()        => api.get('/customers').then(r => r.data),
  get:    (id)      => api.get(`/customers/${id}`).then(r => r.data),
  create: (p)       => api.post('/customers', p).then(r => r.data),
  update: (id, p)   => api.put(`/customers/${id}`, p).then(r => r.data),
  remove: (id)      => api.delete(`/customers/${id}`).then(r => r.data),
  // View-backed:
  profile:        (id) => api.get(`/views/customer-profiles/${id}`).then(r => r.data),
  allProfiles:    ()   => api.get('/views/customer-profiles').then(r => r.data),
};

// ---------- Concierges ----------
export const ConciergesAPI = {
  list:   ()       => api.get('/concierges').then(r => r.data),
  get:    (id)     => api.get(`/concierges/${id}`).then(r => r.data),
  create: (p)      => api.post('/concierges', p).then(r => r.data),
  update: (id, p)  => api.put(`/concierges/${id}`, p).then(r => r.data),
  remove: (id)     => api.delete(`/concierges/${id}`).then(r => r.data),
};

// ---------- Brands ----------
export const BrandsAPI = {
  list:   ()       => api.get('/brands').then(r => r.data),
  get:    (id)     => api.get(`/brands/${id}`).then(r => r.data),
  create: (p)      => api.post('/brands', p).then(r => r.data),
  update: (id, p)  => api.put(`/brands/${id}`, p).then(r => r.data),
  remove: (id)     => api.delete(`/brands/${id}`).then(r => r.data),
};

// ---------- Watches ----------
export const WatchesAPI = {
  list:   ()       => api.get('/watches').then(r => r.data),
  get:    (id)     => api.get(`/watches/${id}`).then(r => r.data),
  search: (q)      => api.get('/watches/search', { params: { q } }).then(r => r.data),
  create: (p)      => api.post('/watches', p).then(r => r.data),
  update: (id, p)  => api.put(`/watches/${id}`, p).then(r => r.data),
  remove: (id)     => api.delete(`/watches/${id}`).then(r => r.data),
};

// ---------- Watch Specs (1-to-1 with watches) ----------
export const WatchSpecsAPI = {
  list:   ()       => api.get('/watch_specs').then(r => r.data),
  get:    (id)     => api.get(`/watch_specs/${id}`).then(r => r.data),
  create: (p)      => api.post('/watch_specs', p).then(r => r.data),
  update: (id, p)  => api.put(`/watch_specs/${id}`, p).then(r => r.data),
  remove: (id)     => api.delete(`/watch_specs/${id}`).then(r => r.data),
};

// ---------- Orders ----------
export const OrdersAPI = {
  list:   ()       => api.get('/orders').then(r => r.data),
  get:    (id)     => api.get(`/orders/${id}`).then(r => r.data),
  create: (p)      => api.post('/orders', p).then(r => r.data),
  update: (id, p)  => api.put(`/orders/${id}`, p).then(r => r.data),
  remove: (id)     => api.delete(`/orders/${id}`).then(r => r.data),
};

// ---------- Ambassadors ----------
export const AmbassadorsAPI = {
  list:   ()       => api.get('/ambassadors').then(r => r.data),
  get:    (id)     => api.get(`/ambassadors/${id}`).then(r => r.data),
  create: (p)      => api.post('/ambassadors', p).then(r => r.data),
  update: (id, p)  => api.put(`/ambassadors/${id}`, p).then(r => r.data),
  remove: (id)     => api.delete(`/ambassadors/${id}`).then(r => r.data),
};

// ---------- Order Items ----------
export const OrderItemsAPI = {
  list:   ()       => api.get('/order_items').then(r => r.data),
  get:    (id)     => api.get(`/order_items/${id}`).then(r => r.data),
  // schema column is `price` (FLOAT) — payload mirrors that exactly.
  create: ({ order_id, watch_id, price }) =>
    api.post('/order_items', { order_id, watch_id, price }).then(r => r.data),
  update: (id, p)  => api.put(`/order_items/${id}`, p).then(r => r.data),
  remove: (id)     => api.delete(`/order_items/${id}`).then(r => r.data),
};

// ---------- Schema (admin column inspector / editor) ----------
// Backed by /schema/:table/columns. Lets the admin dashboard discover the
// live columns of a table (so newly-added ones show up automatically) and
// extend the schema with a new column. See backend/schema.services.js for
// the allow-list of editable tables and column types.
export const SchemaAPI = {
  columns:   (table)              => api.get(`/schema/${table}/columns`).then(r => r.data),
  addColumn: (table, column_name, column_type) =>
    api.post(`/schema/${table}/columns`, { column_name, column_type }).then(r => r.data),
  dropColumn: (table, column) =>
    api.delete(`/schema/${table}/columns/${column}`).then(r => r.data),
};

// ---------- Composite operations ----------
// Place a full order: 1 INSERT into orders + N INSERTs into order_items.
// `items` is an array of { watch_id, price }.
export async function placeOrder({
  customer_id,
  items,
  payment_method = 'Bank Transfer',
  status = 'Pending',
  billing = null,        // { address, city, zip, country }
  installment = null,    // { plan_id, months, monthly, interest }
  total_amount = null,   // optional override (e.g. grand total incl. concierge + interest)
}) {
  // If caller didn't supply a total, derive it from the line items. This keeps
  // the orders.total_amount column truthful even when the catalogue is static
  // (no real watch_id rows -> items array can be empty).
  const computedTotal = items.reduce((sum, it) => sum + Number(it.price || 0), 0);
  const finalTotal = total_amount != null ? Number(total_amount) : computedTotal;

  const order = await OrdersAPI.create({
    customer_id,
    total_amount: finalTotal,
    status,
    payment_method,
    street_address:       billing?.address      || null,
    billing_city:         billing?.city         || null,
    billing_zip:          billing?.zip          || null,
    billing_country:      billing?.country      || null,
    installment_plan_id:  installment?.plan_id  || null,
    installment_months:   installment?.months   || null,
    installment_monthly:  installment?.monthly  != null ? installment.monthly  : null,
    installment_interest: installment?.interest != null ? installment.interest : null,
  });
  const order_id = order.order_id;

  // Create line items sequentially so any failure surfaces clearly.
  const createdItems = [];
  for (const it of items) {
    const row = await OrderItemsAPI.create({
      order_id,
      watch_id: it.watch_id,
      price: it.price,
    });
    createdItems.push(row);
  }

  // Best-effort: bump customer.total_spent. Failure here doesn't roll back the order.
  try {
    const profile = await CustomersAPI.get(customer_id);
    const newTotal = Number(profile.total_spent || 0) + finalTotal;
    await CustomersAPI.update(customer_id, {
      loyalty_tier: profile.loyalty_tier,
      total_spent: newTotal,
    });
  } catch (e) {
    // non-fatal
    // eslint-disable-next-line no-console
    console.warn('Could not update customer.total_spent:', e.displayMessage || e.message);
  }

  return { order, items: createdItems, total_amount: finalTotal };
}
