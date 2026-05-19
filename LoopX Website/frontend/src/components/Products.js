import React, { useState } from 'react';
import { useLocation, Navigate } from 'react-router-dom';
import './Products.css';
import { useBag } from '../context/BagContext';
import WatchPreview from './WatchPreview';
import ConciergeDashboard from './ConciergeDashboard';
import CR7 from '../Images/CR7.jpg';
import Messi from '../Images/Messi.jpg';
import Suarez from '../Images/Suarez.jpg';
import Griezman from '../Images/Griezmann.jpg';
import Bale from '../Images/Bale.jpg';
import McGregor from '../Images/McGregor.jpg';
import Cillian from '../Images/Cillian.jpg';
import Kojima from '../Images/Kojima.jpg';

// `watch_id` mirrors the rows seeded by Backend/seed_catalogue.sql so that
// order_items can be inserted with a valid FK on checkout.
const products = [
  {
    id: 1,
    watch_id: 10,
    image: CR7,
    name: 'Aurum Edition',
    tagline: 'The Champion',
    material: '18k Rose Gold',
    price: 'From €142,000',
    style: 'classic'
  },
  {
    id: 2,
    watch_id: 11,
    image: Messi,
    name: 'Argent Legacy',
    tagline: 'The Maestro',
    material: 'Brushed Platinum',
    price: 'From €128,500',
    style: 'subseconds'
  },
  {
    id: 3,
    watch_id: 12,
    image: Suarez,
    name: 'Leon Sport',
    tagline: 'The Warrior',
    material: 'Forged Carbon',
    price: 'From €86,000',
    style: 'diver'
  },
  {
    id: 4,
    watch_id: 13,
    image: Griezman,
    name: 'Mirage Bleu',
    tagline: 'The Playmaker',
    material: 'Steel · Sapphire',
    price: 'From €74,200',
    style: 'cushion'
  },
  {
    id: 5,
    watch_id: 14,
    image: Bale,
    name: 'Velocity Chronograph',
    tagline: 'The Icon',
    material: 'Titanium · Ceramic',
    price: 'From €98,000',
    style: 'chronograph'
  },
  {
    id: 6,
    watch_id: 15,
    image: McGregor,
    name: 'Notorious Edition',
    tagline: 'The Maverick',
    material: '24k Gold · Obsidian',
    price: 'From €210,000',
    style: 'octagon'
  },
  {
    id: 7,
    watch_id: 16,
    image: Cillian,
    name: 'Obsidian Noir',
    tagline: 'The Artist',
    material: 'Blackened Titanium',
    price: 'From €92,500',
    style: 'skeleton'
  },
  {
    id: 8,
    watch_id: 17,
    image: Kojima,
    name: 'Chronos Infinity',
    tagline: 'The Visionary',
    material: 'Sapphire · Platinum',
    price: 'From €165,000',
    style: 'tonneau'
  }
];

