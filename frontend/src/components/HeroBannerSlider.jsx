import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import banner1 from '../assets/images/banner 1.png';
import banner2 from '../assets/images/banner 2.png';
import banner3 from '../assets/images/banner 3.png';
import banner4 from '../assets/images/banner 4.png';
import banner5 from '../assets/images/banner 5.png';

const SLIDES = [
  {
    src: banner1,
    className: 'hero-slide--one',
    label: 'Athlete in warm orange lighting'
  },
  {
    src: banner2,
    className: 'hero-slide--two',
    label: 'Suspension training strength focus'
  },
  {
    src: banner3,
    className: 'hero-slide--three',
    label: 'Functional gym conditioning with battle rope'
  },
  {
    src: banner4,
    className: 'hero-slide--four',
    label: 'Focused athlete strength posture'
  },
  {
    src: banner5,
    className: 'hero-slide--five',
    label: 'Athletic training team showcase'
  }
];

const SLIDE_INTERVAL_MS = 2700;

export default function HeroBannerSlider({
  paused = false,
  showControls = true,
  children
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);

  const isAutoStopped = paused || userPaused;

  useEffect(() => {
    if (isAutoStopped) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isAutoStopped]);

  return (
    <section className="hero-stage" aria-label="COREX FITTRACK hero showcase">
      <div className="hero-backdrop-layers" aria-hidden="true">
        {SLIDES.map((slide, index) => (
          <div
            key={slide.className}
            className={
              'hero-slide ' +
              slide.className +
              (index === activeIndex ? ' is-active' : '')
            }
            style={{ backgroundImage: `url("${slide.src}")` }}
          />
        ))}
      </div>

      <div className="hero-ambient-overlay" aria-hidden="true" />

      <div className="hero-foreground">{children}</div>

      {showControls && (
        <div className="hero-slider-controls" aria-label="Banner slideshow controls">
          <div className="hero-dots" role="tablist" aria-label="Choose background banner">
            {SLIDES.map((slide, index) => (
              <button
                key={slide.className}
                type="button"
                role="tab"
                aria-selected={index === activeIndex}
                aria-label={`Show banner ${index + 1}: ${slide.label}`}
                className={'hero-dot' + (index === activeIndex ? ' is-active' : '')}
                onClick={() => setActiveIndex(index)}
              />
            ))}
          </div>
          <button
            type="button"
            className="hero-pause-btn"
            aria-label={userPaused ? 'Play banner slideshow' : 'Pause banner slideshow'}
            onClick={() => setUserPaused((current) => !current)}
          >
            {userPaused ? (
              <Play size={13} aria-hidden="true" />
            ) : (
              <Pause size={13} aria-hidden="true" />
            )}
            <span>{userPaused ? 'Play' : 'Pause'}</span>
          </button>
        </div>
      )}
    </section>
  );
}
