import { ui } from './state.js';
import { app, goBack } from './view.js';

const stage = document.getElementById('stage');

let startX = null,
  startY = 0,
  moveX = 0;

stage.addEventListener(
  'touchstart',
  (e) => {
    const r = stage.getBoundingClientRect(),
      p = e.touches[0];
    if (ui.view.hist.length && p.clientX - r.left < 32) {
      startX = p.clientX;
      startY = p.clientY;
      moveX = 0;
      app.className = '';
    }
  },
  { passive: true },
);

stage.addEventListener(
  'touchmove',
  (e) => {
    if (startX === null) return;
    const p = e.touches[0];
    moveX = Math.max(0, p.clientX - startX);
    if (Math.abs(p.clientY - startY) > moveX + 20) {
      startX = null;
      app.style.transform = '';
      return;
    }
    app.style.transform = 'translateX(' + Math.min(moveX, 160) + 'px) rotateY(' + Math.min(moveX / 12, 12) + 'deg)';
  },
  { passive: true },
);

const endSwipe = () => {
  if (startX === null) return;
  app.style.transform = '';
  if (moveX > 70) goBack();
  startX = null;
};

stage.addEventListener('touchend', endSwipe);

stage.addEventListener('touchcancel', endSwipe);
