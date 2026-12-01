// A short burst of confetti inside a widget when something is finished (every step ticked, the jar
// full, a game won). With reduced motion it shows a calm tick instead.
import { reducedMotion } from '../data/prefs.js';

const COLOURS = ['#2B5CE6', '#12A05A', '#E0A106', '#E13A8A', '#E8611B', '#8A3FE0'];

export function celebrate(el, { pieces = 40 } = {}) {
  if (!el || typeof el.animate !== 'function') return;
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  Object.assign(layer.style, { position: 'absolute', inset: '0', pointerEvents: 'none', overflow: 'hidden', zIndex: '5' });
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.appendChild(layer);
  const { width, height } = el.getBoundingClientRect();
  if (reducedMotion()) {
    const tick = document.createElement('div');
    tick.textContent = '✓';
    Object.assign(tick.style, { position: 'absolute', inset: '0', display: 'grid', placeItems: 'center', fontSize: `${Math.min(width, height) * 0.5}px`, color: 'var(--green)', fontWeight: '800' });
    layer.appendChild(tick);
    tick.animate([{ opacity: 0 }, { opacity: 0.9, offset: 0.2 }, { opacity: 0.9, offset: 0.75 }, { opacity: 0 }], { duration: 1300 });
  } else {
    for (let i = 0; i < pieces; i++) {
      const p = document.createElement('i');
      const size = 6 + Math.random() * 6;
      Object.assign(p.style, { position: 'absolute', left: '50%', top: '45%', width: `${size}px`, height: `${size * 0.6}px`, background: COLOURS[i % COLOURS.length], borderRadius: '2px' });
      layer.appendChild(p);
      const angle = Math.random() * Math.PI * 2;
      const dist = (0.25 + Math.random() * 0.35) * Math.max(width, height);
      p.animate(
        [{ transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
          { transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist + height * 0.2}px) rotate(${Math.random() * 720 - 360}deg)`, opacity: 0 }],
        { duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' },
      );
    }
  }
  setTimeout(() => layer.remove(), 1700);
}
