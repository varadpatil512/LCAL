/**
 * Navbar.jsx — Router-aware navigation with hamburger and login state
 */

import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const mainLinks = [
  { label: 'Home',        to: '/' },
  { label: 'Results',     to: '/results' },
  { label: 'Leaderboard', to: '/leaderboard' },
  { label: 'Hall of Fame',to: '/hall-of-fame' },
  { label: 'Teams',       to: '/teams' },
  { label: 'Videos',      to: '/videos' },
  { label: 'Blogs',       to: '/blogs' },
];

const Navbar = () => {
  const [scrolled, setScrolled]       = useState(false);
  const [menuOpen, setMenuOpen]       = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const { user, logout }              = useAuth();
  const location                      = useLocation();
  const mobileMenuRef                 = useRef(null);
  const accountMenuRef                = useRef(null);

  // Close menus on route change
  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [location.pathname]);

  // Close on Escape
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  // Close account dropdown when clicking outside
  useEffect(() => {
    if (!accountOpen) return undefined;
    const handleClickOutside = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [accountOpen]);

  // Scrolled state
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Trap body scroll when mobile menu open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  return (
    <nav
      className={`navbar${scrolled ? ' navbar--scrolled' : ''}`}
      id="navbar"
      aria-label="Main navigation"
    >
      <div className="navbar__container">
        {/* Logo */}
        <Link to="/" className="navbar__logo" id="navbar-logo" aria-label="LCAL home">
          <span className="navbar__logo-icon" aria-hidden="true">♞</span>
          <span className="navbar__logo-text">LCAL</span>
        </Link>

        {/* Desktop links */}
        <ul className="navbar__links" role="list">
          {mainLinks.map(link => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `navbar__link${isActive ? ' active' : ''}`
                }
                id={`nav-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Desktop actions */}
        <div className="navbar__actions" id="navbar-actions">
          {user ? (
            <div className="navbar__account" ref={accountMenuRef}>
              <button
                type="button"
                className="btn btn-outline btn-sm navbar__account-btn"
                id="btn-account"
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                aria-controls="account-dropdown-menu"
                onClick={() => setAccountOpen((v) => !v)}
              >
                <span>My Account</span>
                <span className="navbar__account-caret" aria-hidden="true">▾</span>
              </button>

              {accountOpen && (
                <div
                  className="navbar__account-menu"
                  id="account-dropdown-menu"
                  role="menu"
                  aria-label="Account menu"
                >
                  <div className="navbar__account-info">
                    <p className="navbar__account-name">{user.name}</p>
                    <p className="navbar__account-email">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    className="btn btn-secondary btn-sm navbar__account-logout"
                    id="btn-nav-logout"
                    onClick={() => {
                      setAccountOpen(false);
                      logout();
                    }}
                  >
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn btn-outline btn-sm" id="btn-login">
              Log In
            </Link>
          )}
        </div>

        {/* Hamburger */}
        <button
          className={`navbar__hamburger${menuOpen ? ' open' : ''}`}
          onClick={() => setMenuOpen(v => !v)}
          id="hamburger-btn"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
        >
          <span /><span /><span />
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div
          className="navbar__mobile-menu"
          id="mobile-menu"
          ref={mobileMenuRef}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <nav className="navbar__mobile-links">
            {mainLinks.map(link => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `navbar__mobile-link${isActive ? ' active' : ''}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="navbar__mobile-actions">
            {user ? (
              <>
                <div className="navbar__account-info navbar__account-info--mobile">
                  <p className="navbar__account-name">{user.name}</p>
                  <p className="navbar__account-email">{user.email}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                >
                  Log out
                </button>
              </>
            ) : (
              <Link to="/login" className="btn btn-outline">Log In</Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
