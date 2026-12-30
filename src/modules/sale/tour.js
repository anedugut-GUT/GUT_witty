import { screenEl } from './state.js';

/* Step-by-step guide */
var tour = { step: -1 };

var STEPS = [
  { selector: '#call-now, .customer-row', title: 'Gọi ai trước', text: 'Sổ xếp sẵn khách cần nhất lên đầu, kèm lý do.' },
  { selector: '#call-now [data-dial], .customer-row [data-dial]', title: 'Bấm "Gọi"', text: 'Gọi xong, bảng ghi tự mở.', tap: 1 },
  { selector: '[data-result=yes]', title: 'Khách có nghe máy không?', text: 'Bấm "Nói chuyện được" để ghi tiếp.', tap: 1 },
  { selector: '[data-act=mic]', title: 'Nói, khỏi gõ', text: 'Bấm micro, nói câu khách nói.' },
  { selector: '[data-act=save]', title: 'Bấm "Lưu vào sổ"', text: 'Ngày gọi lại đã chọn sẵn, đổi được.', end: 1 },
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
    // Nothing to point at, such as a day without calls. A tour that stays open would stop the book from refreshing.
    tour.step = -1;
    tourLayer.hidden = true;
    tourLayer.innerHTML = '';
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
