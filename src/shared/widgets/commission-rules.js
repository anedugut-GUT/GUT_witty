import { sharedBook } from '../frame.js';

function commissionRules(editable) {
  var book = sharedBook;
  return (
    '<div class="score-card"><b>Mức riêng từng mảng</b>' +
    book.BUSINESS_LINES.map(function (m) {
      return (
        '<div class="score-row"><div><span class="x">' +
        m.name +
        '</span><small>' +
        (book.COMMISSION_CONFIRMED[m.id] ? 'Chủ công ty đã điền' : 'Mức thử, chưa chốt') +
        '</small></div><div class="v">' +
        (editable ? rateInput(m.id) : '<b>' + book.commissionText(m.id) + '</b>') +
        '</div></div>'
      );
    }).join('') +
    '<p>Khách chuyển người thì chia 50/50.</p></div>' +
    '<div class="score-card"><b>Tính thử</b><div class="calc-tabs" style="margin-top:8px">' +
    book.BUSINESS_LINES.map(function (m, i) {
      return '<button data-line="' + m.id + '" class="' + (i ? '' : 'on') + '">' + m.name + '</button>';
    }).join('') +
    '</div><label for="calc-price" id="calc-label" style="display:block;margin-top:8px">' +
    CALCULATOR_LABELS.MB[0] +
    '</label><input id="calc-price" inputmode="decimal" value="3,5"><div class="calc-tabs"><button data-agent-count="1" class="on">Một người chăm</button><button data-agent-count="2">Có chuyển người</button></div><div id="calc-result"></div></div>'
  );
}

var CALCULATOR_LABELS = {
  MB: ['Nhà bán được bao nhiêu tỷ?', '3,5'],
  CT: ['Tiền thuê một tháng (triệu)?', '10'],
  HS: ['Tiền khách ở (triệu)?', '5'],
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
    v = parseFloat(g.value.replace(/\s/g, '').replace(',', '.')),
    b = document.querySelector('[data-agent-count].on').dataset.agentCount === '2';
  if (!(v > 0)) {
    k.innerHTML = '<div class="calc-result">Ghi một con số, ví dụ ' + CALCULATOR_LABELS[m][1] + '</div>';
    return;
  }
  var h = sharedBook.baseCommission({ line: m, price: m === 'MB' ? v : v / 1000 });
  k.innerHTML =
    '<div class="calc-result">' +
    (b
      ? 'Người trước: <b>' + sharedBook.formatMoney(h / 2) + '</b><br>Người đang chăm: <b>' + sharedBook.formatMoney(h / 2) + '</b>'
      : 'Hoa hồng: <b>' + sharedBook.formatMoney(h) + '</b>') +
    '<br><small>' +
    sharedBook.commissionText(m) +
    (sharedBook.COMMISSION_CONFIRMED[m] ? '' : ' (mức thử)') +
    '</small></div>';
}

document.addEventListener('input', function (e) {
  if (e.target.id === 'calc-price') showCalculation();
});

document.addEventListener('change', function (e) {
  var m = e.target.dataset && e.target.dataset.rate;
  if (!m) return;
  var v = parseFloat(e.target.value.replace(',', '.')),
    limit = m === 'CT' ? 12 : 100;
  if (!(v >= 0 && v <= limit)) {
    e.target.value = String(sharedBook.COMMISSION_RATES[m]).replace('.', ',');
    if (window.onRateSaved) onRateSaved('Ghi số từ 0 đến ' + limit);
    return;
  }
  sharedBook.COMMISSION_RATES[m] = v;
  sharedBook.COMMISSION_CONFIRMED[m] = true;
  try {
    parent.FEED.unshift({ text: 'Đổi hoa hồng ' + sharedBook.lineOf(m).name + ': ' + sharedBook.commissionText(m), who: 'Chủ công ty' });
  } catch (_) {}
  if (window.onRateSaved) onRateSaved('Đã lưu: ' + sharedBook.lineOf(m).name + ' ' + sharedBook.commissionText(m), 1);
});

document.addEventListener('click', function (e) {
  var q = e.target.closest && e.target.closest('[data-line]');
  if (!q) return;
  document.querySelectorAll('[data-line]').forEach(function (x) {
    x.classList.toggle('on', x === q);
  });
  document.getElementById('calc-label').textContent = CALCULATOR_LABELS[q.dataset.line][0];
  document.getElementById('calc-price').value = CALCULATOR_LABELS[q.dataset.line][1];
  showCalculation();
});

document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-agent-count]');
  if (!b) return;
  document.querySelectorAll('[data-agent-count]').forEach(function (x) {
    x.classList.toggle('on', x === b);
  });
  showCalculation();
});
export { rateInput, commissionRules, showCalculation };
