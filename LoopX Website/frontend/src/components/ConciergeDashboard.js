import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import './ConciergeDashboard.css';
import { CustomersAPI, OrdersAPI, WatchesAPI, ConciergesAPI } from '../utils/api';
import { buildMatcher } from '../utils/searchQuery';

const formatCurrency = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
    .format(Number(n) || 0);

const STATUS_FLOW = ['Pending', 'Authenticating', 'Shipped', 'Delivered'];

function ConciergeDashboard({ user }) {
  const firstName = (user.name || 'Concierge').split(' ')[0];

  const [customers, setCustomers] = useState([]);
  const [concierges, setConcierges] = useState([]);
  const [orders, setOrders]       = useState([]);
  const [watches, setWatches]     = useState([]);
  // `loading` is still set during reload but unused in the UI now that the
  // manual Refresh button has been replaced by a live dropdown filter.
  const [, setLoading]            = useState(true);
  const [error, setError]         = useState('');
  const [tab, setTab]             = useState('orders');
  const [statusFilter, setStatusFilter] = useState('All');
  const [tabFilter, setTabFilter]       = useState('All');
  const [search, setSearch]       = useState('');
  const [busyOrderId, setBusyOrderId] = useState(null);

  const reload = async () => {
    setLoading(true);
    setError('');
    try {
      const [cs, os, ws, cn] = await Promise.all([
        CustomersAPI.allProfiles(),  // view_customer_profiles
        OrdersAPI.list(),
        WatchesAPI.list(),
        ConciergesAPI.list(),
      ]);
      setCustomers(cs);
      setOrders(os);
      setWatches(ws);
      setConcierges(cn);
    } catch (e) {
      setError(e.displayMessage || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { reload(); }, []);

  // Reset per-tab dropdown when switching tabs so a stale value doesn't blank
  // the table.
  useEffect(() => { setTabFilter('All'); }, [tab]);

  // -------- Derived metrics ----------
  const stats = useMemo(() => {
    const totalRevenue = orders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const pending      = orders.filter((o) => o.status === 'Pending').length;
    const inAuth       = orders.filter((o) => o.status === 'Authenticating').length;
    const shipped      = orders.filter((o) => o.status === 'Shipped').length;
    const delivered    = orders.filter((o) => o.status === 'Delivered').length;
    const lowStock     = watches.filter((w) => Number(w.stock_count) <= 2).length;
    return { totalRevenue, pending, inAuth, shipped, delivered, lowStock };
  }, [orders, watches]);

  const customerMap = useMemo(() => {
    const m = new Map();
    customers.forEach((c) => m.set(c.user_id, c));
    return m;
  }, [customers]);

  const conciergeMap = useMemo(() => {
    const m = new Map();
    concierges.forEach((c) => m.set(c.user_id, c));
    return m;
  }, [concierges]);

  const visibleOrders = useMemo(() => {
    const match = buildMatcher(search, {
      id:       (o) => `lx-${String(o.order_id).padStart(5, '0')} #${o.order_id}`,
      order:    (o) => `lx-${String(o.order_id).padStart(5, '0')}`,
      status:   (o) => o.status,
      payment:  (o) => o.payment_method,
      total:    (o) => String(o.total_amount ?? ''),
      client:   (o) => customerMap.get(o.customer_id)?.full_name,
      customer: (o) => customerMap.get(o.customer_id)?.full_name,
      email:    (o) => customerMap.get(o.customer_id)?.email,
      reviewer: (o) => o.concierge_id ? conciergeMap.get(o.concierge_id)?.full_name : '',
      city:     (o) => o.billing_city,
      country:  (o) => o.billing_country,
    });
    return orders
      .filter((o) => statusFilter === 'All' || o.status === statusFilter)
      .filter((o) => tabFilter === 'All' || o.payment_method === tabFilter)
      .filter(match)
      .sort((a, b) => new Date(b.order_date || 0) - new Date(a.order_date || 0));
  }, [orders, statusFilter, tabFilter, search, customerMap, conciergeMap]);

  const visibleCustomers = useMemo(() => {
    const match = buildMatcher(search, {
      id:    (c) => `#${c.user_id}`,
      name:  (c) => c.full_name,
      email: (c) => c.email,
      phone: (c) => c.phone,
      tier:  (c) => c.loyalty_tier,
      spent: (c) => String(c.total_spent ?? ''),
    });
    return customers.filter(match)
      .filter((c) => tabFilter === 'All' || (c.loyalty_tier || 'Silver') === tabFilter);
  }, [customers, search, tabFilter]);

  const visibleWatches = useMemo(() => {
    const match = buildMatcher(search, {
      id:        (w) => `#${w.watch_id}`,
      model:     (w) => w.model_name,
      ref:       (w) => w.reference_number,
      condition: (w) => w.watch_condition,
      price:     (w) => String(w.price ?? ''),
      stock:     (w) => String(w.stock_count ?? ''),
    });
    return watches.filter(match)
      .filter((w) => tabFilter === 'All' || w.watch_condition === tabFilter);
  }, [watches, search, tabFilter]);

  // -------- Actions ----------
  const advanceStatus = async (order) => {
    const idx = STATUS_FLOW.indexOf(order.status);
    if (idx < 0 || idx >= STATUS_FLOW.length - 1) return;
    const next = STATUS_FLOW[idx + 1];
    setBusyOrderId(order.order_id);
    try {
      // Send the FULL row back with only `status` overridden — the backend's
      // UPDATE sets every column, so any field omitted here would be wiped to NULL.
      await OrdersAPI.update(order.order_id, {
        customer_id:          order.customer_id,
        concierge_id:         user.concierge_id || user.user_id,
        total_amount:         order.total_amount,
        payment_method:       order.payment_method,
        street_address:       order.street_address,
        billing_city:         order.billing_city,
        billing_zip:          order.billing_zip,
        billing_country:      order.billing_country,
        installment_plan_id:  order.installment_plan_id,
        installment_months:   order.installment_months,
        installment_monthly:  order.installment_monthly,
        installment_interest: order.installment_interest,
        status:               next,
      });
      setOrders((prev) => prev.map((o) =>
        o.order_id === order.order_id
          ? { ...o, status: next, concierge_id: user.concierge_id || user.user_id }
          : o
      ));
    } catch (e) {
      alert(`Failed to advance order: ${e.displayMessage || e.message}`);
    } finally {
      setBusyOrderId(null);
    }
  };

  // -------- Render ----------
  return (
    <div className="concierge-page">
      <header className="concierge-hero">
        <span className="concierge-eyebrow">✦ Concierge Console</span>
        <h1>Good day, {firstName}.</h1>
        <p className="concierge-tagline">
          Steward every client's collection &mdash; review orders, advance authentication,
          and source pieces from the atelier.
        </p>
      </header>

      <section className="concierge-stats">
        <div className="stat-card">
          <span className="stat-label">Total Revenue</span>
          <strong>{formatCurrency(stats.totalRevenue)}</strong>
          <span className="stat-sub">{orders.length} order{orders.length !== 1 ? 's' : ''}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Awaiting Action</span>
          <strong>{stats.pending + stats.inAuth}</strong>
          <span className="stat-sub">
            {stats.pending} pending · {stats.inAuth} authenticating
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">In Transit / Done</span>
          <strong>{stats.shipped + stats.delivered}</strong>
          <span className="stat-sub">
            {stats.shipped} shipped · {stats.delivered} delivered
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Clients</span>
          <strong>{customers.length}</strong>
          <span className="stat-sub">
            {stats.lowStock > 0
              ? `${stats.lowStock} watch${stats.lowStock !== 1 ? 'es' : ''} low stock`
              : 'inventory healthy'}
          </span>
        </div>
      </section>

      <nav className="concierge-tabs" role="tablist">
        {[
          { id: 'orders',    label: 'Orders' },
          { id: 'clients',   label: 'Clients' },
          { id: 'inventory', label: 'Inventory' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`concierge-tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="concierge-toolbar">
        <input
          type="search"
          placeholder={
            tab === 'orders' ? 'Search by order, client, status…'
            : tab === 'clients' ? 'Search clients…'
            : 'Search watches…'
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="concierge-search"
        />
        {tab === 'orders' && (
          <div className="concierge-filters">
            {['All', ...STATUS_FLOW].map((s) => (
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
        {(() => {
          const TAB_FILTERS = {
            orders:    { label: 'Payment',   options: ['Credit Card', 'Bank Transfer', 'Cash', 'Crypto'] },
            clients:   { label: 'Tier',      options: ['Silver', 'Gold', 'Platinum'] },
            inventory: { label: 'Condition', options: ['New', 'Pre-owned', 'Vintage'] },
          };
          const cfg = TAB_FILTERS[tab];
          if (!cfg) return null;
          return (
            <select
              className="admin-filter-select"
              value={tabFilter}
              onChange={(e) => setTabFilter(e.target.value)}
              aria-label={`Filter by ${cfg.label}`}
            >
              <option value="All">All {cfg.label}s</option>
              {cfg.options.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          );
        })()}
      </div>

      {error && <div className="concierge-error">{error}</div>}

      {tab === 'orders' && (
        <section className="concierge-card">
          <div className="concierge-table-wrap">
            <table className="concierge-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Reviewed By</th>
                  <th aria-label="Actions"></th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.length === 0 && (
                  <tr><td colSpan={8} className="empty">No orders match.</td></tr>
                )}
                {visibleOrders.map((o) => {
                  const c = customerMap.get(o.customer_id);
                  const reviewer = o.concierge_id ? conciergeMap.get(o.concierge_id) : null;
                  const statusIdx = STATUS_FLOW.indexOf(o.status);
                  const canAdvance = statusIdx >= 0 && statusIdx < STATUS_FLOW.length - 1;
                  return (
                    <tr key={o.order_id}>
                      <td className="mono">LX-{String(o.order_id).padStart(5, '0')}</td>
                      <td>
                        {c ? (
                          <>
                            <div>{c.full_name}</div>
                            <div className="muted">{c.email}</div>
                          </>
                        ) : <span className="muted">#{o.customer_id}</span>}
                      </td>
                      <td>{o.order_date ? new Date(o.order_date).toLocaleDateString() : '—'}</td>
                      <td>{formatCurrency(o.total_amount)}</td>
                      <td>{o.payment_method || '—'}</td>
                      <td>
                        <span className={`status-pill status-${(o.status || '').toLowerCase()}`}>
                          {o.status}
                        </span>
                      </td>
                      <td>
                        {reviewer
                          ? reviewer.full_name
                          : <span className="muted">—</span>}
                      </td>
                      <td>
                        {canAdvance && (
                          <button
                            type="button"
                            className="concierge-action"
                            onClick={() => advanceStatus(o)}
                            disabled={busyOrderId === o.order_id}
                          >
                            {busyOrderId === o.order_id
                              ? '…'
                              : `Advance → ${STATUS_FLOW[statusIdx + 1]}`}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'clients' && (
        <section className="concierge-card">
          <div className="concierge-table-wrap">
            <table className="concierge-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Tier</th>
                  <th>Total Spent</th>
                </tr>
              </thead>
              <tbody>
                {visibleCustomers.length === 0 && (
                  <tr><td colSpan={5} className="empty">No clients match.</td></tr>
                )}
                {visibleCustomers.map((c) => (
                  <tr key={c.user_id}>
                    <td>{c.full_name}</td>
                    <td>{c.email}</td>
                    <td className="muted">{c.phone || '—'}</td>
                    <td>
                      <span className={`tier-pill tier-${(c.loyalty_tier || 'silver').toLowerCase()}`}>
                        {c.loyalty_tier || 'Silver'}
                      </span>
                    </td>
                    <td>{formatCurrency(c.total_spent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'inventory' && (
        <section className="concierge-card">
          <div className="concierge-table-wrap">
            <table className="concierge-table">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Reference</th>
                  <th>Condition</th>
                  <th>Price</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody>
                {visibleWatches.length === 0 && (
                  <tr><td colSpan={5} className="empty">No watches match.</td></tr>
                )}
                {visibleWatches.map((w) => {
                  const stock = Number(w.stock_count);
                  const stockClass = stock === 0 ? 'oos' : stock <= 2 ? 'low' : 'ok';
                  return (
                    <tr key={w.watch_id}>
                      <td>{w.model_name}</td>
                      <td className="mono muted">{w.reference_number || '—'}</td>
                      <td>{w.watch_condition}</td>
                      <td>{formatCurrency(w.price)}</td>
                      <td><span className={`stock-pill stock-${stockClass}`}>{stock}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <footer className="concierge-footer-actions">
        <Link to="/profile" className="concierge-link-btn ghost">View My Profile</Link>
      </footer>
    </div>
  );
}

export default ConciergeDashboard;
