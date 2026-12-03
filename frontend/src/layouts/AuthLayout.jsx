import { Outlet, Link } from 'react-router-dom';
import Brand from '../components/Brand';
import HeroBannerSlider from '../components/HeroBannerSlider';

export default function AuthLayout() {
  return (
    <main className="landing-main">
      <HeroBannerSlider paused showControls={false}>
        <header className="hero-topbar">
          <Link to="/" className="hero-brand-link" aria-label="COREX FITTRACK home">
            <Brand />
          </Link>
          <Link to="/demo" className="hero-top-demo-link">
            Watch demo
          </Link>
        </header>

        <div className="hero-center-wrap">
          <section className="auth-glass-card" aria-label="Account authentication">
            <Outlet />
          </section>
        </div>
      </HeroBannerSlider>
    </main>
  );
}
