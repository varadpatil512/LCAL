/**
 * Footer.jsx — 4-column footer: Brand | Explore | Contact | Legal
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { SOCIAL_LINKS, CONTACT_EMAIL } from '../config/links';
import './Footer.css';

const SOCIAL_ICONS = {
  facebook: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
    </svg>
  ),
  x: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  ),
  instagram: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
    </svg>
  ),
  linkedin: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  ),
  youtube: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  ),
};

const activeSocialLinks = SOCIAL_LINKS.filter(
  ({ id, url }) => Boolean(url?.trim()) && Boolean(SOCIAL_ICONS[id]),
);
const contactEmail = CONTACT_EMAIL?.trim();

const Footer = () => (
  <footer className="footer" id="footer" aria-label="Site footer">
    <div className="container">
      <div className="footer__main">
        {/* Brand */}
        <div className="footer__brand">
          <Link to="/" className="footer__logo" aria-label="LCAL home">
            <span className="footer__logo-icon" aria-hidden="true">♞</span>
            <span className="footer__logo-text">LCAL</span>
          </Link>
          <p className="footer__brand-desc">
            League of Chess Association — where every move tells a story.
            Building the next generation of chess champions since Season 1.
          </p>
          {activeSocialLinks.length > 0 && (
            <div className="footer__social-icons">
              {activeSocialLinks.map(({ id, label, url }) => {
                const href = url.trim();
                const isExternal = !href.startsWith('mailto:');
                return (
                  <a
                    key={id}
                    href={href}
                    {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="footer__social-icon"
                    aria-label={label}
                  >
                    {SOCIAL_ICONS[id]}
                  </a>
                );
              })}
            </div>
          )}
        </div>

        {/* Explore */}
        <div className="footer__group">
          <h4 className="footer__group-title">Explore</h4>
          <ul className="footer__links">
            <li><Link to="/results"     className="footer__link">Results</Link></li>
            <li><Link to="/leaderboard" className="footer__link">Leaderboard</Link></li>
            <li><Link to="/hall-of-fame"className="footer__link">Hall of Fame</Link></li>
            <li><Link to="/teams"       className="footer__link">Teams</Link></li>
            <li><Link to="/videos"      className="footer__link">Videos</Link></li>
            <li><Link to="/blogs"       className="footer__link">Blogs</Link></li>
          </ul>
        </div>

        {/* Contact */}
        <div className="footer__group">
          <h4 className="footer__group-title">Contact</h4>
          <ul className="footer__links">
            {contactEmail && (
              <li>
                <a href={`mailto:${contactEmail}`} className="footer__link">
                  {contactEmail}
                </a>
              </li>
            )}
          </ul>
        </div>

        {/* Legal */}
        <div className="footer__group">
          <h4 className="footer__group-title">Legal</h4>
          <ul className="footer__links">
            <li><Link to="/legal#terms"   className="footer__link">Terms &amp; Conditions</Link></li>
            <li><Link to="/legal#privacy" className="footer__link">Privacy Policy</Link></li>
          </ul>
        </div>
      </div>

      <div className="footer__bottom">
        <p className="footer__copyright">© LCAL 2026. All Rights Reserved.</p>
        <div className="footer__bottom-links">
          <Link to="/legal#terms"   className="footer__bottom-link">Terms</Link>
          <Link to="/legal#privacy" className="footer__bottom-link">Privacy</Link>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
