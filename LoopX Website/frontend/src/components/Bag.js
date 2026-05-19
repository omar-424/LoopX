import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Bag.css';
import { useBag } from '../context/BagContext';
import WatchPreview from './WatchPreview';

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

function Bag() {
  const { items, removeItem } = useBag();
  const navigate = useNavigate();

  const subtotal = items.reduce((sum, i) => sum + parsePrice(i.price), 0);
  const concierge = Math.round(subtotal * 0.02);
  const total = subtotal + concierge;

  const handleRemove = (lineId) => {
    removeItem(lineId);
  };

  const handleConfirm = () => {
    if (items.length === 0) return;
    navigate('/checkout');
  };

  return (
    <div className="bag-page">
      <header className="bag-header">
        <span className="bag-eyebrow">Your Orders</span>
        <div className="bag-ornament">
          <span className="bag-line"></span>
          <span className="bag-diamond">◆</span>
          <span className="bag-line"></span>
        </div>
        <h1>Reserved Timepieces</h1>
        <p className="bag-subtitle">
          Review your curated selection. Each piece reflects your bespoke specifications.
        </p>
      </header>

      {items.length === 0 ? (
        <section className="bag-empty">
          <span className="bag-empty-diamond">◆</span>
          <h2>Your bag awaits</h2>
          <p>
            No pieces reserved yet. Step into the atelier to begin composing your collection.
          </p>
          <Link to="/products" className="bag-btn primary">
            Explore the Atelier
          </Link>
        </section>
      ) : (
        <div className="bag-layout">
          <ul className="bag-items">
            {items.map((item) => {
              const c = item.customization || {};
              return (
                <li key={item.lineId} className="bag-item">
                  <div className="bag-item-preview">
                    <WatchPreview customization={item.customization || {}} styleId={item.style} />
                  </div>
                  <div className="bag-item-body">
                    <div className="bag-item-head">
                      <h3>{item.name}</h3>
                      <span className="bag-item-price">{item.price}</span>
                    </div>
                    <ul className="bag-item-spec">
                      {c.caseMetal && <li><span>Case</span>{c.caseMetal}</li>}
                      {c.dial && <li><span>Dial</span>{c.dial}</li>}
                      {c.strap && <li><span>Strap</span>{c.strap}</li>}
                      {c.size && <li><span>Size</span>{c.size}</li>}
                    </ul>
                    <button
                      type="button"
                      className="bag-remove"
                      onClick={() => handleRemove(item.lineId)}
                      aria-label={`Remove ${item.name}`}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <aside className="bag-summary">
            <span className="bag-eyebrow">Summary</span>
            <h3>Order Total</h3>
            <ul className="bag-summary-rows">
              <li>
                <span>Subtotal</span>
                <strong>{formatCurrency(subtotal)}</strong>
              </li>
              <li>
                <span>Concierge & Insurance</span>
                <strong>{formatCurrency(concierge)}</strong>
              </li>
              <li>
                <span>White-Glove Delivery</span>
                <strong>Complimentary</strong>
              </li>
              <li className="bag-summary-total">
                <span>Total</span>
                <strong>{formatCurrency(total)}</strong>
              </li>
            </ul>
            <p className="bag-summary-note">
              Upon confirmation, a LoopX concierge will contact you within 24 hours to arrange
              your private fitting.
            </p>
            <button type="button" className="bag-btn primary full" onClick={handleConfirm}>
              Proceed to Checkout
            </button>
            <button
              type="button"
              className="bag-btn ghost full"
              onClick={() => navigate('/products')}
            >
              Continue Browsing
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}

export default Bag;
