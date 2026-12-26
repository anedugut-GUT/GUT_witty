import { ui } from './state.js';
import { render } from './view.js';

const TOUR = [
  ['#so', 'Số căn đã bán', 'Mỗi ô sáng = 1 căn.'],
  ['#cho', 'Chờ quyết định', 'Giao khách, kiểm giấy tờ.'],
  ['#duan', 'Mảng chính', 'Bấm để xem chi tiết.'],
  ['.tile[data-tab="kh"]', 'Khách bị quên', 'Bấm để xem là ai.'],
  ['.tile[data-giup]', 'Sale cần giúp', 'Bấm để xem là ai.'],
  ['#luat', 'Cách chia hoa hồng', 'Sale cũng thấy trang này.'],
  ['#nav', 'Đổi trang', 'Bấm 4 nút ở dưới.'],
];

const tip = document.getElementById('tip'),
  tblock = document.getElementById('tblock');

function startTour() {
  if (ui.st.cur !== 'home') {
    ui.st.tab = 'home';
    ui.st.hist = [];
    render('home');
  }
  window.scrollTo(0, 0);
  ui.ti = -1;
  tblock.style.display = 'block';
  nextTour();
}

function endTour() {
  if (ui.tEl) ui.tEl.classList.remove('tour-t');
  ui.tEl = null;
  tip.style.display = 'none';
  tblock.style.display = 'none';
  try {
    localStorage.setItem('tourSeen', '1');
  } catch (_) {}
}

function nextTour() {
  if (ui.tEl) ui.tEl.classList.remove('tour-t');
  ui.ti++;
  if (ui.ti >= TOUR.length) {
    endTour();
    return;
  }
  const [sel, tt, tx] = TOUR[ui.ti];
  ui.tEl = document.querySelector(sel);
  if (!ui.tEl) {
    nextTour();
    return;
  }
  ui.tEl.scrollIntoView({ block: 'center', behavior: 'instant' });
  ui.tEl.classList.add('tour-t');
  tip.querySelector('.tt').textContent = tt;
  tip.querySelector('.tx').textContent = tx;
  tip.querySelector('.n').textContent = ui.ti + 1 + ' / ' + TOUR.length;
  tip.querySelector('.next').textContent = ui.ti === TOUR.length - 1 ? 'Bắt đầu dùng' : 'Tiếp';
  setTimeout(() => {
    if (!ui.tEl) return;
    const r = ui.tEl.getBoundingClientRect(),
      sh = document.getElementById('shell').getBoundingClientRect();
    const L = sh.left + 12,
      W = sh.width - 24;
    tip.style.left = L + 'px';
    tip.style.width = W + 'px';
    tip.style.top = '';
    tip.style.bottom = '';
    const ax = Math.min(Math.max(r.left + r.width / 2 - L, 26), W - 26);
    tip.style.setProperty('--ax', ax + 'px');
    if (r.bottom + 190 < innerHeight) {
      tip.style.top = r.bottom + 14 + 'px';
      tip.className = 'below';
    } else {
      tip.style.bottom = innerHeight - r.top + 14 + 'px';
      tip.className = 'above';
    }
    tip.style.display = 'block';
    void tip.offsetWidth;
    tip.classList.add('pop');
  }, 60);
}

tip.querySelector('.next').addEventListener('click', nextTour);

tip.querySelector('.skip').addEventListener('click', endTour);

addEventListener('resize', () => {
  if (ui.ti >= 0 && ui.tEl && tip.style.display === 'block') {
    ui.ti--;
    nextTour();
  }
});
export { startTour, tblock };
