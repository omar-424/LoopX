import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import './Profile.css';
import { useBag } from '../context/BagContext';
import WatchPreview from './WatchPreview';
import { CustomersAPI, ConciergesAPI, UsersAPI } from '../utils/api';

function Profile() {
  const { user, items, signOut } = useBag();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null); // schema-backed payload
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);

    const load = async () => {
      try {
        if (user.role === 'customer' && user.customer_id) {
          // From SQL view: { user_id, full_name, email, loyalty_tier, total_spent, phone }
          const data = await CustomersAPI.profile(user.customer_id);
          if (!cancelled) setProfile({ kind: 'customer', ...data });
        } else if (user.role === 'concierge' && user.concierge_id) {
          // From concierges table: { user_id, expertise_area, years_experience }
          const data = await ConciergesAPI.get(user.concierge_id);
          if (!cancelled) setProfile({ kind: 'concierge', ...data });
        } else if (user.role === 'admin' && user.user_id) {
          // Admins have no role-specific table — pull straight from users.
          const data = await UsersAPI.get(user.user_id);
          if (!cancelled) setProfile({ kind: 'admin', ...data });
        }
      } catch (e) {
        console.warn('Profile fetch failed:', e.displayMessage || e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [user]);

  if (!user) {
    return <Navigate to="/signin" replace />;
  }

  const isConcierge = user.role === 'concierge';
  const isAdmin     = user.role === 'admin';
  const initials = (user.name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase() || 'LX';

  // Resolve display fields from the role-specific profile payload, falling
  // back to the lightweight session user from auth when the API hasn't
  // returned yet (or returns NULLs from the underlying view).
  const displayName  = profile?.full_name        || user.name  || '—';
  const displayEmail = profile?.email            || user.email || '—';
  const displayPhone = profile?.phone            || user.phone || '';
  const loyaltyTier  = profile?.loyalty_tier     || 'Silver';
  const totalSpent   = profile?.total_spent;
  const expertise    = profile?.expertise_area   || '';
  const yearsExp     = profile?.years_experience;

  const handleSignOut = () => {
    signOut();
    navigate('/');
  };

  return (
    <div className="profile-page">
      <section className="profile-hero">
        <div className="profile-avatar" aria-hidden="true">
          {initials}
        </div>
        <span className="profile-role-badge">
          {isAdmin
            ? '❖ Administrator'
            : isConcierge ? '✦ Concierge' : '◈ Private Collector'}
        </span>
        <h1>{user.name || 'LoopX Member'}</h1>
        <p className="profile-tagline">
          {isAdmin
            ? 'Your administrative command center — oversee every account, order, and timepiece.'
            : isConcierge
              ? 'Your concierge dashboard — sourcing excellence for discerning clients.'
              : 'Your personal gateway to the LoopX atelier.'}
        </p>
      </section>

      <section className="profile-grid">
        <div className="profile-card">
          <span className="profile-card-eyebrow">Account Details</span>
          <h3>Contact</h3>
          <ul className="profile-list">
            <li><span>Name</span>{displayName}</li>
            <li><span>Email</span>{displayEmail}</li>
            {displayPhone && (
              <li><span>Phone</span>{displayPhone}</li>
            )}
            <li><span>Role</span>{isAdmin ? 'Administrator' : isConcierge ? 'Concierge' : 'Customer'}</li>
            {loading && <li><span>Status</span>Loading…</li>}
          </ul>
        </div>

        {isAdmin ? (
          <div className="profile-card">
            <span className="profile-card-eyebrow">Platform Access</span>
            <h3>Administrator Privileges</h3>
            <ul className="profile-list">
              <li><span>Customers</span>Full CRUD</li>
              <li><span>Concierges</span>Full CRUD</li>
              <li><span>Orders</span>Full CRUD</li>
              <li><span>Watches</span>Full CRUD</li>
            </ul>
            <p className="profile-note">
              Manage every account, order, and timepiece across the LoopX platform from the Admin Console.
            </p>
          </div>
        ) : isConcierge ? (
          <div className="profile-card">
            <span className="profile-card-eyebrow">Professional Profile</span>
            <h3>Concierge Credentials</h3>
            <ul className="profile-list">
              <li><span>Expertise Area</span>{expertise || (loading ? 'Loading…' : 'Not specified')}</li>
              <li><span>Years Experience</span>{
                yearsExp != null && yearsExp !== ''
                  ? `${yearsExp} year${Number(yearsExp) === 1 ? '' : 's'}`
                  : (loading ? 'Loading…' : '—')
              }</li>
            </ul>
            <p className="profile-note">
              Serve discerning clients with bespoke sourcing, authentication, and white-glove delivery.
            </p>
          </div>
        ) : (
          <div className="profile-card">
            <span className="profile-card-eyebrow">Your Atelier</span>
            <h3>Collection Snapshot</h3>
            <ul className="profile-list">
              <li><span>Pieces in Bag</span>{items.length}</li>
              <li><span>Loyalty Tier</span>{loyaltyTier}</li>
              <li><span>Total Spent</span>{totalSpent != null
                ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
                    .format(Number(totalSpent))
                : (loading ? 'Loading…' : '—')}</li>
            </ul>
            <p className="profile-note">
              Your curated pieces and concierge service are all managed here.
            </p>
          </div>
        )}

        <div className="profile-card profile-card-wide">
          <span className="profile-card-eyebrow">
            {isAdmin ? 'Operations' : isConcierge ? 'Operations' : 'Recent Activity'}
          </span>
          <h3>
            {isAdmin
              ? 'Run the LoopX platform from the Admin Console'
              : isConcierge
                ? 'Manage clients & orders from the Console'
                : items.length === 0
                  ? 'No pieces reserved yet'
                  : `${items.length} piece${items.length > 1 ? 's' : ''} pending review`}
          </h3>
          {isAdmin ? (
            <p className="profile-empty">
              The Admin Console centralises customers, concierges, orders, and watches with full create,
              read, update, and delete operations — plus live revenue and inventory metrics.
            </p>
          ) : isConcierge ? (
            <p className="profile-empty">
              Your Concierge Console offers a live overview of orders, client directory, and inventory.
              Advance order statuses through Authentication → Shipped → Delivered with one click.
            </p>
          ) : items.length === 0 ? (
            <p className="profile-empty">
              Begin by exploring the atelier. Each piece you reserve will appear here.
            </p>
          ) : (
            <ul className="profile-items">
              {items.slice(0, 4).map((item) => (
                <li key={item.lineId}>
                  <div className="profile-item-preview">
                    <WatchPreview customization={item.customization || {}} styleId={item.style} />
                  </div>
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.customization?.caseMetal} · {item.customization?.size}</span>
                  </div>
                  <em>{item.price}</em>
                </li>
              ))}
            </ul>
          )}
          <div className="profile-actions">
            <Link to={isAdmin ? '/admin' : '/products'} className="profile-btn primary">
              {isAdmin ? 'Open Admin Console' : isConcierge ? 'Open Concierge Console' : 'Explore Atelier'}
            </Link>
            {!isConcierge && !isAdmin && (
              <Link to="/bag" className="profile-btn ghost">
                View Bag
              </Link>
            )}
            <button type="button" className="profile-btn ghost danger" onClick={handleSignOut}>
              Sign Out
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Profile;
