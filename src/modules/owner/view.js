import { book } from './format.js';
import { customerRow, staffRow } from './parts.js';
import { SCREENS } from './screens/index.js';
import { ui } from './state.js';
import { foldText } from '../../shared/widgets/home-grid.js';
import { showCalculation } from '../../shared/widgets/commission-rules.js';

const app = document.getElementById('app'),
  toastEl = document.getElementById('toast');

function render(to, anim) {
  ui.view.current = to;
  const i = to.indexOf(':');
  const v = i < 0 ? to : to.slice(0, i),
    arg = i < 0 ? null : to.slice(i + 1);
  app.innerHTML = SCREENS[v](arg);
  window.scrollTo(0, 0);
  app.className = '';
  void app.offsetWidth;
  if (anim) app.className = 'in-' + anim;
  document.getElementById('nav').style.display = v === 'login' ? 'none' : 'flex';
  document.querySelectorAll('.nb').forEach((b) => b.classList.toggle('on', b.dataset.tab === ui.view.tab));
  if (v === 'commissionRules') showCalculation();
  if (v === 'search') {
    const q = document.getElementById('q'),
      res = document.getElementById('res');
    const draw = () => {
      const t = foldText(q.value.trim());
      const a = book.STAFF.filter((p) => (!t ? !p.leftOn : foldText(p.name).includes(t)))
        .slice(0, 10)
        .map((p) => staffRow(p.name));
      const b = book.CUSTOMERS.filter((c) => t && foldText(c.name).includes(t))
        .slice(0, 15)
        .map((c) => customerRow(c));
      res.innerHTML = a.concat(b).join('') || '<div class="lb">Không thấy tên này</div>';
    };
    q.addEventListener('input', draw);
    draw();
  }
}

function openScreen(to) {
  ui.filters.showAll = false;
  ui.view.hist.push(ui.view.current);
  render(to, 'fwd');
}

/** True when there was a screen to go back to. */
function goBack() {
  if (!ui.view.hist.length) return false;
  render(ui.view.hist.pop(), 'back');
  return true;
}

function switchTab(t) {
  ui.filters = { line: '', team: '', level: '', showLeft: false, showAll: false, customerLine: '', homeLine: '', homeStep: '' };
  ui.view.tab = t;
  ui.view.hist = [];
  ui.view.filter = null;
  render(t, 'tab');
}

function toast(m) {
  toastEl.textContent = m;
  toastEl.classList.add('show');
  clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}
export { app, goBack, openScreen, render, switchTab, toast };
