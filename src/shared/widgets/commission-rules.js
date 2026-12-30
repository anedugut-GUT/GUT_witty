import { sharedBook } from '../frame.js';
import { likelyMeant, readNumber } from './number-input.js';

function commissionRules(editable) {
  var book = sharedBook;
  return (
    '<div class="score-card"><b>Mức riêng từng mảng</b>' +
    book.BUSINESS_LINES.map(function (m) {
      return (
        '<div class="score-row"><div><span class="x">' +
        m.name +
        '</span><small>' +
        (book.COMMISSION_CONFIRMED[m.id] ? 'Đã chốt' : 'Chưa chốt') +
        '</small></div><div class="v">' +
        (editable ? rateInput(m.id) : '<b>' + book.commissionText(m.id) + '</b>') +
        '</div></div>'
      );
    }).join('') +
    '<div id="rate-confirm"></div><p>Công ty bán được nhà và nhận đủ tiền thì mới chia hoa hồng. Khách chuyển từ sale này sang sale khác thì chia 50-50: sale chăm lúc bán được nhận một nửa, các sale trước chia nhau nửa còn lại. Căn đã ký giữ mức lúc ký.</p><p class="demo-rule">Công ty chưa trừ phần nào: cách chia giữa công ty và sale nhóm còn đang đề xuất.</p></div>' +
    '<div class="score-card"><b>Tính thử</b><div class="calc-tabs" style="margin-top:8px">' +
    book.BUSINESS_LINES.map(function (m, i) {
      return '<button data-line="' + m.id + '" class="' + (i ? '' : 'on') + '" aria-pressed="' + !i + '">' + m.name + '</button>';
    }).join('') +
    '</div><label for="calc-price" id="calc-label" style="display:block;margin-top:8px">' +
    CALCULATOR_LABELS.MB[0] +
    '</label><input id="calc-price" inputmode="decimal" value="3,5"><div id="calc-result"></div></div>'
  );
}

var CALCULATOR_LABELS = {
  MB: ['Nhà bán được bao nhiêu tỷ?', '3,5', 'tỷ'],
  CT: ['Tiền thuê một tháng (triệu)?', '10', 'triệu'],
  HS: ['Tiền khách ở (triệu)?', '5', 'triệu'],
};

var writeNumber = function (value) {
  return String(Math.round(value * 1000) / 1000).replace('.', ',');
};

function rateInput(m) {
  return (
    '<span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap"><input class="rate-input" data-rate="' +
    m +
    '" inputmode="decimal" aria-label="Mức hoa hồng" value="' +
    String(sharedBook.COMMISSION_RATES[m]).replace('.', ',') +
    '" style="width:64px;min-height:44px;margin:0;text-align:center;border:1.5px solid #1F7A3D;border-radius:10px;font:inherit;font-weight:800;background:var(--card,#fff)"><small>' +
    sharedBook.COMMISSION_UNITS[m].trim() +
    '</small></span>'
  );
}

function showCalculation() {
  var g = document.getElementById('calc-price'),
    k = document.getElementById('calc-result');
  if (!g || !k) return;
  var m = document.querySelector('[data-line].on').dataset.line,
    v = readNumber(g.value),
    unit = CALCULATOR_LABELS[m][2];
  if (!(v > 0)) {
    k.innerHTML = '<div class="calc-result">Ghi một con số, ví dụ ' + CALCULATOR_LABELS[m][1] + '</div>';
    return;
  }
  var meant = likelyMeant(v, unit);
  if (meant) {
    k.innerHTML =
      '<div class="calc-result unit-check" role="status">Số này lớn quá. Ý bạn là ' +
      writeNumber(meant) +
      ' ' +
      unit +
      '?<button class="rate-no" data-calc-fix="' +
      writeNumber(meant) +
      '">Đúng, dùng ' +
      writeNumber(meant) +
      ' ' +
      unit +
      '</button></div>';
    return;
  }
  var h = sharedBook.baseCommission({ line: m, price: m === 'MB' ? v : v / 1000 });
  k.innerHTML =
    '<div class="calc-result">' +
    'Hoa hồng tạm tính: <b>' +
    sharedBook.formatMoney(h) +
    '</b>' +
    '<br><small>Ví dụ ' +
    writeNumber(v) +
    ' ' +
    unit +
    ' × ' +
    sharedBook.commissionText(m) +
    (sharedBook.COMMISSION_CONFIRMED[m] ? '' : ', chưa chốt') +
    '</small></div>';
}

document.addEventListener('input', function (e) {
  if (e.target.id === 'calc-price') showCalculation();
});

