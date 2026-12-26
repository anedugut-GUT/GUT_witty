import './sale.css';
import '../../shared/shared.css';
import './homes.css';
import '../../shared/widgets/home-photos.js';
import './events.js';
import { C, S, scr } from './state.js';
import { T } from './tour.js';
import { render } from './view.js';

// veLai and refresh are called by index.html.
window.veLai = function () {
  if (S.log || S.add || S.cf || S.chat || S.hand || S.help || S.welcome || T.i >= 0) return;
  if (S.cur && !C.tim(S.cur)) S.cur = null;
  if (S.can && !C.canNha(S.can).id) S.can = null;
  var q = document.activeElement;
  if (q && /^(INPUT|SELECT)$/.test(q.tagName)) return;
  render();
};

window.refresh = function () {
  S.cur = null;
  S.tab = 'list';
  S.log = S.add = null;
  S.hand = S.help = S.chat = false;
  scr.scrollTop = 0;
  render();
};

render();
