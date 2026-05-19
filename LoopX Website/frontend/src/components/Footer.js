import React from 'react';
import './Footer.css';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div className="footer-column">
          <h4 className="footer-heading">LoopX</h4>
          <p className="footer-about">
            Crafting legacy timepieces for those who measure life
            in moments, not minutes.
          </p>
        </div>

        <div className="footer-column">
          <h4 className="footer-heading">Contact</h4>
          <ul className="footer-contact">
            <li><span>Address</span>14 Rue de la Paix, Paris, France</li>
            <li><span>Phone</span>+33 1 42 60 38 00</li>
            <li><span>Email</span>concierge@loopx.com</li>
            <li><span>Hours</span>Mon – Sat, 10:00 – 19:00 CET</li>
          </ul>
        </div>

        <div className="footer-column">
          <h4 className="footer-heading">Follow</h4>
          <ul className="footer-social">
            <li><a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram</a></li>
            <li><a href="https://twitter.com" target="_blank" rel="noreferrer">Twitter / X</a></li>
            <li><a href="https://facebook.com" target="_blank" rel="noreferrer">Facebook</a></li>
            <li><a href="https://linkedin.com" target="_blank" rel="noreferrer">LinkedIn</a></li>
          </ul>
        </div>
      </div>

      <div className="footer-container">
        <p>&copy; {new Date().getFullYear()} LoopX. All rights reserved.</p>
        <div className="footer-links">
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Service</a>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
