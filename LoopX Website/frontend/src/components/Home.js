import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './Home.css';
import api from '../utils/axiosConfig';
import CR7 from '../Images/CR7.jpg';
import Messi from '../Images/Messi.jpg';
import Suarez from '../Images/Suarez.jpg';
import Griezman from '../Images/Griezmann.jpg';
import Bale from '../Images/Bale.jpg';
import McGregor from '../Images/McGregor.jpg';
import Cillian from '../Images/Cillian.jpg';
import Kojima from '../Images/Kojima.jpg';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:3000';

const localImageMap = {
  'CR7.jpg': CR7,
  'Messi.jpg': Messi,
  'Suarez.jpg': Suarez,
  'Griezmann.jpg': Griezman,
  'Bale.jpg': Bale,
  'McGregor.jpg': McGregor,
  'Cillian.jpg': Cillian,
  'Kojima.jpg': Kojima,
};

const getAmbassadorImage = (filename) =>
  localImageMap[filename] || `${API_BASE}/images/ambassadors/${filename}`;

const handleMouseMove = (e) => {
  const card = e.currentTarget;
  const rect = card.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const rotateX = ((y - rect.height / 2) / rect.height) * -20;
  const rotateY = ((x - rect.width / 2) / rect.width) * 20;
  card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.05)`;
  const shine = card.querySelector('.card-shine');
  if (shine) {
    shine.style.background = `radial-gradient(circle at ${(x / rect.width) * 100}% ${(y / rect.height) * 100}%, rgba(255,255,255,0.15) 0%, transparent 65%)`;
  }
};

const handleMouseLeave = (e) => {
  const card = e.currentTarget;
  card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)';
  const shine = card.querySelector('.card-shine');
  if (shine) shine.style.background = 'transparent';
};

const smoothScrollTo = (targetId, duration = 1600) => {
  const target = document.getElementById(targetId);
  if (!target) return;
  const startY = window.scrollY;
  const targetY = target.getBoundingClientRect().top + window.scrollY - 40;
  const distance = targetY - startY;
  let startTime = null;

  // easeInOutCubic — gentle acceleration, gentle deceleration
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const step = (currentTime) => {
    if (startTime === null) startTime = currentTime;
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    window.scrollTo(0, startY + distance * easeInOutCubic(progress));
    if (elapsed < duration) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

const handleOurStoryClick = (e) => {
  e.preventDefault();
  smoothScrollTo('about', 1800);
};

function Home() {
  const [showTopBtn, setShowTopBtn] = useState(false);
  const [watches, setWatches] = useState([]);
  // Map of image filename -> { name, occupation, networth } sourced from the
  // backend. The Featured Clients section uses this to keep names/roles in
  // sync with whatever the admin edits in the database, while the static
  // story/quote/specs remain hard-coded.
  const [ambassadorByFile, setAmbassadorByFile] = useState({});

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 500);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    const startY = window.scrollY;
    const duration = 1200;
    let startTime = null;
    const easeInOutCubic = (t) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const step = (currentTime) => {
      if (startTime === null) startTime = currentTime;
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      window.scrollTo(0, startY - startY * easeInOutCubic(progress));
      if (elapsed < duration) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  useEffect(() => {
    api.get('/ambassadors')
      .then((res) => {
        const mapped = res.data.map((a) => ({
          id: a.id,
          frontImage: getAmbassadorImage(a.image_filename),
          backImage: getAmbassadorImage(a.image_filename),
          name: a.name,
          occupation: a.occupation,
          networth: a.networth,
        }));
        setWatches(mapped);
        const byFile = {};
        res.data.forEach((a) => {
          if (a.image_filename) byFile[a.image_filename] = a;
        });
        setAmbassadorByFile(byFile);
      })
      .catch(() => {
        // Fallback to local data if API is unavailable
        setWatches([
          { id: 1, frontImage: CR7,      backImage: CR7,      name: 'Cristiano Ronaldo', occupation: 'Professional Footballer', networth: '$1.2 Billion' },
          { id: 2, frontImage: Messi,    backImage: Messi,    name: 'Lionel Messi',      occupation: 'Professional Footballer', networth: '$650 Million' },
          { id: 3, frontImage: Suarez,   backImage: Suarez,   name: 'Luis Suárez',       occupation: 'Professional Footballer', networth: '$70 Million' },
          { id: 4, frontImage: Griezman, backImage: Griezman, name: 'Antoine Griezmann', occupation: 'Professional Footballer', networth: '$60 Million' },
          { id: 5, frontImage: Bale,     backImage: Bale,     name: 'Gareth Bale',       occupation: 'Professional Footballer', networth: '$145 Million' },
          { id: 6, frontImage: McGregor, backImage: McGregor, name: 'Conor McGregor',    occupation: 'Professional Fighter',    networth: '$250 Million' },
          { id: 7, frontImage: Cillian,  backImage: Cillian,  name: 'Cillian Murphy',    occupation: 'Award-Winning Actor',     networth: '$20 Million' },
          { id: 8, frontImage: Kojima,   backImage: Kojima,   name: 'Hideo Kojima',      occupation: 'Game Director',           networth: '$50 Million' },
        ]);
      });
  }, []);

  // Resolve a featured client's display name/role from the DB when available,
  // falling back to the hard-coded copy so the page still renders if the
  // backend is unreachable. `suffix` is the static accolade text after the
  // "·" (e.g. "Five-Time Ballon d'Or") that we preserve verbatim.
  const featured = (filename, fallbackName, fallbackOccupation, suffix) => {
    const a = ambassadorByFile[filename];
    const name       = a?.name || fallbackName;
    const occupation = a?.occupation || fallbackOccupation;
    const role       = suffix ? `${occupation} · ${suffix}` : occupation;
    return { name, role };
  };

  return (
    <div className="home">
      <div className="hero-section">
        <div className="hero-overlay"></div>
        <div className="hero-content">
          <span className="hero-eyebrow">Est. 2026 · Paris</span>
          <div className="hero-ornament">
            <span className="hero-line"></span>
            <span className="hero-diamond">◆</span>
            <span className="hero-line"></span>
          </div>
          <h1>LoopX Watch Collection</h1>
          <p className="hero-tagline">We Aim To Please</p>
          <p className="hero-sub">Exquisite Timepieces For The World's Most Distinguished</p>
          <div className="hero-cta-group">
            <Link to="/signin" className="hero-cta primary">Explore Collection</Link>
            <a href="#about" onClick={handleOurStoryClick} className="hero-cta secondary">Our Story</a>
          </div>
        </div>
      </div>
      
      <div className="watch-gallery">
        {watches.map((watch) => (
          <div
            className="glass-card"
            key={watch.id}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <div className="card-inner">
              <div className="card-front">
                <img src={watch.frontImage} alt={watch.name} />
              </div>
              <div className="card-shine"></div>
              <div className="card-details">
                <h3>{watch.name}</h3>
                <p>{watch.occupation}</p>
                <p>{watch.networth}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <section className="featured-clients">
        <div className="about-divider">
          <span className="about-divider-line"></span>
          <span className="about-divider-icon">◆</span>
          <span className="about-divider-line"></span>
        </div>

        <div className="featured-header">
          <h2>Featured Clients</h2>
          <p className="featured-subtitle">Stories From The Wrists Of Icons</p>
        </div>

        <article className="feature-row">
          <div className="feature-image">
            <img src={CR7} alt="Cristiano Ronaldo" />
          </div>
          <div className="feature-info">
            <span className="feature-eyebrow">The Champion</span>
            <h3>{featured('CR7.jpg', 'Cristiano Ronaldo', 'Professional Footballer', "Five-Time Ballon d'Or").name}</h3>
            <p className="feature-role">{featured('CR7.jpg', 'Cristiano Ronaldo', 'Professional Footballer', "Five-Time Ballon d'Or").role}</p>
            <p className="feature-story">
              A timepiece built for a man who turned obsession into art. The LoopX
              Aurum Edition was commissioned to mirror CR7's discipline — every
              gear calibrated for precision, every finish polished to perfection.
            </p>
            <blockquote className="feature-quote">
              “A watch isn't just about time. It's about the story you leave behind.”
            </blockquote>
            <div className="feature-specs">
              <div><span>Model</span>Aurum Edition</div>
              <div><span>Material</span>18k Rose Gold</div>
              <div><span>Year</span>2024</div>
            </div>
          </div>
        </article>

        <article className="feature-row reverse">
          <div className="feature-image">
            <img src={Messi} alt="Lionel Messi" />
          </div>
          <div className="feature-info">
            <span className="feature-eyebrow">The Maestro</span>
            <h3>{featured('Messi.jpg', 'Lionel Messi', 'Professional Footballer', 'World Cup Champion').name}</h3>
            <p className="feature-role">{featured('Messi.jpg', 'Lionel Messi', 'Professional Footballer', 'World Cup Champion').role}</p>
            <p className="feature-story">
              Effortless brilliance requires the quietest of instruments. The Argent
              Legacy was designed with the same grace that defines Messi's play —
              understated, fluid, and impossibly precise in every movement.
            </p>
            <blockquote className="feature-quote">
              “Greatness is not shouted. It is revealed, second by second.”
            </blockquote>
            <div className="feature-specs">
              <div><span>Model</span>Argent Legacy</div>
              <div><span>Material</span>Brushed Platinum</div>
              <div><span>Year</span>2023</div>
            </div>
          </div>
        </article>

        <article className="feature-row">
          <div className="feature-image">
            <img src={Suarez} alt="Luis Suárez" />
          </div>
          <div className="feature-info">
            <span className="feature-eyebrow">The Warrior</span>
            <h3>{featured('Suarez.jpg', 'Luis Suárez', 'Professional Footballer', 'Three-Time Golden Boot').name}</h3>
            <p className="feature-role">{featured('Suarez.jpg', 'Luis Suárez', 'Professional Footballer', 'Three-Time Golden Boot').role}</p>
            <p className="feature-story">
              Relentless. Unapologetic. Forged in battle. The Leon Sport was
              built for a man who never yields — robust under pressure,
              commanding on the wrist, and sharpened for every moment.
            </p>
            <blockquote className="feature-quote">
              “Time rewards those who never surrender it.”
            </blockquote>
            <div className="feature-specs">
              <div><span>Model</span>Leon Sport</div>
              <div><span>Material</span>Forged Carbon</div>
              <div><span>Year</span>2024</div>
            </div>
          </div>
        </article>

        <article className="feature-row reverse">
          <div className="feature-image">
            <img src={Griezman} alt="Antoine Griezmann" />
          </div>
          <div className="feature-info">
            <span className="feature-eyebrow">The Playmaker</span>
            <h3>{featured('Griezmann.jpg', 'Antoine Griezmann', 'Professional Footballer', 'World Cup Champion').name}</h3>
            <p className="feature-role">{featured('Griezmann.jpg', 'Antoine Griezmann', 'Professional Footballer', 'World Cup Champion').role}</p>
            <p className="feature-story">
              Intuition in motion. The Mirage Bleu captures the creative spirit
              of a player who sees the game three moves ahead — a watch as
              intelligent, adaptable, and elegant as its owner.
            </p>
            <blockquote className="feature-quote">
              “The best moments in life are measured, not counted.”
            </blockquote>
            <div className="feature-specs">
              <div><span>Model</span>Mirage Bleu</div>
              <div><span>Material</span>Steel · Sapphire</div>
              <div><span>Year</span>2025</div>
            </div>
          </div>
        </article>

        <article className="feature-row">
          <div className="feature-image">
            <img src={Bale} alt="Gareth Bale" />
          </div>
          <div className="feature-info">
            <span className="feature-eyebrow">The Icon</span>
            <h3>{featured('Bale.jpg', 'Gareth Bale', 'Professional Footballer', 'Champions League Legend').name}</h3>
            <p className="feature-role">{featured('Bale.jpg', 'Gareth Bale', 'Professional Footballer', 'Champions League Legend').role}</p>
            <p className="feature-story">
              Speed, precision, and unforgettable presence. The Velocity
              Chronograph was conceived to match a career defined by
              lightning-fast moments — each tick a tribute to acceleration.
            </p>
            <blockquote className="feature-quote">
              “Legacy isn't measured in trophies. It's measured in moments.”
            </blockquote>
            <div className="feature-specs">
              <div><span>Model</span>Velocity Chronograph</div>
              <div><span>Material</span>Titanium · Ceramic</div>
              <div><span>Year</span>2024</div>
            </div>
          </div>
        </article>

        <article className="feature-row reverse">
          <div className="feature-image">
            <img src={McGregor} alt="Conor McGregor" />
          </div>
          <div className="feature-info">
            <span className="feature-eyebrow">The Maverick</span>
            <h3>{featured('McGregor.jpg', 'Conor McGregor', 'Professional Fighter', 'Two-Division World Champion').name}</h3>
            <p className="feature-role">{featured('McGregor.jpg', 'Conor McGregor', 'Professional Fighter', 'Two-Division World Champion').role}</p>
            <p className="feature-story">
              Bold. Unfiltered. Unapologetically loud. The Notorious Edition
              is a statement piece — hand-engraved in gold, finished in
              obsidian, and crafted for a man who never walks quietly.
            </p>
            <blockquote className="feature-quote">
              “They'll never hear you coming — but they'll see what you wore.”
            </blockquote>
            <div className="feature-specs">
              <div><span>Model</span>Notorious Edition</div>
              <div><span>Material</span>24k Gold · Obsidian</div>
              <div><span>Year</span>2025</div>
            </div>
          </div>
        </article>

        <article className="feature-row">
          <div className="feature-image">
            <img src={Cillian} alt="Cillian Murphy" />
          </div>
          <div className="feature-info">
            <span className="feature-eyebrow">The Artist</span>
            <h3>{featured('Cillian.jpg', 'Cillian Murphy', 'Academy Award-Winning Actor').name}</h3>
            <p className="feature-role">{featured('Cillian.jpg', 'Cillian Murphy', 'Academy Award-Winning Actor').role}</p>
            <p className="feature-story">
              Understated. Considered. Unmistakably distinct. The Obsidian Noir
              was crafted for a man whose presence speaks louder than his words
              — a timepiece as quietly powerful as its owner.
            </p>
            <blockquote className="feature-quote">
              “Elegance is what remains when nothing else needs to be said.”
            </blockquote>
            <div className="feature-specs">
              <div><span>Model</span>Obsidian Noir</div>
              <div><span>Material</span>Blackened Titanium</div>
              <div><span>Year</span>2025</div>
            </div>
          </div>
        </article>

        <article className="feature-row reverse">
          <div className="feature-image">
            <img src={Kojima} alt="Hideo Kojima" />
          </div>
          <div className="feature-info">
            <span className="feature-eyebrow">The Visionary</span>
            <h3>{featured('Kojima.jpg', 'Hideo Kojima', 'Game Director', 'Creative Auteur').name}</h3>
            <p className="feature-role">{featured('Kojima.jpg', 'Hideo Kojima', 'Game Director', 'Creative Auteur').role}</p>
            <p className="feature-story">
              For the mind that reshapes worlds, a watch that reshapes tradition.
              The Chronos Infinity blends classic watchmaking with futurist
              geometry — an instrument for those who build tomorrow.
            </p>
            <blockquote className="feature-quote">
              “Time is the canvas. We simply decide what to paint on it.”
            </blockquote>
            <div className="feature-specs">
              <div><span>Model</span>Chronos Infinity</div>
              <div><span>Material</span>Sapphire · Platinum</div>
              <div><span>Year</span>2026</div>
            </div>
          </div>
        </article>
      </section>

      <div className="about-section" id="about">
        <div className="about-divider">
          <span className="about-divider-line"></span>
          <span className="about-divider-icon">◆</span>
          <span className="about-divider-line"></span>
        </div>

        <div className="about-content">
          <h2>About LoopX</h2>
          <p className="about-tagline">Where Prestige Meets Precision</p>
          <p className="about-body">
            LoopX was founded on a singular belief — that a watch is more than a timekeeping device.
            It is a statement of identity, a marker of achievement, and a legacy passed through generations.
            Each piece in our collection is crafted to reflect the character of those who wear it.
          </p>
          <p className="about-body">
            From the football pitches of Europe to the silver screens of Hollywood, LoopX adorns the
            wrists of the world's most accomplished individuals. Our commitment to excellence is
            unwavering — in design, in craft, and in the stories each watch carries.
          </p>
        </div>

        <blockquote className="about-quote">
          <span className="about-quote-mark">&ldquo;</span>
          Time is the most precious luxury. We make sure it looks the part.
          <span className="about-quote-mark">&rdquo;</span>
          <cite>— The LoopX Founders</cite>
        </blockquote>

        <div className="about-pillars">
          <div className="pillar-item">
            <span className="pillar-icon">◈</span>
            <h4>Uncompromising Craft</h4>
            <p>Every LoopX timepiece undergoes over 200 hours of hand-finishing before it reaches the wrist of its owner.</p>
          </div>
          <div className="pillar-item">
            <span className="pillar-icon">◈</span>
            <h4>Exclusive by Design</h4>
            <p>We produce limited runs of each model — because true luxury cannot be mass-produced. Rarity is part of the promise.</p>
          </div>
          <div className="pillar-item">
            <span className="pillar-icon">◈</span>
            <h4>A Legacy on Your Wrist</h4>
            <p>LoopX watches are built to endure decades, designed to be passed down, and made to tell the story of who you are.</p>
          </div>
        </div>

        <div className="about-process">
          <h3 className="about-process-title">Our Process</h3>
          <div className="process-steps">
            <div className="process-step">
              <span className="step-number">01</span>
              <h5>Concept</h5>
              <p>Each design begins as a vision — inspired by the client's identity, achievements, and aspirations.</p>
            </div>
            <div className="process-arrow">→</div>
            <div className="process-step">
              <span className="step-number">02</span>
              <h5>Craft</h5>
              <p>Master watchmakers shape every component by hand, using materials sourced from the world's finest suppliers.</p>
            </div>
            <div className="process-arrow">→</div>
            <div className="process-step">
              <span className="step-number">03</span>
              <h5>Certify</h5>
              <p>Every piece passes a rigorous 72-hour accuracy certification before it earns the LoopX mark.</p>
            </div>
            <div className="process-arrow">→</div>
            <div className="process-step">
              <span className="step-number">04</span>
              <h5>Deliver</h5>
              <p>Presented in our signature obsidian box, hand-delivered to wherever in the world you call home.</p>
            </div>
          </div>
        </div>

        <div className="about-stats">
          <div className="stat-item">
            <span className="stat-number">12+</span>
            <span className="stat-label">Years of Craft</span>
          </div>
          <div className="stat-divider"></div>
          <div className="stat-item">
            <span className="stat-number">500+</span>
            <span className="stat-label">Pieces Sold</span>
          </div>
          <div className="stat-divider"></div>
          <div className="stat-item">
            <span className="stat-number">80+</span>
            <span className="stat-label">Global Clients</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        className={`back-to-top ${showTopBtn ? 'visible' : ''}`}
        onClick={scrollToTop}
        aria-label="Back to top"
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="19" x2="12" y2="5"></line>
          <polyline points="5 12 12 5 19 12"></polyline>
        </svg>
      </button>
    </div>
  );
}

export default Home;
