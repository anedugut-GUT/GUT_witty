import './sale.css';
import '../../shared/shared.css';
import './homes.css';
import './look.css';
import '../../shared/widgets/home-photos.js';
import './events.js';
import { book, state, screenEl, workAs } from './state.js';
import { tour } from './tour.js';
import { render } from './view.js';

// veLai and refresh are called by index.html.
window.redraw = function () {
  if (
    state.log ||
    state.sheet ||
    state.add ||
    state.homeForm ||
    state.chat ||
    state.hand ||
    state.help ||
    state.welcome ||
    state.visitForm ||
    tour.step >= 0
  )
    return;
  if (state.current && !book.findCustomer(state.current)) state.current = null;
  if (state.homeId && !book.findHome(state.homeId).id) state.homeId = null;
  var q = document.activeElement;
  if (q && /^(INPUT|SELECT)$/.test(q.tagName)) return;
  render();
};

window.signInAs = function (name) {
  workAs(name);
  render();
};

window.refresh = function () {
  state.query = '';
  state.showAll = false;
  state.current = null;
  state.group = 'all';
  state.section = state.sheet = '';
  state.homeId = state.homeFrom = null;
  state.tab = 'today';
  state.log = state.add = null;
  state.hand = state.help = state.chat = false;
  state.visitForm = null;
  screenEl.scrollTop = 0;
  render();
};

render();
