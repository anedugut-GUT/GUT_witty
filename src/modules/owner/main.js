import './base.css';
import '../../shared/shared.css';
import './owner.css';
import './theme.css';
import '../../shared/widgets/home-photos.js';
import './events.js';
import './gestures.js';
import { book } from './format.js';
import { ui } from './state.js';
import { endTour, startTour, tourBlocker } from './tour.js';
import { goBack, render, switchTab } from './view.js';
import { startDisplaySettings } from '../../shared/display-settings.js';

// Called by index.html.
Object.assign(window, { switchTab, startTour });

// The back button of the phone, see shell/main.js. True when there was something to go back from.
window.goBackOneStep = () => {
  if (tourBlocker.style.display === 'block') endTour();
  else if (!goBack()) {
    if (ui.view.tab === 'overview') return false;
    switchTab('overview');
  }
  return true;
};

window.redraw = () => {
  ui.lastHandover = null;
  const q = document.activeElement;
  if (
    ui.view.current === 'login' ||
    tourBlocker.style.display === 'block' ||
    ui.view.current.startsWith('prices:') ||
    (q && /^(INPUT|SELECT)$/.test(q.tagName))
  )
    return;
  const y = scrollY;
  if (/^(customer|changeAgent):/.test(ui.view.current) && !book.findCustomer(ui.view.current.split(':')[1])) ui.view.current = 'overview';
  render(ui.view.current);
  scrollTo(0, y);
};

startDisplaySettings();
render('overview', 'tab');
