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
        '</div></div>' +
        shareRow(m.id, editable)
      );
    }).join('') +
    '<div id="rate-confirm"></div><p><b>Khách trả phí cho công ty. Công ty giữ phần của mình trước, còn lại mới chia cho sale.</b></p><p>Công ty bán được nhà và nhận đủ tiền thì mới chia hoa hồng. Khách chuyển từ sale này sang sale khác thì chia 50-50: sale chăm lúc bán được nhận một nửa, các sale trước chia nhau nửa còn lại. Căn đã ký giữ mức lúc ký.</p><p class="demo-rule">Dòng ghi "đề xuất" là số của nhóm, chủ công ty chưa chốt.</p></div>' +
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

/* "Sale nhận 50%, công ty giữ 50%". The owner types the first number; the second follows from it. */
function shareRow(line, editable) {
  var share = sharedBook.AGENT_SHARES[line],
    isDecided = sharedBook.AGENT_SHARES_DECIDED[line];
  return (
    '<div class="score-row share-row"><div>Trong đó sale nhận<small>' +
    (isDecided ? '' : 'Đề xuất. ') +
    'Công ty giữ <b data-company-share="' +
    line +
    '">' +
    writeNumber(100 - share) +
    '%</b></small></div><div class="v">' +
    (editable
      ? '<span style="display:inline-flex;align-items:center;gap:6px"><input class="rate-input" data-agent-share="' +
        line +
        '" inputmode="decimal" aria-label="Phần của sale, ' +
        sharedBook.lineOf(line).name +
        '" value="' +
        writeNumber(share) +
        '" style="width:64px;min-height:44px;margin:0;text-align:center;border:1.5px solid #1F7A3D;border-radius:10px;font:inherit;font-weight:800;background:var(--card,#fff)"><small>%</small></span>'
      : '<b>' + writeNumber(share) + '%</b>') +
    '</div></div>'
  );
}

document.addEventListener('change', function (e) {
  var line = e.target.dataset && e.target.dataset.agentShare;
  if (!line) return;
  var share = readNumber(e.target.value),
    old = sharedBook.AGENT_SHARES[line],
    name = sharedBook.lineOf(line).name;
  if (!(share >= 0 && share <= 100)) {
    e.target.value = writeNumber(old);
    if (window.onRateSaved) onRateSaved('Ghi số từ 0 đến 100');
    return;
  }
  share = Math.round(share * 1000) / 1000;
  // What agents were told at signing stands: a share decided before is written down for every signed customer first.
  var wasDecided = sharedBook.AGENT_SHARES_DECIDED[line],
    kept = wasDecided ? sharedBook.lockSignedRates(line) : 0;
  sharedBook.AGENT_SHARES[line] = share;
  sharedBook.AGENT_SHARES_DECIDED[line] = true;
  var words = name + ': sale nhận ' + writeNumber(share) + '%, công ty giữ ' + writeNumber(100 - share) + '%';
  parent.FEED.unshift({ text: 'Chốt phần chia ' + words, who: 'Chủ công ty' });
  var company = document.querySelector('[data-company-share="' + line + '"]');
  if (company) company.textContent = writeNumber(100 - share) + '%';
  showCalculation();
  if (window.onRateSaved)
    onRateSaved(
      'Đã lưu. ' +
        words +
        (wasDecided ? (kept ? '. ' + kept + ' khách đã ký giữ mức cũ.' : '') : '. Trước đây chưa chốt, nên áp cho cả căn đã ký'),
      1,
    );
});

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
  var example = { line: m, price: m === 'MB' ? v : v / 1000 },
    h = sharedBook.baseCommission(example);
  k.innerHTML =
    '<div class="calc-result">' +
    'Khách trả phí: <b>' +
    sharedBook.formatMoney(h) +
    '</b><br>Công ty giữ: <b>' +
    sharedBook.formatMoney(sharedBook.companyPart(example)) +
    '</b><br>Sale nhận: <b>' +
    sharedBook.formatMoney(sharedBook.agentsPart(example)) +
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
