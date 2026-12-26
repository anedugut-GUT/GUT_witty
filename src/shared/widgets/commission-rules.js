import { CTY } from '../frame.js';

function luatHH(sua) {
  var C = CTY;
  return (
    '<div class="td"><b>Mức riêng từng mảng</b>' +
    C.DA.map(function (m) {
      return (
        '<div class="tdr"><div><span class="x">' +
        m.ten +
        '</span><small>' +
        (C.HHOK[m.id] ? 'Chủ công ty đã điền' : 'Mức thử, chưa chốt') +
        '</small></div><div class="v">' +
        (sua ? hhIn(m.id) : '<b>' + C.hhTxt(m.id) + '</b>') +
        '</div></div>'
      );
    }).join('') +
    '<p>Khách chuyển người thì chia 50/50.</p></div>' +
    '<div class="td"><b>Tính thử</b><div class="tinh2" style="margin-top:8px">' +
    C.DA.map(function (m, i) {
      return '<button data-tm="' + m.id + '" class="' + (i ? '' : 'on') + '">' + m.ten + '</button>';
    }).join('') +
    '</div><label for="tinhgia" id="tinhlb" style="display:block;margin-top:8px">' +
    TLB.MB[0] +
    '</label><input id="tinhgia" inputmode="decimal" value="3,5"><div class="tinh2"><button data-tinh="1" class="on">Một người chăm</button><button data-tinh="2">Có chuyển người</button></div><div id="tinhkq"></div></div>'
  );
}

var TLB = { MB: ['Nhà bán được bao nhiêu tỷ?', '3,5'], CT: ['Tiền thuê một tháng (triệu)?', '10'], HS: ['Tiền khách ở (triệu)?', '5'] };

function hhIn(m) {
  return (
    '<span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap"><input class="hhin" data-hh="' +
    m +
    '" inputmode="decimal" aria-label="Mức hoa hồng" value="' +
    String(CTY.HH[m]).replace('.', ',') +
    '" style="width:64px;min-height:44px;margin:0;text-align:center;border:1.5px solid #1F7A3D;border-radius:10px;font:inherit;font-weight:800;background:#fff"><small>' +
    CTY.HHD[m].trim() +
    '</small></span>'
  );
}

function tinhKQ() {
  var g = document.getElementById('tinhgia'),
    k = document.getElementById('tinhkq');
  if (!g || !k) return;
  var m = document.querySelector('[data-tm].on').dataset.tm,
    v = parseFloat(g.value.replace(/\s/g, '').replace(',', '.')),
    b = document.querySelector('[data-tinh].on').dataset.tinh === '2';
  if (!(v > 0)) {
    k.innerHTML = '<div class="kq">Ghi một con số, ví dụ ' + TLB[m][1] + '</div>';
    return;
  }
  var h = CTY.hhGoc({ da: m, gia: m === 'MB' ? v : v / 1000 });
  k.innerHTML =
    '<div class="kq">' +
    (b
      ? 'Người trước: <b>' + CTY.tien(h / 2) + '</b><br>Người đang chăm: <b>' + CTY.tien(h / 2) + '</b>'
      : 'Hoa hồng: <b>' + CTY.tien(h) + '</b>') +
    '<br><small>' +
    CTY.hhTxt(m) +
    (CTY.HHOK[m] ? '' : ' (mức thử)') +
    '</small></div>';
}

document.addEventListener('input', function (e) {
  if (e.target.id === 'tinhgia') tinhKQ();
});

document.addEventListener('change', function (e) {
  var m = e.target.dataset && e.target.dataset.hh;
  if (!m) return;
  var v = parseFloat(e.target.value.replace(',', '.')),
    mx = m === 'CT' ? 12 : 100;
  if (!(v >= 0 && v <= mx)) {
    e.target.value = String(CTY.HH[m]).replace('.', ',');
    if (window.baoHH) baoHH('Ghi số từ 0 đến ' + mx);
    return;
  }
  CTY.HH[m] = v;
  CTY.HHOK[m] = true;
  try {
    parent.FEED.unshift({ t: 'Đổi hoa hồng ' + CTY.duan(m).ten + ': ' + CTY.hhTxt(m), w: 'Chủ công ty' });
  } catch (_) {}
  if (window.baoHH) baoHH('Đã lưu: ' + CTY.duan(m).ten + ' ' + CTY.hhTxt(m), 1);
});

document.addEventListener('click', function (e) {
  var q = e.target.closest && e.target.closest('[data-tm]');
  if (!q) return;
  document.querySelectorAll('[data-tm]').forEach(function (x) {
    x.classList.toggle('on', x === q);
  });
  document.getElementById('tinhlb').textContent = TLB[q.dataset.tm][0];
  document.getElementById('tinhgia').value = TLB[q.dataset.tm][1];
  tinhKQ();
});

document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-tinh]');
  if (!b) return;
  document.querySelectorAll('[data-tinh]').forEach(function (x) {
    x.classList.toggle('on', x === b);
  });
  tinhKQ();
});
export { hhIn, luatHH, tinhKQ };
