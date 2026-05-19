import React, { useState, useMemo } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import './Checkout.css';
import { useBag } from '../context/BagContext';

const parsePrice = (price) => {
  if (!price) return 0;
  const match = String(price).replace(/[^0-9.]/g, '');
  return parseFloat(match) || 0;
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(amount);

const formatCardNumber = (value) =>
  value
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ');

const formatExpiry = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length < 3) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
};

const detectCardBrand = (digits) => {
  const d = digits.replace(/\D/g, '');
  if (/^4/.test(d)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'Mastercard';
  if (/^3[47]/.test(d)) return 'Amex';
  if (/^6(?:011|5)/.test(d)) return 'Discover';
  return '';
};

const INSTALLMENT_PLANS = [
  { id: 'full', label: 'Pay in Full', months: 1, rate: 0, note: 'No interest' },
  { id: '3m', label: '3 Months', months: 3, rate: 0, note: '0% APR · Complimentary' },
  { id: '6m', label: '6 Months', months: 6, rate: 0.018, note: '1.8% APR' },
  { id: '12m', label: '12 Months', months: 12, rate: 0.036, note: '3.6% APR' },
  { id: '24m', label: '24 Months', months: 24, rate: 0.048, note: '4.8% APR · Extended' }
];

function Checkout() {
  const { items, clearBag, user, submitOrder } = useBag();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    cardBrand: 'Visa',
    cardName: user?.name || '',
    cardNumber: '',
    expiry: '',
    cvc: '',
    streetAddress: '',
    billingCity: '',
    billingCountry: 'Egypt',
    billingZip: ''
  });
  const [plan, setPlan] = useState('full');
  const [processing, setProcessing] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [orderRef, setOrderRef] = useState('');
  // Snapshot of what was actually persisted to MySQL (orders row).
  // Used by the success view because the bag is cleared on submit, which
  // would otherwise zero out every derived total.
  const [orderSnapshot, setOrderSnapshot] = useState(null);
  const [errors, setErrors] = useState({});
  const [showConfirm, setShowConfirm] = useState(false);

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + parsePrice(i.price), 0),
    [items]
  );
  const concierge = Math.round(subtotal * 0.02);
  const baseTotal = subtotal + concierge;
  const selectedPlan = INSTALLMENT_PLANS.find((p) => p.id === plan) || INSTALLMENT_PLANS[0];
  const interest = Math.round(baseTotal * selectedPlan.rate);
  const grandTotal = baseTotal + interest;
  const monthlyAmount = grandTotal / selectedPlan.months;

  if (items.length === 0 && !confirmed) {
    return <Navigate to="/bag" replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    let next = value;
    if (name === 'cardNumber') next = formatCardNumber(value);
    else if (name === 'expiry') next = formatExpiry(value);
    else if (name === 'cvc') next = value.replace(/\D/g, '').slice(0, 3);
    setForm((prev) => ({ ...prev, [name]: next }));
  };

  const validate = () => {
    const e = {};
    const digits = form.cardNumber.replace(/\s/g, '');
    if (digits.length < 13 || digits.length > 16) e.cardNumber = 'Enter a valid card number';
    if (!form.cardName.trim()) e.cardName = 'Cardholder name is required';
    if (!/^\d{2}\/\d{2}$/.test(form.expiry)) e.expiry = 'MM/YY';
    else {
      const [mm] = form.expiry.split('/').map(Number);
      if (mm < 1 || mm > 12) e.expiry = 'Invalid month';
    }
    if (form.cvc.length !== 3) e.cvc = 'CVC must be 3 digits';
    if (!form.streetAddress.trim()) e.streetAddress = 'Street address required';
    if (!form.billingCity.trim()) e.billingCity = 'City required';
    if (!form.billingZip.trim()) e.billingZip = 'Zip required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setShowConfirm(true);
  };

  const handleConfirmPayment = async () => {
    setShowConfirm(false);
    setProcessing(true);
    try {
      // Map UI card brand to schema's orders.payment_method ENUM.
      const payment_method =
        form.cardBrand === 'Bank Transfer' ? 'Bank Transfer' : 'Credit Card';

      const billing = {
        address: form.streetAddress.trim(),
        city:    form.billingCity.trim(),
        zip:     form.billingZip.trim(),
        country: form.billingCountry,
      };

      const installment = {
        plan_id:  selectedPlan.id,                         // 'full' | '3m' | '6m' | '12m' | '24m'
        months:   selectedPlan.months,                     // 1 | 3 | 6 | 12 | 24
        monthly:  Number(monthlyAmount.toFixed(2)),        // numeric for DECIMAL(12,2)
        interest: Number(interest.toFixed(2)),
      };

      let ref;
      let persisted;
      if (user?.customer_id) {
        // Persist to MySQL: orders + order_items (only items with real watch_id are inserted).
        // grandTotal includes subtotal + concierge fee + financing interest, mirroring
        // the figure shown in the success view, so orders.total_amount stays truthful
        // even when the catalogue has no real watch_id rows yet.
        const result = await submitOrder({
          payment_method,
          billing,
          installment,
          total_amount: grandTotal,
        });
        const o = result.order; // mirrors the orders row that was just inserted
        ref = `LX-${String(o.order_id).padStart(5, '0')}`;
        persisted = {
          orderId:           o.order_id,
          planLabel:         selectedPlan.label,
          planMonths:        Number(o.installment_months)  || selectedPlan.months,
          monthlyAmount:     Number(o.installment_monthly) || monthlyAmount,
          totalAmount:       Number(o.total_amount)        || grandTotal,
          paymentMethod:     o.payment_method              || payment_method,
          cardBrand:         brand,
          cardLast4:         last4,
        };
      } else {
        // Guest fallback (no customer_id): keep the demo reference and snapshot from form state.
        ref = 'LX-' + Math.random().toString(36).slice(2, 8).toUpperCase();
        persisted = {
          orderId:       null,
          planLabel:     selectedPlan.label,
          planMonths:    selectedPlan.months,
          monthlyAmount: monthlyAmount,
          totalAmount:   grandTotal,
          paymentMethod: payment_method,
          cardBrand:     brand,
          cardLast4:     last4,
        };
        clearBag();
      }
      setOrderRef(ref);
      setOrderSnapshot(persisted);
      setConfirmed(true);
    } catch (err) {
      alert(`Payment failed: ${err.displayMessage || err.message}`);
      console.error('Checkout error:', err);
    } finally {
      setProcessing(false);
    }
  };

  const detectedBrand = detectCardBrand(form.cardNumber);
  const brand = detectedBrand || form.cardBrand;
  const last4 = form.cardNumber.replace(/\s/g, '').slice(-4);

  if (confirmed) {
    const snap = orderSnapshot || {
      planLabel:     selectedPlan.label,
      planMonths:    selectedPlan.months,
      monthlyAmount: monthlyAmount,
      totalAmount:   grandTotal,
      paymentMethod: form.cardBrand,
      cardBrand:     brand,
      cardLast4:     last4,
    };
    return (
      <div className="checkout-page">
        <section className="checkout-success">
          <span className="checkout-success-watch" aria-hidden="true">
            <svg viewBox="0 0 120 120" width="120" height="120">
              <defs>
                <linearGradient id="thx-gold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#F0C040" />
                  <stop offset="50%" stopColor="#C9A84C" />
                  <stop offset="100%" stopColor="#8B6F2E" />
                </linearGradient>
                <radialGradient id="thx-dial" cx="0.5" cy="0.4" r="0.6">
                  <stop offset="0%" stopColor="#1a1a1a" />
                  <stop offset="100%" stopColor="#050505" />
                </radialGradient>
              </defs>
              {/* strap top */}
              <rect x="48" y="2" width="24" height="18" rx="3" fill="url(#thx-gold)" opacity="0.85" />
              {/* strap bottom */}
              <rect x="48" y="100" width="24" height="18" rx="3" fill="url(#thx-gold)" opacity="0.85" />
              {/* crown */}
              <rect x="96" y="56" width="6" height="8" fill="url(#thx-gold)" />
              {/* case */}
              <circle cx="60" cy="60" r="40" fill="url(#thx-gold)" />
              <circle cx="60" cy="60" r="34" fill="url(#thx-dial)" stroke="#8B6F2E" strokeWidth="0.5" />
              {/* hour markers */}
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
                const angle = (i * 30 - 90) * (Math.PI / 180);
                const x1 = 60 + Math.cos(angle) * 30;
                const y1 = 60 + Math.sin(angle) * 30;
                const x2 = 60 + Math.cos(angle) * 26;
                const y2 = 60 + Math.sin(angle) * 26;
                return (
                  <line
                    key={i}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="url(#thx-gold)"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                );
              })}
              {/* hands */}
              <line x1="60" y1="60" x2="60" y2="38" stroke="url(#thx-gold)" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="60" y1="60" x2="76" y2="60" stroke="url(#thx-gold)" strokeWidth="2" strokeLinecap="round" />
              <circle cx="60" cy="60" r="2.5" fill="url(#thx-gold)" />
            </svg>
          </span>
          <h1>Thanks For Trusting Us With Your Time</h1>
          <p className="checkout-success-text">
            Your payment has been authorized. A dedicated concierge will reach out within 24 hours
            to arrange private fittings and white-glove delivery.
          </p>
          <ul className="checkout-success-summary">
            <li>
              <span>Order Reference</span>
              <strong>{orderRef}</strong>
            </li>
            <li>
              <span>Plan</span>
              <strong>{snap.planLabel}</strong>
            </li>
            {snap.planMonths > 1 && (
              <li>
                <span>Monthly Installment</span>
                <strong>{formatCurrency(snap.monthlyAmount)}</strong>
              </li>
            )}
            <li>
              <span>Card</span>
              <strong>{snap.cardBrand ? `${snap.cardBrand} ` : ''}•••• {snap.cardLast4 || '----'}</strong>
            </li>
            <li>
              <span>Total Charged</span>
              <strong>{formatCurrency(snap.totalAmount)}</strong>
            </li>
          </ul>
          <div className="checkout-success-actions">
            <Link to="/products" className="checkout-btn primary">Continue Browsing</Link>
            <Link to="/profile" className="checkout-btn ghost">View Profile</Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <header className="checkout-header">
        <span className="checkout-eyebrow">Secure Checkout</span>
        <div className="checkout-ornament">
          <span className="checkout-line"></span>
          <span className="checkout-diamond">◆</span>
          <span className="checkout-line"></span>
        </div>
        <h1>Payment & Billing</h1>
        <p className="checkout-subtitle">
          All transactions are encrypted end-to-end and processed by LoopX Swiss Treasury.
        </p>
      </header>

      <form className="checkout-layout" onSubmit={handleSubmit} noValidate>
        <div className="checkout-main">
          {/* Card details */}
          <section className="checkout-section">
            <h2>Card Details</h2>

            <div className="card-brand-picker" role="radiogroup" aria-label="Card issuer">
              {['Visa', 'Mastercard', 'Amex', 'Discover'].map((b) => (
                <button
                  key={b}
                  type="button"
                  role="radio"
                  aria-checked={form.cardBrand === b}
                  className={`card-brand-option ${form.cardBrand === b ? 'active' : ''}`}
                  onClick={() => setForm((prev) => ({ ...prev, cardBrand: b }))}
                >
                  {b}
                </button>
              ))}
            </div>

            <div className="card-preview" aria-hidden="true">
              <div className="card-preview-top">
                <span className={`card-preview-brand brand-${(brand || 'loopx').toLowerCase()}`}>
                  {brand === 'Visa' && <span className="brand-visa-text">VISA</span>}
                  {brand === 'Mastercard' && (
                    <span className="brand-mastercard">
                      <span className="mc-circle mc-red"></span>
                      <span className="mc-circle mc-yellow"></span>
                      <span className="mc-label">mastercard</span>
                    </span>
                  )}
                  {brand === 'Amex' && (
                    <span className="brand-amex">
                      <span className="amex-box">AMERICAN<br/>EXPRESS</span>
                    </span>
                  )}
                  {brand === 'Discover' && <span className="brand-discover">DISCOVER</span>}
                  {!brand && <span>LoopX</span>}
                </span>
                <span className="card-preview-chip"></span>
              </div>
              <div className="card-preview-number">
                {form.cardNumber || '•••• •••• •••• ••••'}
              </div>
              <div className="card-preview-bottom">
                <div>
                  <span>Cardholder</span>
                  <strong>{form.cardName || 'YOUR NAME'}</strong>
                </div>
                <div>
                  <span>Expires</span>
                  <strong>{form.expiry || 'MM/YY'}</strong>
                </div>
              </div>
            </div>

            <div className="checkout-field">
              <label htmlFor="cardNumber">Card Number</label>
              <input
                id="cardNumber"
                name="cardNumber"
                type="text"
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="1234 5678 9012 3456"
                value={form.cardNumber}
                onChange={handleChange}
                aria-invalid={!!errors.cardNumber}
              />
              {errors.cardNumber && <span className="checkout-error">{errors.cardNumber}</span>}
            </div>

            <div className="checkout-field">
              <label htmlFor="cardName">Cardholder Name</label>
              <input
                id="cardName"
                name="cardName"
                type="text"
                autoComplete="cc-name"
                placeholder="As printed on card"
                value={form.cardName}
                onChange={handleChange}
                aria-invalid={!!errors.cardName}
              />
              {errors.cardName && <span className="checkout-error">{errors.cardName}</span>}
            </div>

            <div className="checkout-row">
              <div className="checkout-field">
                <label htmlFor="expiry">Expiry</label>
                <input
                  id="expiry"
                  name="expiry"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  placeholder="MM/YY"
                  value={form.expiry}
                  onChange={handleChange}
                  aria-invalid={!!errors.expiry}
                />
                {errors.expiry && <span className="checkout-error">{errors.expiry}</span>}
              </div>
              <div className="checkout-field">
                <label htmlFor="cvc">CVC</label>
                <input
                  id="cvc"
                  name="cvc"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  placeholder="123"
                  maxLength={3}
                  value={form.cvc}
                  onChange={handleChange}
                  aria-invalid={!!errors.cvc}
                />
                {errors.cvc && <span className="checkout-error">{errors.cvc}</span>}
              </div>
            </div>
          </section>

          {/* Billing */}
          <section className="checkout-section">
            <h2>Billing Address</h2>
            <div className="checkout-field">
              <label htmlFor="streetAddress">Street Address</label>
              <input
                id="streetAddress"
                name="streetAddress"
                type="text"
                autoComplete="street-address"
                placeholder="Residence, villa, or suite"
                value={form.streetAddress}
                onChange={handleChange}
                aria-invalid={!!errors.streetAddress}
              />
              {errors.streetAddress && <span className="checkout-error">{errors.streetAddress}</span>}
            </div>
            <div className="checkout-row">
              <div className="checkout-field">
                <label htmlFor="billingCity">City</label>
                <input
                  id="billingCity"
                  name="billingCity"
                  type="text"
                  autoComplete="address-level2"
                  placeholder="Cairo"
                  value={form.billingCity}
                  onChange={handleChange}
                  aria-invalid={!!errors.billingCity}
                />
                {errors.billingCity && <span className="checkout-error">{errors.billingCity}</span>}
              </div>
              <div className="checkout-field">
                <label htmlFor="billingZip">Zip / Postal</label>
                <input
                  id="billingZip"
                  name="billingZip"
                  type="text"
                  autoComplete="postal-code"
                  placeholder="11511"
                  value={form.billingZip}
                  onChange={handleChange}
                  aria-invalid={!!errors.billingZip}
                />
                {errors.billingZip && <span className="checkout-error">{errors.billingZip}</span>}
              </div>
            </div>
            <div className="checkout-field">
              <label htmlFor="billingCountry">Country</label>
              <select
                id="billingCountry"
                name="billingCountry"
                value={form.billingCountry}
                onChange={handleChange}
              >
                <option>Egypt</option>
                <option>Saudi Arabia</option>
                <option>United Arab Emirates</option>
                <option>Switzerland</option>
                <option>United Kingdom</option>
                <option>France</option>
                <option>Italy</option>
                <option>United States</option>
              </select>
            </div>
          </section>

          {/* Installments */}
          <section className="checkout-section">
            <h2>Installment Plan</h2>
            <p className="checkout-section-note">
              Choose how you would like to settle {formatCurrency(baseTotal)}.
            </p>
            <div className="installment-grid">
              {INSTALLMENT_PLANS.map((p) => {
                const planInterest = Math.round(baseTotal * p.rate);
                const planTotal = baseTotal + planInterest;
                const monthly = planTotal / p.months;
                const active = plan === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`installment-card ${active ? 'active' : ''}`}
                    onClick={() => setPlan(p.id)}
                    aria-pressed={active}
                  >
                    <span className="installment-label">{p.label}</span>
                    <span className="installment-amount">
                      {p.months === 1
                        ? formatCurrency(planTotal)
                        : `${formatCurrency(monthly)}/mo`}
                    </span>
                    <span className="installment-note">{p.note}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Sidebar: summary + editorial quote stacked */}
        <div className="checkout-sidebar">
          {/* Summary */}
          <aside className="checkout-summary">
          <span className="checkout-eyebrow">Summary</span>
          <h3>Order</h3>
          <ul className="checkout-items">
            {items.map((item) => (
              <li key={item.lineId}>
                <div>
                  <strong>{item.name}</strong>
                  <span>
                    {item.customization?.caseMetal} · {item.customization?.size}
                  </span>
                </div>
                <em>{item.price}</em>
              </li>
            ))}
          </ul>
          <ul className="checkout-totals">
            <li>
              <span>Subtotal</span>
              <strong>{formatCurrency(subtotal)}</strong>
            </li>
            <li>
              <span>Concierge & Insurance</span>
              <strong>{formatCurrency(concierge)}</strong>
            </li>
            {interest > 0 && (
              <li>
                <span>Financing Interest</span>
                <strong>{formatCurrency(interest)}</strong>
              </li>
            )}
            <li>
              <span>White-Glove Delivery</span>
              <strong>Complimentary</strong>
            </li>
            <li className="checkout-total-row">
              <span>Total</span>
              <strong>{formatCurrency(grandTotal)}</strong>
            </li>
            {selectedPlan.months > 1 && (
              <li className="checkout-monthly-row">
                <span>{selectedPlan.months} monthly payments of</span>
                <strong>{formatCurrency(monthlyAmount)}</strong>
              </li>
            )}
          </ul>
          <button
            type="submit"
            className="checkout-btn primary full"
            disabled={processing}
          >
            {processing ? 'Authorizing…' : `Pay ${formatCurrency(grandTotal)}`}
          </button>
          <button
            type="button"
            className="checkout-btn ghost full"
            onClick={() => navigate('/bag')}
            disabled={processing}
          >
            Return to Bag
          </button>
          <p className="checkout-secure">
            <span aria-hidden="true">🔒</span> Encrypted · LoopX Swiss Treasury
          </p>
        </aside>

        <aside className="checkout-quote" aria-hidden="true">
          <span className="checkout-quote-mark">“</span>
          <p className="checkout-quote-text">
            Time is the only luxury one cannot reclaim.
          </p>
          <p className="checkout-quote-sub">
            A LoopX timepiece is not worn — it is <em>inherited</em>, crafted by the
            patient hands of Geneva's finest horologists, sealed with the whisper
            of Swiss sapphire, and destined to outlive the very wrists that first
            wound it.
          </p>
          <p className="checkout-quote-sub">
            Every second you spend choosing is a second you will one day count
            back, in gold, upon your sleeve.
          </p>
          <span className="checkout-quote-attrib">— The LoopX Atelier, Genève</span>

          <span className="checkout-quote-divider" aria-hidden="true">◆</span>

          <span className="checkout-quote-mark">“</span>
          <p className="checkout-quote-text">
            We do not measure hours. We honour them.
          </p>
          <p className="checkout-quote-sub">
            Between the first tick of a LoopX movement and the last, a thousand
            sunsets will pass, three oceans will be crossed, and a single promise
            — <em>excellence</em> — will remain immaculately kept.
          </p>
          <p className="checkout-quote-sub">
            Welcome to the quiet company of those who choose permanence over
            possession.
          </p>
          <span className="checkout-quote-attrib">— Maison LoopX, Est. MCMXII</span>
        </aside>
        </div>
      </form>

      {showConfirm && (
        <div
          className="checkout-confirm-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
          onClick={() => !processing && setShowConfirm(false)}
        >
          <div
            className="checkout-confirm-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="checkout-confirm-diamond" aria-hidden="true">◆</span>
            <h2 id="confirm-title">Confirm Your Purchase</h2>

            <div className="checkout-confirm-amount">
              <span className="checkout-confirm-amount-label">Total Authorization</span>
              <span className="checkout-confirm-amount-value">{formatCurrency(grandTotal)}</span>
              {selectedPlan.months > 1 && (
                <span className="checkout-confirm-amount-sub">
                  {selectedPlan.months} monthly installments of{' '}
                  <strong>{formatCurrency(monthlyAmount)}</strong>
                </span>
              )}
            </div>

            <p className="checkout-confirm-text">
              Are you sure you wish to proceed with this payment?
            </p>
            <div className="checkout-confirm-actions">
              <button
                type="button"
                className="checkout-btn ghost"
                onClick={() => setShowConfirm(false)}
              >
                No, Return
              </button>
              <button
                type="button"
                className="checkout-btn primary"
                onClick={handleConfirmPayment}
              >
                Yes, Pay Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Checkout;
