import { ui } from './state.js';
import { render } from './view.js';

const TOUR = [
  ['#morning', 'Việc sáng nay', 'Xem nhà, ký hợp đồng, nhà đang lo, kèm sale.'],
  ['#decisions', 'Việc gấp nhất', 'Bấm nút xanh là làm ngay.'],
  ['#next-tasks', 'Việc tiếp theo', 'Bấm từng dòng để xem.'],
  ['#situation', 'Công ty khỏe hay yếu', 'Bấm vào số để xem từng khách.'],
  ['#business-lines', 'Khách theo mảng', 'Bấm phần đỏ: khách trễ hẹn.'],
  ['#homes-by-line', 'Căn theo mảng', 'Bấm tên mảng để xem các căn.'],
  ['#commission-rules', 'Cách chia hoa hồng', 'Sale cũng thấy trang này.'],
  ['#nav', 'Đổi trang', 'Bấm 4 nút ở dưới.'],
];

const tipBox = document.getElementById('tip'),
  tourBlocker = document.getElementById('tblock');

function startTour() {
  if (ui.view.current !== 'overview') {
    ui.view.tab = 'overview';
    ui.view.hist = [];
    render('overview');
  }
  window.scrollTo(0, 0);
  ui.tourStep = -1;
  tourBlocker.style.display = 'block';
  nextTour();
}

function endTour() {
  if (ui.tourTarget) ui.tourTarget.classList.remove('tour-t');
  ui.tourTarget = null;
  tipBox.style.display = 'none';
  tourBlocker.style.display = 'none';
  try {
    localStorage.setItem('tourSeen', '1');
  } catch (_) {}
}

function nextTour() {
  if (ui.tourTarget) ui.tourTarget.classList.remove('tour-t');
  ui.tourStep++;
  if (ui.tourStep >= TOUR.length) {
    endTour();
    return;
  }
  const [selector, heading, body] = TOUR[ui.tourStep];
  ui.tourTarget = document.querySelector(selector);
  if (!ui.tourTarget) {
    nextTour();
    return;
  }
  ui.tourTarget.scrollIntoView({ block: 'center', behavior: 'instant' });
  ui.tourTarget.classList.add('tour-t');
  tipBox.querySelector('.tt').textContent = heading;
  tipBox.querySelector('.tx').textContent = body;
  tipBox.querySelector('.n').textContent = ui.tourStep + 1 + ' / ' + TOUR.length;
  tipBox.querySelector('.next').textContent = ui.tourStep === TOUR.length - 1 ? 'Bắt đầu dùng' : 'Tiếp';
  setTimeout(() => {
    if (!ui.tourTarget) return;
    const targetBox = ui.tourTarget.getBoundingClientRect(),
      shellBox = document.getElementById('shell').getBoundingClientRect();
    const draft = shellBox.left + 12,
      width = shellBox.width - 24;
    tipBox.style.left = draft + 'px';
    tipBox.style.width = width + 'px';
    tipBox.style.top = '';
    tipBox.style.bottom = '';
    const arrowX = Math.min(Math.max(targetBox.left + targetBox.width / 2 - draft, 26), width - 26);
    tipBox.style.setProperty('--ax', arrowX + 'px');
    if (targetBox.bottom + 190 < innerHeight) {
      tipBox.style.top = targetBox.bottom + 14 + 'px';
      tipBox.className = 'below';
    } else {
      tipBox.style.bottom = innerHeight - targetBox.top + 14 + 'px';
      tipBox.className = 'above';
    }
    tipBox.style.display = 'block';
    void tipBox.offsetWidth;
    tipBox.classList.add('pop');
  }, 60);
}

tipBox.querySelector('.next').addEventListener('click', nextTour);

tipBox.querySelector('.skip').addEventListener('click', endTour);

addEventListener('resize', () => {
  if (ui.tourStep >= 0 && ui.tourTarget && tipBox.style.display === 'block') {
    ui.tourStep--;
    nextTour();
  }
});
export { startTour, endTour, tourBlocker };
