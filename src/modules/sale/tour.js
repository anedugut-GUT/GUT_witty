import { scr } from './state.js';

/* ======= Hướng dẫn từng bước ======= */
var T = { i: -1 };

var STEPS = [
  { sel: '#today', t: 'Hôm nay gọi ai', p: 'Nhìn ở đây trước.' },
  { sel: '#today [data-open]', t: 'Bấm tên khách', p: 'Bấm thử khách đầu tiên.', tap: 1 },
  { sel: '#nextc', t: 'Việc tiếp theo', p: 'Sổ nhắc bạn làm gì.' },
  { sel: '#journey', t: 'Lịch sử chăm khách', p: 'Mỗi lần gọi là 1 dòng.' },
  { sel: '#nextc [data-act=log]', t: 'Gọi xong, bấm "Ghi lại"', p: 'Hoặc nút vàng tròn ở dưới.', tap: 1 },
  { sel: '[data-act=mic]', t: 'Nói, khỏi gõ', p: 'Sổ tự ghi thành chữ.', tap: 1 },
  { sel: '#moods', t: 'Khách vui hay lo?', p: 'Bấm 1 gương mặt.', tap: 1 },
  { sel: '[data-act=save]', t: 'Bấm "Lưu vào sổ"', p: 'Xong. Sổ ghi tên bạn.', tap: 1 },
  { sel: '#nextc', t: 'Sổ đã cập nhật', p: 'Việc tiếp theo đã đổi.' },
  { sel: '[data-tab=can]', t: 'Bấm "Căn nhà"', p: 'Căn bạn đã đi xem.', tap: 1 },
  { sel: '#ghican', t: 'Đi xem nhà, ghi ngay', p: 'Hình, hướng, phòng, toilet, vị trí.' },
  { sel: '[data-act=log].plus', t: 'Xong rồi!', p: 'Nhớ: gọi xong, bấm nút vàng.', end: 1 },
];

var tourEl = document.getElementById('tour'),
  phoneEl = document.getElementById('phone');

function placeTour() {
  if (T.i < 0 || T.i >= STEPS.length) {
    tourEl.hidden = true;
    tourEl.innerHTML = '';
    return;
  }
  var st = STEPS[T.i],
    tg = phoneEl.querySelector(st.sel);
  if (!tg) {
    tourEl.hidden = true;
    return;
  }
  tourEl.hidden = false;
  var box = tg.closest('.sheet') || scr;
  if (box.contains(tg)) {
    var br = box.getBoundingClientRect(),
      r0 = tg.getBoundingClientRect();
    if (r0.top < br.top + 60 || r0.bottom > br.bottom - 200) box.scrollTop += r0.top - br.top - Math.max(70, (br.height - r0.height) / 3);
  }
  var P = phoneEl.getBoundingClientRect(),
    r = tg.getBoundingClientRect(),
    pad = 6;
  var x = r.left - P.left - pad,
    y = r.top - P.top - pad,
    w = r.width + pad * 2,
    h = r.height + pad * 2;
  var below = y + h + 200 < P.height;
  tourEl.innerHTML =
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
    (below ? 'top:' + (y + h + 12) : 'bottom:' + (P.height - y + 12)) +
    'px"><span class="n">Bước ' +
    (T.i + 1) +
    ' / ' +
    STEPS.length +
    '</span><b>' +
    st.t +
    '</b><p>' +
    st.p +
    '</p>' +
    '<div class="row" style="justify-content:space-between">' +
    (st.tap ? '<span class="tap"><i></i>Bấm vào chỗ sáng</span>' : '<span></span>') +
    '<span class="row" style="gap:6px">' +
    (st.end ? '' : '<button data-tour="skip" style="min-height:44px;padding:0 10px;font-weight:600;color:#5E6573">Bỏ qua</button>') +
    (st.tap
      ? ''
      : '<button data-tour="next" class="btn y" style="width:auto;padding:0 18px;height:44px">' +
        (st.end ? 'Xong' : 'Tiếp') +
        '</button>') +
    '</span></div></div>';
}

tourEl.addEventListener('click', function (e) {
  var b = e.target.closest('[data-tour]');
  if (b) {
    if (b.dataset.tour === 'skip' || STEPS[T.i].end) T.i = -1;
    else T.i++;
    placeTour();
    return;
  }
  if (e.target.closest('.tip')) return;
  var st = STEPS[T.i];
  if (!st || !st.tap) return;
  var tg = phoneEl.querySelector(st.sel),
    r = tg.getBoundingClientRect();
  if (e.clientX < r.left - 6 || e.clientX > r.right + 6 || e.clientY < r.top - 6 || e.clientY > r.bottom + 6) return;
  tourEl.style.pointerEvents = 'none';
  var under = document.elementFromPoint(e.clientX, e.clientY);
  tourEl.style.pointerEvents = '';
  var hit = under && tg.contains(under) ? under.closest('button') || tg : tg;
  if (st.sel === '#moods' && !hit.closest('[data-mood]')) hit = tg.querySelector('[data-mood="2"]');
  T.i++;
  hit.click();
  placeTour();
});

window.addEventListener('resize', placeTour);
export { T, placeTour };