function Products() {
  const location = useLocation();
  const { addItem, user: ctxUser } = useBag();
  const user = ctxUser || location.state?.user;
  const [selected, setSelected] = useState(null);
  const [customization, setCustomization] = useState({
    caseMetal: 'Rose Gold',
    dial: 'Obsidian Black',
    strap: 'Italian Calfskin',
    size: '42mm'
  });
  const [justAdded, setJustAdded] = useState(false);

  if (!user) {
    return <Navigate to="/signin" replace />;
  }

  // Admins are routed to their dedicated console.
  if (user.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  // Concierges get their own operational dashboard, not the customer catalogue.
  if (user.role === 'concierge') {
    return <ConciergeDashboard user={user} />;
  }

  const { name, newAccount } = user;
  const firstName = name ? name.split(' ')[0] : 'Collector';

  const heading = newAccount
    ? `Welcome to LoopX, ${firstName}.`
    : `Welcome back, ${firstName}.`;

  const openCustomizer = (product) => {
    setSelected(product);
    setCustomization({
      caseMetal: 'Rose Gold',
      dial: 'Obsidian Black',
      strap: 'Italian Calfskin',
      size: '42mm'
    });
    setJustAdded(false);
  };

  const closeCustomizer = () => {
    setSelected(null);
    setJustAdded(false);
  };

  const updateOption = (key, value) => {
    setCustomization((prev) => ({ ...prev, [key]: value }));
  };

  const handleAddToCollection = () => {
    if (!selected) return;
    addItem({
      id: selected.id,
      watch_id: selected.watch_id,    // FK target in MySQL `watches` table
      name: selected.name,
      image: selected.image,
      price: selected.price,
      style: selected.style,
      tagline: selected.tagline,
      customization: { ...customization }
    });
    setJustAdded(true);
    setTimeout(() => {
      closeCustomizer();
    }, 1100);
  };

  const caseMetals = ['Rose Gold', 'Platinum', 'Yellow Gold', 'Blackened Steel'];
  const dials = ['Obsidian Black', 'Ivory Silk', 'Midnight Blue', 'Emerald Green'];
  const straps = ['Italian Calfskin', 'Alligator Leather', 'Brushed Bracelet', 'Woven Gold Mesh'];
  const sizes = ['38mm', '40mm', '42mm', '44mm'];

  return (
    <div className="products-page">
      <section className="products-welcome">
        <span className="welcome-eyebrow">Private Collector</span>
        <div className="welcome-ornament">
          <span className="welcome-line"></span>
          <span className="welcome-diamond">◆</span>
          <span className="welcome-line"></span>
        </div>
        <h1>{heading}</h1>
      </section>

      <section className="products-grid">
        {products.map((product) => (
          <article className="product-card" key={product.id}>
            <div className="product-image">
              <img src={product.image} alt={product.name} />
            </div>
            <div className="product-info">
              <span className="product-badge">{product.tagline}</span>
              <h3>{product.name}</h3>
              <p className="product-material">{product.material}</p>
              <div className="product-footer">
                <span className="product-price">{product.price}</span>
                <button
                  type="button"
                  className="product-cta"
                  onClick={() => openCustomizer(product)}
                >
                  Enquire
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      {selected && (
        <div
          className="customizer-backdrop"
          onClick={closeCustomizer}
          role="dialog"
          aria-modal="true"
          aria-label={`Customize ${selected.name}`}
        >
          <div
            className={`customizer-modal ${justAdded ? 'added' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="customizer-close"
              onClick={closeCustomizer}
              aria-label="Close"
            >
              ×
            </button>

            <div className="customizer-preview">
              <WatchPreview customization={customization} styleId={selected.style} />
              <span className="customizer-badge">{selected.tagline}</span>
              <span className="customizer-preview-label">
                {selected.name} · {customization.size}
              </span>
            </div>

            <div className="customizer-content">
              <span className="customizer-eyebrow">Bespoke Configuration</span>
              <h2>{selected.name}</h2>
              <p className="customizer-material">{selected.material}</p>

              <div className="customizer-group">
                <span className="customizer-label">Case Metal</span>
                <div className="customizer-options">
                  {caseMetals.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={`customizer-chip ${customization.caseMetal === opt ? 'active' : ''}`}
                      onClick={() => updateOption('caseMetal', opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="customizer-group">
                <span className="customizer-label">Dial</span>
                <div className="customizer-options">
                  {dials.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={`customizer-chip ${customization.dial === opt ? 'active' : ''}`}
                      onClick={() => updateOption('dial', opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="customizer-group">
                <span className="customizer-label">Strap</span>
                <div className="customizer-options">
                  {straps.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={`customizer-chip ${customization.strap === opt ? 'active' : ''}`}
                      onClick={() => updateOption('strap', opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="customizer-group">
                <span className="customizer-label">Size</span>
                <div className="customizer-options">
                  {sizes.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={`customizer-chip compact ${customization.size === opt ? 'active' : ''}`}
                      onClick={() => updateOption('size', opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="customizer-summary">
                <span>{selected.price}</span>
                <button
                  type="button"
                  className="customizer-add"
                  onClick={handleAddToCollection}
                  disabled={justAdded}
                >
                  {justAdded ? '✓ Added to Collection' : 'Add to Collection'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Products;
