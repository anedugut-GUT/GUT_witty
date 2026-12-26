import './base.css';
import '../../shared/shared.css';
import './owner.css';
import '../../shared/widgets/home-photos.js';
import './events.js';
import './gestures.js';
import { C } from './format.js';
import { ui } from './state.js';
import { startTour, tblock } from './tour.js';
import { render, switchTab } from './view.js';

// Called by index.html.
Object.assign(window, { switchTab, startTour });

window.veLai = () => {
  ui.gLast = null;
  const q = document.activeElement;
  if (ui.st.cur === 'login' || tblock.style.display === 'block' || (q && /^(INPUT|SELECT)$/.test(q.tagName))) return;
  const y = scrollY;
  if (/^(k|giao1):/.test(ui.st.cur) && !C.tim(ui.st.cur.split(':')[1])) ui.st.cur = 'home';
  render(ui.st.cur);
  scrollTo(0, y);
};

render('home', 'tab');
