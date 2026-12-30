import './sale.css';
import '../../shared/shared.css';
import './homes.css';
import '../../shared/widgets/home-photos.js';
import './events.js';
import { leaveCustomers, showSamePhone } from './left-customers.js';
import { book, state, screenEl, workAs } from './state.js';
import { tour } from './tour.js';
import { render } from './view.js';

// veLai and refresh are called by index.html.
window.redraw = function () {
  if (
    state.log ||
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

/* Called by shell/sync.js. */
window.leaveCustomers = leaveCustomers;
window.showSamePhone = showSamePhone;
window.forgetDraft = (id) => delete state.drafts[id];

window.signInAs = function (name) {
  workAs(name);
  render();
};

window.refresh = function () {
  state.query = '';
  state.showAll = false;
  state.current = null;
  state.tab = 'customers';
  state.log = state.add = null;
  state.hand = state.help = state.chat = false;
  state.visitForm = null;
  screenEl.scrollTop = 0;
  render();
};

render();
