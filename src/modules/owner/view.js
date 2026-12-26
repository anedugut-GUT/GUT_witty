import { C } from './format.js';
import { krow, srow } from './parts.js';
import { V } from './screens/index.js';
import { ui } from './state.js';
import { tinhKQ } from '../../shared/widgets/commission-rules.js';

const app = document.getElementById('app'),
  toastEl = document.getElementById('toast');

function render(to, anim) {
  ui.st.cur = to;
  const i = to.indexOf(':');
  const v = i < 0 ? to : to.slice(0, i),
    arg = i < 0 ? null : to.slice(i + 1);
  app.innerHTML = V[v](arg);
  window.scrollTo(0, 0);
  app.className = '';
  void app.offsetWidth;
  if (anim) app.className = 'in-' + anim;
  document.getElementById('nav').style.display = v === 'login' ? 'none' : 'flex';
  document.querySelectorAll('.nb').forEach((b) => b.classList.toggle('on', b.dataset.tab === ui.st.tab));
  if (v === 'luat') tinhKQ();
  if (v === 'search') {
    const q = document.getElementById('q'),
      res = document.getElementById('res');
    const nm = (x) =>
      x
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/gi, 'd')
        .toLowerCase();
    const draw = () => {
      const t = nm(q.value.trim());
      const a = C.NS.filter((p) => (!t ? !p.nghi : nm(p.ten).includes(t)))
        .slice(0, 10)
        .map((p) => srow(p.ten));
      const b = C.KH.filter((c) => t && nm(c.name).includes(t))
        .slice(0, 15)
        .map(krow);
      res.innerHTML = a.concat(b).join('') || '<div class="lb">Không thấy tên này</div>';
    };
    q.addEventListener('input', draw);
    draw();
  }
}

function nav(to) {
  ui.F.het = false;
  ui.st.hist.push(ui.st.cur);
  render(to, 'fwd');
}

function goBack() {
  if (ui.st.hist.length) render(ui.st.hist.pop(), 'back');
}

function switchTab(t) {
  ui.F = { da: '', nhom: '', muc: '', nghi: false, het: false, kda: '', mg: '', cst: '' };
  ui.st.tab = t;
  ui.st.hist = [];
  ui.st.filter = null;
  render(t, 'tab');
}

function toast(m) {
  toastEl.textContent = m;
  toastEl.classList.add('show');
  clearTimeout(ui.tt);
  ui.tt = setTimeout(() => toastEl.classList.remove('show'), 2200);
}
export { app, goBack, nav, render, switchTab, toast };
