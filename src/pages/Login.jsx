/**
 * Login.jsx — Optional Login / Register page with email+password and Google Sign-In
 */
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Login.css';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || '';

const Login = () => {
  const { user, loading: authLoading, login, register, googleLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from?.pathname || '/';

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const googleBtnRef = useRef(null);

  useEffect(() => {
    document.title = mode === 'register' ? 'Create Account | LCAL' : 'Log In | LCAL';
  }, [mode]);

  // Load Google Identity Services only on this page and only when VITE_GOOGLE_CLIENT_ID is set.
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || user) return undefined;

    let cancelled = false;
    const renderGoogleButton = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response?.credential) return;
          setSubmitting(true);
          setErrors({});
          const res = await googleLogin(response.credential);
          if (res.ok) {
            navigate(fromPath, { replace: true });
          } else {
            setErrors({ form: res.error });
            setSubmitting(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'filled_black',
        size: 'large',
        width: 338,
        text: 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      renderGoogleButton();
      return () => { cancelled = true; };
    }

    const existingScript = document.querySelector('script[data-lcal-gsi="true"]');
    if (existingScript) {
      existingScript.addEventListener('load', renderGoogleButton);
      return () => {
        cancelled = true;
        existingScript.removeEventListener('load', renderGoogleButton);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.lcalGsi = 'true';
    script.addEventListener('load', renderGoogleButton);
    document.head.appendChild(script);

    return () => {
      cancelled = true;
      script.removeEventListener('load', renderGoogleButton);
    };
  }, [user, googleLogin, navigate, fromPath]);

  // Already logged in -> send to requested destination
  if (!authLoading && user) {
    return <Navigate to={fromPath} replace />;
  }

  const validate = () => {
    const e = {};
    if (mode === 'register' && !name.trim()) {
      e.name = 'Name is required.';
    }
    if (!email.trim()) {
      e.email = 'Email is required.';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      e.email = 'Enter a valid email address.';
    }
    if (!password) {
      e.password = 'Password is required.';
    } else if (mode === 'register') {
      if (password.length < 8) e.password = 'Password must be at least 8 characters.';
      else if (/^\d+$/.test(password)) e.password = 'Password cannot be entirely numeric.';
    }
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    setErrors({});
    const res =
      mode === 'register'
        ? await register(name.trim(), email.trim(), password)
        : await login(email.trim(), password);

    if (res.ok) {
      navigate(fromPath, { replace: true });
    } else {
      setErrors({ form: res.error });
      setSubmitting(false);
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrors({});
  };

  return (
    <div className="login-page section--bg">
      <div className="login-card">
        <span className="login-card__icon" aria-hidden="true">♞</span>
        <h1 className="login-card__title">
          {mode === 'register' ? 'Join LCAL' : 'Welcome back'}
        </h1>
        <p className="login-card__subtitle">
          {mode === 'register' ? 'Create your LCAL member account' : 'Log in to your LCAL account'}
        </p>

        <div className="login-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => switchMode('login')}
          >
            Log In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => switchMode('register')}
          >
            Register
          </button>
        </div>

        <form className="login-form" onSubmit={handleSubmit} noValidate aria-label="Authentication form">
          {errors.form && (
            <p className="login-form__error" role="alert">{errors.form}</p>
          )}

          {mode === 'register' && (
            <div className="login-form__group">
              <label className="login-form__label" htmlFor="login-name">Name</label>
              <input
                className={`login-form__input${errors.name ? ' error' : ''}`}
                id="login-name"
                type="text"
                name="name"
                autoComplete="name"
                value={name}
                onChange={(e) => { setName(e.target.value); setErrors((prev) => ({ ...prev, name: '' })); }}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'name-error' : undefined}
                placeholder="Your name"
              />
              {errors.name && (
                <span id="name-error" className="login-form__error" role="alert">{errors.name}</span>
              )}
            </div>
          )}

          <div className="login-form__group">
            <label className="login-form__label" htmlFor="login-email">Email address</label>
            <input
              className={`login-form__input${errors.email ? ' error' : ''}`}
              id="login-email"
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setErrors((prev) => ({ ...prev, email: '' })); }}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'email-error' : undefined}
              placeholder="you@example.com"
            />
            {errors.email && (
              <span id="email-error" className="login-form__error" role="alert">{errors.email}</span>
            )}
          </div>

          <div className="login-form__group">
            <label className="login-form__label" htmlFor="login-password">Password</label>
            <input
              className={`login-form__input${errors.password ? ' error' : ''}`}
              id="login-password"
              type="password"
              name="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => { setPassword(e.target.value); setErrors((prev) => ({ ...prev, password: '' })); }}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'password-error' : undefined}
              placeholder="••••••••"
            />
            {errors.password && (
              <span id="password-error" className="login-form__error" role="alert">{errors.password}</span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary login-form__submit"
            id="btn-login-submit"
            disabled={submitting}
          >
            {submitting
              ? mode === 'register' ? 'Creating account…' : 'Logging in…'
              : mode === 'register' ? 'Create Account' : 'Log In'}
          </button>
        </form>

        {GOOGLE_CLIENT_ID && (
          <div className="login-google">
            <div className="login-google__divider">
              <span>or</span>
            </div>
            <div className="login-google__btn" ref={googleBtnRef} />
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
