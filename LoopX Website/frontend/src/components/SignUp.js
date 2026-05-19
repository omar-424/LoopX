import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Auth.css';
import { useBag } from '../context/BagContext';
import PasswordInput from './PasswordInput';
import { validatePassword, PASSWORD_MIN_LENGTH } from '../utils/englishValidation';

const initialCustomer = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: ''
};

const initialConcierge = {
  fullName: '',
  email: '',
  phone: '',
  expertiseArea: '',
  yearsExperience: '',
  password: '',
  confirmPassword: ''
};

// Egyptian mobile format: +20 1XX XXX XXXX (11 digits, starting with 1)
const formatEgyptianPhone = (value) => {
  const digits = value.replace(/\D/g, '').replace(/^20/, '').replace(/^0/, '').slice(0, 10);
  if (!digits) return '';
  const parts = [];
  parts.push('+20');
  parts.push(digits.slice(0, 3));
  if (digits.length >= 4) parts.push(digits.slice(3, 6));
  if (digits.length >= 7) parts.push(digits.slice(6, 10));
  return parts.join(' ').trim();
};

function SignUp() {
  const navigate = useNavigate();
  const { register } = useBag();
  const [role, setRole] = useState('customer');
  const [customerForm, setCustomerForm] = useState(initialCustomer);
  const [conciergeForm, setConciergeForm] = useState(initialConcierge);
  const [submitting, setSubmitting] = useState(false);

  const form = role === 'customer' ? customerForm : conciergeForm;
  const setForm = role === 'customer' ? setCustomerForm : setConciergeForm;

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextValue = name === 'phone' ? formatEgyptianPhone(value) : value;
    setForm({ ...form, [name]: nextValue });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Enforce LoopX password policy (min 8 chars, no spaces). Mirrors the
    // DB CHECK constraint chk_users_password_min8 on users.password.
    const pwError = validatePassword(form.password);
    if (pwError) {
      alert(pwError);
      return;
    }

    if (form.password !== form.confirmPassword) {
      alert('Passwords do not match.');
      return;
    }

    // Validate concierge years_experience as a non-negative integer
    if (role === 'concierge') {
      const yrs = Number(conciergeForm.yearsExperience);
      if (!Number.isInteger(yrs) || yrs < 0) {
        alert('Years of experience must be a non-negative integer.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const userData = await register({
        full_name: form.fullName,
        email: form.email,
        phone: form.phone,
        password: form.password,
        role,
        concierge: role === 'concierge'
          ? {
              // Direct schema columns (concierges table)
              expertise_area: conciergeForm.expertiseArea.trim(),
              years_experience: Number(conciergeForm.yearsExperience),
            }
          : null,
      });
      navigate('/products', { state: { user: userData } });
    } catch (err) {
      alert(`Sign up failed: ${err.displayMessage || 'Failed to create account'}`);
      console.error('SignUp error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <span className="auth-brand">LoopX</span>
          <div className="auth-divider">
            <span className="auth-divider-line"></span>
            <span className="auth-divider-icon">◆</span>
            <span className="auth-divider-line"></span>
          </div>
          <h1>Create Your Account</h1>
          <p className="auth-subtitle">Join the World's Most Distinguished Collectors</p>
        </div>

        <div className="role-toggle" role="tablist" aria-label="Account type">
          <button
            type="button"
            role="tab"
            aria-selected={role === 'customer'}
            className={`role-option ${role === 'customer' ? 'active' : ''}`}
            onClick={() => setRole('customer')}
          >
            <span className="role-icon">◈</span>
            <span className="role-label">Customer</span>
            <span className="role-desc">Collect & own</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={role === 'concierge'}
            className={`role-option ${role === 'concierge' ? 'active' : ''}`}
            onClick={() => setRole('concierge')}
          >
            <span className="role-icon">✦</span>
            <span className="role-label">Concierge</span>
            <span className="role-desc">Serve & source</span>
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} key={role}>
          <div className="auth-field">
            <label htmlFor="fullName">Full Name</label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              placeholder="Enter your full name"
              value={form.fullName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="phone">Phone Number</label>
            <input
              type="tel"
              id="phone"
              name="phone"
              placeholder="+20 1XX XXX XXXX"
              value={form.phone}
              onChange={handleChange}
              inputMode="numeric"
              pattern="\+20 1[0-9]{2} [0-9]{3} [0-9]{4}"
              title="Enter an Egyptian mobile number: +20 1XX XXX XXXX"
              required
            />
          </div>

          {role === 'concierge' && (
            <>
              <div className="auth-row">
                <div className="auth-field">
                  <label htmlFor="expertiseArea">Expertise Area</label>
                  <input
                    type="text"
                    id="expertiseArea"
                    name="expertiseArea"
                    placeholder="e.g. Swiss Movements"
                    value={conciergeForm.expertiseArea}
                    onChange={handleChange}
                    maxLength={100}
                    required
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="yearsExperience">Years of Experience</label>
                  <input
                    type="number"
                    id="yearsExperience"
                    name="yearsExperience"
                    placeholder="e.g. 5"
                    value={conciergeForm.yearsExperience}
                    onChange={handleChange}
                    min="0"
                    max="80"
                    step="1"
                    inputMode="numeric"
                    required
                  />
                </div>
              </div>
            </>
          )}

          <div className="auth-field">
            <label htmlFor="password">Password</label>
            <PasswordInput
              id="password"
              name="password"
              placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
              value={form.password}
              onChange={handleChange}
              minLength={PASSWORD_MIN_LENGTH}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              placeholder="Re-enter your password"
              value={form.confirmPassword}
              onChange={handleChange}
              minLength={PASSWORD_MIN_LENGTH}
              required
            />
          </div>

          <button type="submit" className="auth-button" disabled={submitting}>
            {submitting
              ? 'Submitting…'
              : role === 'customer' ? 'Create Account' : 'Apply as Concierge'}
          </button>
        </form>

        <p className="auth-footer">
          Already a member? <Link to="/signin">Sign In</Link>
        </p>
        <p className="auth-footer-secondary">
          <Link to="/">← Back to Home</Link>
        </p>
      </div>
    </div>
  );
}

export default SignUp;
