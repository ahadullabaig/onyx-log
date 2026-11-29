import React, { useLayoutEffect, useRef, useState } from 'react';
import { LogOut } from 'lucide-react';
import { SECTIONS } from '../lib/nav';

function HeroNumber({ caption, captionIcon: CaptionIcon, value, unit, side }) {
  return (
    <>
      {caption && <p className="hero-caption">{CaptionIcon && <CaptionIcon aria-hidden="true" />}{caption}</p>}
      <p className="hero-value">
        <span className="hero-digits">{value}</span>
        {unit && <span className="hero-unit">{unit}</span>}
        {side && <span className="hero-side">{side}</span>}
      </p>
    </>
  );
}

// The orange slab that opens every page: header (wordmark, section nav, page
// actions, log out), the page's one giant number, and an optional race plate.
// The number is drawn twice and clipped to either side of the diagonal, so it
// reads black on the slab and orange where it runs onto the black page.
//
// nav: { active, go(sectionId), logout() }
// captionIcon: an optional lucide icon drawn before the caption
// tall: extra slab height for a plate that holds a form
function PageHero({ nav, title, caption, captionIcon, value, unit, side, tall = false, actions, plate }) {
  // Step the digits down as the value gets longer (commas and points are
  // narrow, so they don't count)...
  const length = String(value).replace(/[,.]/g, '').length;
  const numClass = `hero-num${length >= 6 ? ' is-xlong' : length === 5 ? ' is-long' : ''}`;

  // ...then scale the whole number down further if it still doesn't fit
  // between its left edge and the plate (or the right edge when the plate sits
  // below the slab). Both clipped copies get the same scale.
  const wrapRef = useRef(null);
  const numRef = useRef(null);
  const plateRef = useRef(null);
  const [fit, setFit] = useState(1);
  const hasPlate = Boolean(plate);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const num = numRef.current;
    if (!wrap || !num) return undefined;

    const measure = () => {
      const natural = num.offsetWidth; // layout width; ignores the scale transform
      if (!natural) return;
      const left = num.offsetLeft;
      const plateEl = plateRef.current;
      const beside = plateEl && getComputedStyle(plateEl).position === 'absolute';
      const limit = beside ? plateEl.offsetLeft - 28 : wrap.clientWidth - left;
      const next = Math.min(1, Math.max(0.3, (limit - left) / natural));
      setFit(prev => (Math.abs(prev - next) > 0.005 ? next : prev));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    observer.observe(num); // re-measure when the web font arrives
    return () => observer.disconnect();
  }, [value, unit, side, caption, hasPlate]);

  const fitStyle = { '--fit': fit };

  return (
    <div className="hero-wrap" ref={wrapRef}>
      <section className={`hero${tall ? ' is-tall' : ''}`} aria-label={`${title} summary`}>
        <div className="hero-cut hero-top">
          <div className={numClass} style={fitStyle} ref={numRef}>
            <HeroNumber caption={caption} captionIcon={captionIcon} value={value} unit={unit} side={side} />
          </div>
        </div>
        <div className="hero-cut hero-bot" aria-hidden="true">
          <div className={numClass} style={fitStyle}>
            <HeroNumber caption={caption} captionIcon={captionIcon} value={value} unit={unit} side={side} />
          </div>
        </div>

        <header className="hero-bar">
          <span className="wordmark">ONYX</span>
          <h1 className="visually-hidden">{title}</h1>
          <nav className="hero-nav" aria-label="Sections">
            {SECTIONS.map(section => (
              <button
                key={section.id}
                type="button"
                aria-current={nav.active === section.id ? 'page' : undefined}
                onClick={() => nav.go(section.id)}
              >
                <section.Icon aria-hidden="true" />
                {section.label}
              </button>
            ))}
          </nav>
          <div className="hero-actions">
            {actions}
            <button type="button" className="icon-btn on-slab" aria-label="Log out" title="Log out" onClick={nav.logout}>
              <LogOut aria-hidden="true" />
            </button>
          </div>
        </header>
      </section>
      {plate && <div className="hero-plate" ref={plateRef}>{plate}</div>}
    </div>
  );
}

export default PageHero;
