import React, { useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import './Navbar.css';
import { useBag } from '../context/BagContext';

/* ---------- Guest links (logged out) ---------- */
function GuestLinks() {
  return (
    <>
      <li className="navbar-item">
        <Link to="/signup" className="navbar-link">Sign Up</Link>
      </li>
      <li className="navbar-item">
        <Link to="/signin" className="navbar-link">Sign In</Link>
      </li>
    </>
  );
}

/* ---------- Profile icon (shared) ---------- */
function ProfileLink() {
  return (
    <li className="navbar-item">
      <Link to="/profile" className="navbar-profile" aria-label="View your profile">
        <svg
          viewBox="0 0 32 32" width="22" height="22"
          fill="none" stroke="currentColor" strokeWidth="1.5"
          strokeLinecap="round" strokeLinejoin="round"
        >
          <circle cx="16" cy="12" r="5" />
          <path d="M6 27c1.8-5 5.6-8 10-8s8.2 3 10 8" />
        </svg>
      </Link>
    </li>
  );
}

/* ---------- Sign-out (shared, for any logged-in user) ---------- */
function SignOutButton() {
  const { signOut } = useBag();
  const navigate = useNavigate();
  const handleSignOut = () => {
    signOut();
    navigate('/');
  };
  return (
    <li className="navbar-item">
      <button type="button" className="navbar-signout" onClick={handleSignOut}>
        Sign Out
      </button>
    </li>
  );
}

/* ---------- Customer-only: shopping bag with badge ---------- */
function BagButton() {
  const { count } = useBag();
  const bagRef = useRef(null);
  const prevCount = useRef(count);

  useEffect(() => {
    if (count > prevCount.current && bagRef.current) {
      bagRef.current.classList.remove('pulse');
      // eslint-disable-next-line no-unused-expressions
      void bagRef.current.offsetWidth;
      bagRef.current.classList.add('pulse');
    }
    prevCount.current = count;
  }, [count]);

  return (
    <li className="navbar-item">
      <Link
        to="/bag"
        ref={bagRef}
        className={`navbar-bag ${count > 0 ? 'has-items' : ''}`}
        aria-label={`View your bag, ${count} items`}
      >
        <svg
          className="bag-icon"
          viewBox="0 0 32 32" width="22" height="22"
          fill="none" stroke="currentColor" strokeWidth="1.4"
          strokeLinecap="round" strokeLinejoin="round"
        >
          <path d="M6 11h20l-1.6 16.2a2 2 0 0 1-2 1.8H9.6a2 2 0 0 1-2-1.8L6 11z" />
          <path d="M11 11V8a5 5 0 0 1 10 0v3" />
          <circle cx="16" cy="17" r="1.2" fill="currentColor" />
        </svg>
        <span className="bag-label">Bag</span>
        <span className="bag-count" aria-hidden="true">{count}</span>
      </Link>
    </li>
  );
}

/* ---------- Customer nav ---------- */
function CustomerLinks() {
  return (
    <>
      <li className="navbar-item">
        <Link to="/products" className="navbar-link">Collection</Link>
      </li>
      <ProfileLink />
      <BagButton />
      <SignOutButton />
    </>
  );
}

/* ---------- Concierge nav ---------- */
function ConciergeLinks() {
  return (
    <>
      <li className="navbar-item">
        <NavLink
          to="/products"
          end
          className={({ isActive }) =>
            `navbar-console ${isActive ? 'active' : ''}`
          }
          aria-label="Open concierge console"
          title="Concierge Console — orders, clients, and inventory"
        >
          <svg
            viewBox="0 0 24 24" width="16" height="16"
            fill="none" stroke="currentColor" strokeWidth="1.7"
            strokeLinecap="round" strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3"  y="3"  width="7" height="9" rx="1.2" />
            <rect x="14" y="3"  width="7" height="5" rx="1.2" />
            <rect x="14" y="12" width="7" height="9" rx="1.2" />
            <rect x="3"  y="16" width="7" height="5" rx="1.2" />
          </svg>
          <span>Console</span>
        </NavLink>
      </li>
      <li className="navbar-item">
        <span className="navbar-role-pill" aria-label="Signed in as Concierge">
          Concierge
        </span>
      </li>
      <ProfileLink />
      <SignOutButton />
    </>
  );
}

/* ---------- Admin nav ---------- */
function AdminLinks() {
  return (
    <>
      <li className="navbar-item">
        <NavLink
          to="/admin"
          end
          className={({ isActive }) =>
            `navbar-console ${isActive ? 'active' : ''}`
          }
          aria-label="Open admin console"
          title="Admin Console — full CRUD across the platform"
        >
          <svg
            viewBox="0 0 24 24" width="16" height="16"
            fill="none" stroke="currentColor" strokeWidth="1.7"
            strokeLinecap="round" strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          <span>Admin</span>
        </NavLink>
      </li>
      <li className="navbar-item">
        <span className="navbar-role-pill" aria-label="Signed in as Admin">
          Admin
        </span>
      </li>
      <ProfileLink />
      <SignOutButton />
    </>
  );
}

function Navbar() {
  const { user } = useBag();
  const role = user?.role;

  let links;
  if (!user) {
    links = <GuestLinks />;
  } else if (role === 'admin') {
    links = <AdminLinks />;
  } else if (role === 'concierge') {
    links = <ConciergeLinks />;
  } else {
    links = <CustomerLinks />;
  }

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          LoopX
        </Link>
        <ul className="navbar-menu">{links}</ul>
      </div>
    </nav>
  );
}

export default Navbar;
