import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Auth.css';
import { useBag } from '../context/BagContext';
import PasswordInput from './PasswordInput';

function SignIn() {
  const navigate = useNavigate();
  const { login } = useBag();
  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const userData = await login(form.email, form.password);
      navigate('/products', { state: { user: userData } });
    } catch (err) {
      alert(`Sign in failed: ${err.displayMessage || 'Invalid email or password'}`);
      console.error('SignIn error:', err);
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
          <h1>Welcome Back</h1>
          <p className="auth-subtitle">Sign In to Your Private Collection</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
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
            <label htmlFor="password">Password</label>
            <PasswordInput
              id="password"
              name="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          <div className="auth-options">
            <label className="auth-remember">
              <input type="checkbox" /> Remember Me
            </label>
            <Link to="/forgot" className="auth-forgot">Forgot Password?</Link>
          </div>

          <button type="submit" className="auth-button" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className="auth-footer">
          New to LoopX? <Link to="/signup">Create an Account</Link>
        </p>
        <p className="auth-footer-secondary">
          <Link to="/">← Back to Home</Link>
        </p>
      </div>
    </div>
  );
}

export default SignIn;
