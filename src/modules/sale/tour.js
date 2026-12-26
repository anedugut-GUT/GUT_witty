import { screenEl } from './state.js';

/* Step-by-step guide */
var tour = { step: -1 };

var STEPS = [
  { selector: '#today', title: 'Hôm nay gọi ai', text: 'Nhìn ở đây trước.' },
  { selector: '#today [data-open]', title: 'Bấm tên khách', text: 'Bấm thử khách đầu tiên.', tap: 1 },
  { selector: '#next-task', title: 'Việc tiếp theo', text: 'Sổ nhắc bạn làm gì.' },
  { selector: '#journey', title: 'Lịch sử chăm khách', text: 'Mỗi lần gọi là 1 dòng.' },
  { selector: '#next-task [data-act=log]', title: 'Gọi xong, bấm "Ghi lại"', text: 'Hoặc nút vàng tròn ở dưới.', tap: 1 },
  { selector: '[data-act=mic]', title: 'Nói, khỏi gõ', text: 'Sổ tự ghi thành chữ.', tap: 1 },
  { selector: '#moods', title: 'Khách vui hay lo?', text: 'Bấm 1 gương mặt.', tap: 1 },
  { selector: '[data-act=save]', title: 'Bấm "Lưu vào sổ"', text: 'Xong. Sổ ghi tên bạn.', tap: 1 },
  { selector: '#next-task', title: 'Sổ đã cập nhật', text: 'Việc tiếp theo đã đổi.' },
  { selector: '[data-tab=homes]', title: 'Bấm "Căn nhà"', text: 'Căn bạn đã đi xem.', tap: 1 },
  { selector: '#add-home', title: 'Đi xem nhà, ghi ngay', text: 'Hình, hướng, phòng, toilet, vị trí.' },
  { selector: '[data-act=log].plus', title: 'Xong rồi!', text: 'Nhớ: gọi xong, bấm nút vàng.', end: 1 },
];

var tourLayer = document.getElementById('tour'),
  phoneFrame = document.getElementById('phone');

function placeTour() {
  if (tour.step < 0 || tour.step >= STEPS.length) {
    tourLayer.hidden = true;
    tourLayer.innerHTML = '';
    return;
  }
  var step = STEPS[tour.step],
    target = phoneFrame.querySelector(step.selector);
  if (!target) {
    tourLayer.hidden = true;
    return;
  }
  tourLayer.hidden = false;
  var box = target.closest('.sheet') || screenEl;
  if (box.contains(target)) {
    var boxRect = box.getBoundingClientRect(),
      targetBox = target.getBoundingClientRect();
    if (targetBox.top < boxRect.top + 60 || targetBox.bottom > boxRect.bottom - 200)
      box.scrollTop += targetBox.top - boxRect.top - Math.max(70, (boxRect.height - targetBox.height) / 3);
  }
  var phoneRect = phoneFrame.getBoundingClientRect(),
    targetRect = target.getBoundingClientRect(),
    padding = 6;
  var x = targetRect.left - phoneRect.left - padding,
    y = targetRect.top - phoneRect.top - padding,
    w = targetRect.width + padding * 2,
    h = targetRect.height + padding * 2;
  var below = y + h + 200 < phoneRect.height;
  tourLayer.innerHTML =
    '<div class="hole" style="left:' +
    x +
    'px;top:' +
    y +
    'px;width:' +
    w +
    'px;height:' +
    h +
    'px"></div>' +
    '<div class="tip" role="dialog" aria-live="polite" style="' +
    (below ? 'top:' + (y + h + 12) : 'bottom:' + (phoneRect.height - y + 12)) +
    'px"><span class="n">Bước ' +
    (tour.step + 1) +
    ' / ' +
    STEPS.length +
    '</span><b>' +
    step.title +
    '</b><p>' +
    step.text +
    '</p>' +
    '<div class="row" style="justify-content:space-between">' +
    (step.tap ? '<span class="tap"><i></i>Bấm vào chỗ sáng</span>' : '<span></span>') +
    '<span class="row" style="gap:6px">' +
    (step.end ? '' : '<button data-tour="skip" style="min-height:44px;padding:0 10px;font-weight:600;color:#5E6573">Bỏ qua</button>') +
    (step.tap
      ? ''
      : '<button data-tour="next" class="btn y" style="width:auto;padding:0 18px;height:44px">' +
        (step.end ? 'Xong' : 'Tiếp') +
        '</button>') +
    '</span></div></div>';
}

tourLayer.addEventListener('click', function (e) {
  var b = e.target.closest('[data-tour]');
  if (b) {
    if (b.dataset.tour === 'skip' || STEPS[tour.step].end) tour.step = -1;
    else tour.step++;
    placeTour();
    return;
  }
  if (e.target.closest('.tip')) return;
  var step = STEPS[tour.step];
  if (!step || !step.tap) return;
  var target = phoneFrame.querySelector(step.selector),
    targetRect = target.getBoundingClientRect();
  if (
    e.clientX < targetRect.left - 6 ||
    e.clientX > targetRect.right + 6 ||
    e.clientY < targetRect.top - 6 ||
    e.clientY > targetRect.bottom + 6
  )
    return;
  tourLayer.style.pointerEvents = 'none';
  var under = document.elementFromPoint(e.clientX, e.clientY);
  tourLayer.style.pointerEvents = '';
  var hit = under && target.contains(under) ? under.closest('button') || target : target;
  if (step.selector === '#moods' && !hit.closest('[data-mood]')) hit = target.querySelector('[data-mood="2"]');
  tour.step++;
  hit.click();
  placeTour();
});

window.addEventListener('resize', placeTour);
export { tour, placeTour };