/* The owner typed a new rate. Nothing changes until they say yes, and homes already signed keep their rate. */
var pendingRate = null;

function rateConfirmBox() {
  var p = pendingRate,
    old = sharedBook.COMMISSION_RATES[p.line],
    name = sharedBook.lineOf(p.line).name,
    unit = sharedBook.COMMISSION_UNITS[p.line],
    isTenfold = old > 0 && (p.value * 10 === old || p.value === old * 10);
  return (
    '<div class="rate-confirm" role="alertdialog" aria-label="Đổi mức hoa hồng"><b>Đổi ' +
    name +
    ' từ ' +
    writeNumber(old) +
    unit +
    ' thành ' +
    writeNumber(p.value) +
    unit +
    '?</b>' +
    (isTenfold ? '<span class="warn">Mức mới gấp hoặc bằng một phần mười mức cũ. Bạn xem có gõ thừa hay thiếu số 0 không.</span>' : '') +
    '<span>Áp cho căn ký từ hôm nay. Căn đã ký giữ mức cũ.</span><span class="rate-buttons"><button class="rate-yes" data-rate-confirm>Đổi mức</button><button class="rate-no" data-rate-cancel>Giữ mức cũ</button></span></div>'
  );
}

/* The rate can be typed on the rules page and on the homes page of the owner. The question goes right under it. */
function showRateConfirm() {
  var box = document.getElementById('rate-confirm');
  if (!box && pendingRate) {
    var input = document.querySelector('[data-rate="' + pendingRate.line + '"]'),
      row = input && input.closest('div');
    if (!row) return;
    box = document.createElement('div');
    box.id = 'rate-confirm';
    row.after(box);
  }
  if (box) box.innerHTML = pendingRate ? rateConfirmBox() : '';
}

document.addEventListener('change', function (e) {
  var m = e.target.dataset && e.target.dataset.rate;
  if (!m) return;
  var v = readNumber(e.target.value),
    limit = m === 'CT' ? 12 : 100;
  if (!(v >= 0 && v <= limit)) {
    e.target.value = writeNumber(sharedBook.COMMISSION_RATES[m]);
    if (window.onRateSaved) onRateSaved('Ghi số từ 0 đến ' + limit);
    return;
  }
  if (v === sharedBook.COMMISSION_RATES[m]) return;
  pendingRate = { line: m, value: v };
  showRateConfirm();
});

document.addEventListener('click', function (e) {
  if (!e.target.closest) return;
  var fix = e.target.closest('[data-calc-fix]');
  if (fix) {
    document.getElementById('calc-price').value = fix.dataset.calcFix;
    showCalculation();
    return;
  }
  if (!pendingRate) return;
  if (e.target.closest('[data-rate-cancel]')) {
    var input = document.querySelector('[data-rate="' + pendingRate.line + '"]');
    if (input) input.value = writeNumber(sharedBook.COMMISSION_RATES[pendingRate.line]);
    pendingRate = null;
    showRateConfirm();
    return;
  }
  if (!e.target.closest('[data-rate-confirm]')) return;
  var m = pendingRate.line,
    v = pendingRate.value,
    old = sharedBook.commissionText(m),
    kept = sharedBook.lockSignedRates(m);
  pendingRate = null;
  sharedBook.COMMISSION_RATES[m] = v;
  sharedBook.COMMISSION_CONFIRMED[m] = true;
  try {
    parent.FEED.unshift({
      text: 'Đổi hoa hồng ' + sharedBook.lineOf(m).name + ': ' + old + ' thành ' + sharedBook.commissionText(m),
      who: 'Chủ công ty',
    });
  } catch (_) {}
  showRateConfirm();
  if (window.onRateSaved)
    onRateSaved(
      'Đã lưu: ' + sharedBook.lineOf(m).name + ' ' + sharedBook.commissionText(m) + (kept ? '. ' + kept + ' khách đã ký giữ mức cũ.' : ''),
      1,
    );
});

document.addEventListener('click', function (e) {
  var q = e.target.closest && e.target.closest('[data-line]');
  if (!q) return;
  document.querySelectorAll('[data-line]').forEach(function (x) {
    x.classList.toggle('on', x === q);
    x.setAttribute('aria-pressed', x === q);
  });
  document.getElementById('calc-label').textContent = CALCULATOR_LABELS[q.dataset.line][0];
  document.getElementById('calc-price').value = CALCULATOR_LABELS[q.dataset.line][1];
  showCalculation();
});

export { rateInput, commissionRules, showCalculation };
