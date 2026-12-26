import { ui } from './state.js';
import { app, goBack } from './view.js';

const stage = document.getElementById('stage');

let sx = null,
  sy = 0,
  dx = 0;

stage.addEventListener(
  'touchstart',
  (e) => {
    const r = stage.getBoundingClientRect(),
      p = e.touches[0];
    if (ui.st.hist.length && p.clientX - r.left < 32) {
      sx = p.clientX;
      sy = p.clientY;
      dx = 0;
      app.className = '';
    }
  },
  { passive: true },
);

stage.addEventListener(
  'touchmove',
  (e) => {
    if (sx === null) return;
    const p = e.touches[0];
    dx = Math.max(0, p.clientX - sx);
    if (Math.abs(p.clientY - sy) > dx + 20) {
      sx = null;
      app.style.transform = '';
      return;
    }
    app.style.transform = 'translateX(' + Math.min(dx, 160) + 'px) rotateY(' + Math.min(dx / 12, 12) + 'deg)';
  },
  { passive: true },
);

const end = () => {
  if (sx === null) return;
  app.style.transform = '';
  if (dx > 70) goBack();
  sx = null;
};

stage.addEventListener('touchend', end);

stage.addEventListener('touchcancel', end);
