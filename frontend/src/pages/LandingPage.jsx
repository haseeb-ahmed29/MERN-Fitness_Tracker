import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import Brand from '../components/Brand';
import HeroBannerSlider from '../components/HeroBannerSlider';
import { Login, Register, ForgotPassword } from './AuthPages';

export default function LandingPage() {
  const [view, setView] = useState('hero');
  const cardRef = useRef(null);
  const heroTriggerRef = useRef(null);

  const isFormOpen = view !== 'hero';

  useEffect(() => {
    if (isFormOpen && cardRef.current) {
      cardRef.current.focus({ preventScroll: true });
    }
  }, [view, isFormOpen]);

  function openLogin() {
    setView('login');
  }

  function handleBackHome() {
    setView('hero');
    window.requestAnimationFrame(() => {
      heroTriggerRef.current?.focus({ preventScroll: true });
    });
  }

  return (
    <main className="landing-main">
      <HeroBannerSlider paused={isFormOpen} showControls={!isFormOpen}>
        <header className="hero-topbar">
          <Link
            to="/"
            className="hero-brand-link"
            aria-label="COREX FITTRACK home"
            onClick={(e) => {
              if (isFormOpen) {
                e.preventDefault();
                handleBackHome();
              }
            }}
          >
            <Brand />
          </Link>
          <div className="hero-top-actions">
            {!isFormOpen ? (
              <button
                type="button"
                className="hero-top-signin"
                onClick={openLogin}
              >
                Sign In
              </button>
            ) : (
              <Link to="/demo" className="hero-top-demo-link">
                Watch demo
              </Link>
            )}
          </div>
        </header>

        <div className="hero-center-wrap">
          {!isFormOpen ? (
            <div className="hero-content" key="hero">
              <div className="hero-badge">
                <span className="hero-badge-pill">New</span>
                <span className="hero-badge-text">
                  <span aria-hidden="true">— </span>A calmer way to build habits
                </span>
              </div>

              <h1 className="hero-heading">
                Build <span className="hero-highlight">habits</span> that{' '}
                <span className="hero-highlight">actually stick</span>
              </h1>

              <p className="hero-description">
                You see the right habits at the right time so your day never feels crowded.
              </p>

              <div className="hero-actions">
                <button
                  ref={heroTriggerRef}
                  type="button"
                  className="hero-cta-primary"
                  onClick={openLogin}
                >
                  Open my workspace
                </button>
                <Link to="/demo" className="hero-cta-secondary">
                  <Play size={14} fill="currentColor" aria-hidden="true" />
                  <span>Watch demo</span>
                </Link>
              </div>
            </div>
          ) : (
            <section
              ref={cardRef}
              key={view}
              tabIndex={-1}
              className="auth-glass-card"
              aria-label={
                view === 'login'
                  ? 'Sign in to COREX FITTRACK'
                  : view === 'register'
                    ? 'Request a COREX FITTRACK account'
                    : 'Reset your password'
              }
            >
              {view === 'login' && (
                <Login onSwitchView={setView} onBackHome={handleBackHome} />
              )}
              {view === 'register' && (
                <Register onSwitchView={setView} onBackHome={handleBackHome} />
              )}
              {view === 'forgot' && (
                <ForgotPassword onSwitchView={setView} onBackHome={handleBackHome} />
              )}
            </section>
          )}
        </div>
      </HeroBannerSlider>
    </main>
  );
}
