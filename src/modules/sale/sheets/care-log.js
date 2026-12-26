import { esc, faceSvg, ic, kIc } from '../format.js';
import { C, KH, ME, MOOD, S, stageOf } from '../state.js';
import { CHUA, TICH } from '../../../shared/widgets/potential.js';

/* Bản 7: ô kiểm trước khi nhận cọc. Xanh = đạt, đỏ = dừng */
function vCong(c, L) {
  var a = C.congCoc(c, L.can, L.tra),
    loi = a.filter(function (x) {
      return !x.ok;
    }),
    hs = c.da === 'HS',
    san = loi.some(function (x) {
      return x.k === 'san';
    });
  return (
    '<div role="status" class="card" style="padding:12px 14px;display:flex;flex-direction:column;gap:8px;border:2px solid ' +
    (loi.length ? '#B42318' : '#0f766e') +
    '"><b style="font-size:16px;color:' +
    (loi.length ? '#B42318' : '#0f5f58') +
    '">' +
    (loi.length ? (hs ? 'Dừng lại, chưa ký được' : 'Dừng lại, chưa nhận cọc được') : hs ? 'Đủ điều kiện đi tiếp' : 'Được nhận cọc') +
    '</b>' +
    a
      .map(function (x) {
        return (
          '<div class="row" style="gap:8px;align-items:flex-start;font-size:14px;line-height:1.4"><span style="flex:none">' +
          (x.ok ? TICH : CHUA) +
          '</span><span><b>' +
          esc(x.t) +
          '</b>' +
          (x.s ? '<br>' + esc(x.s) : '') +
          '</span></div>'
        );
      })
      .join('') +
    (san ? '<button class="btn w" data-act="hoichu">Nhờ trưởng nhóm hỏi chủ nhà</button>' : '') +
    (!loi.length && !hs ? '<div class="sub">Nhớ: dùng mẫu cọc công ty, tiền cọc vào đúng nơi.</div>' : '') +
    '</div>'
  );
}

document.addEventListener('input', function (e) {
  var k = document.getElementById('cong');
  if (e.target.id !== 'tra' || !k || !S.log) return;
  S.log.tra = e.target.value;
  k.innerHTML = vCong(C.tim(S.log.id), S.log);
});

function sLog() {
  var L = S.log,
    c = KH.filter(function (x) {
      return x.id === L.id;
    })[0];
  var o = '<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Ghi lần chăm"><div class="grab"></div>';
  o +=
    '<div class="row" style="justify-content:space-between"><b style="font-size:18px">Ghi lần chăm</b><button data-act="close" style="min-height:44px;padding:0 6px;font-weight:600;color:#5E6573">Huỷ</button></div>';
  o +=
    '<div class="card" style="padding:10px 14px;border:2px solid #C9A54A"><span class="sub">Đang ghi cho</span><b style="display:block;font-size:18px">' +
    esc(c.name) +
    '</b></div><div class="lbl">Đổi khách khác?</div><div class="pills">' +
    KH.filter(function (x) {
      return x.carer === ME;
    })
      .map(function (x) {
        return '<button data-pick="' + x.id + '" class="' + (x.id === L.id ? 'on' : '') + '">' + esc(x.name) + '</button>';
      })
      .join('') +
    '</div>';
  o +=
    '<div class="lbl">Liên lạc qua</div><div class="seg">' +
    ['Gọi', 'Zalo', 'Gặp']
      .map(function (k) {
        return (
          '<button data-k="' +
          k +
          '" class="' +
          (L.k === k ? 'on' : '') +
          '" style="display:inline-flex;align-items:center;justify-content:center;gap:6px"><span style="display:inline-flex;background:#fff;border-radius:8px;padding:3px">' +
          kIc(k, 18) +
          '</span>' +
          k +
          '</button>'
        );
      })
      .join('') +
    '</div>';
  o +=
    '<button data-act="miss" class="btn ' +
    (L.miss ? 'y' : 'w') +
    '" style="min-height:46px">' +
    kIc('Gọi', 18) +
    (L.miss ? ' Khách không nghe máy ✓' : ' Khách không nghe máy') +
    '</button>';
  o +=
    '<label class="lbl" for="cb">Hẹn gọi lại: chọn ngày và giờ' +
    (L.miss ? '' : ' (nếu có)') +
    '</label><input id="cb" type="datetime-local" class="inp" value="' +
    esc(L.cb || '') +
    '" style="height:48px">';
  if (L.miss) {
    o +=
      '<div class="sub" style="text-align:center">Sổ ghi: gọi, khách không nghe máy. Tới giờ hẹn, sổ nhắc bạn.</div><button class="btn y" data-act="save">Lưu vào sổ</button></div></div>';
    return o;
  }
  o += L.showGuess
    ? '<div class="lbl">Bạn đoán khách sẽ nói gì?</div><input id="guess" placeholder="Ví dụ: Khách sẽ chê giá" style="height:44px;border-radius:12px;border:1px solid var(--line);padding:0 12px;background:#fff" value="' +
      esc(L.guess) +
      '">'
    : '<button data-act="guess" style="align-self:flex-start;padding:0;min-height:44px;font-size:14px;text-align:left;font-weight:700;color:#8A6D1F">Đoán trước khách sẽ nói gì (không bắt buộc)</button>';
  o +=
    '<div class="row" style="justify-content:space-between"><div class="lbl">Khách nói gì?</div><button data-act="mic" style="min-height:40px;padding:0 12px;border-radius:999px;background:#fff;border:1px solid var(--line);font-size:13px;font-weight:700;display:flex;align-items:center;gap:6px"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>Nói, khỏi gõ</button></div><textarea id="said" placeholder="Ghi đúng câu khách nói. Ví dụ: Vợ anh muốn xem căn thật trước">' +
    esc(L.said) +
    '</textarea>';
  o +=
    '<div class="lbl">Khách vui hay lo?</div><div id="moods" class="row" style="gap:12px">' +
    [1, 2, 3]
      .map(function (m) {
        return (
          '<button data-mood="' +
          m +
          '" class="face ' +
          (L.mood === m ? 'on' : '') +
          '" aria-label="' +
          MOOD[m] +
          '">' +
          faceSvg(m, 26) +
          '</button><span class="sub" style="margin-left:-6px">' +
          MOOD[m] +
          '</span>'
        );
      })
      .join('') +
    '</div>';
  var avail = stageOf(c) < 5 ? (c.da === 'MB' ? ['hen', 'xem', 'coc', 'vay', 'ky'] : ['hen', 'xem', 'coc', 'ky']) : ['giao', 'gt'];
  o +=
    '<div class="lbl">Có gì mới?</div><div class="pills">' +
    avail
      .map(function (s) {
        return '<button data-sig="' + s + '" class="' + (L.sig.indexOf(s) >= 0 ? 'on' : '') + '">' + C.tenSig(c, s) + '</button>';
      })
      .join('') +
    '</div>';
  if (!c.loan && stageOf(c) < 5)
    o +=
      '<div class="row" style="gap:8px"><input id="when" placeholder="' +
      (c.da === 'HS' ? 'Khi nào giao nhà?' : 'Cần nhà khi nào?') +
      '" style="flex:1;height:44px;border-radius:12px;border:1px solid var(--line);padding:0 12px;min-width:0" value="' +
      esc(L.when) +
      '"><input id="loan" placeholder="' +
      (c.da === 'MB' ? 'Có cần vay không?' : c.da === 'HS' ? 'Muốn giá mấy một đêm?' : 'Trả được bao nhiêu?') +
      '" style="flex:1;height:44px;border-radius:12px;border:1px solid var(--line);padding:0 12px;min-width:0" value="' +
      esc(L.loan) +
      '"></div>';
  var chotL = L.sig.indexOf('coc') >= 0 || L.sig.indexOf('ky') >= 0,
    hs = c.da === 'HS';
  if (L.sig.indexOf('hen') >= 0 || L.sig.indexOf('xem') >= 0 || chotL) {
    var cs = C.CAN.filter(function (x) {
      return x.da === c.da && (x.id === L.can || (x.st >= 2 && x.st < 4 && (!hs || !C.khCan(x.id).length)));
    })
      .sort(function (a, b) {
        return (b.id === L.can) - (a.id === L.can) || (b.phu === ME) - (a.phu === ME);
      })
      .slice(0, 5);
    o +=
      '<div class="lbl">' +
      (hs ? 'Nhà nào của chủ nhà?' : 'Căn nào?') +
      '</div><div class="pills">' +
      cs
        .map(function (x) {
          return (
            '<button data-lcan="' +
            x.id +
            '" class="' +
            (L.can === x.id ? 'on' : '') +
            '">' +
            esc(x.ten) +
            ' (' +
            x.id +
            ')' +
            (!hs && C.giuCan(x.id, c.id)
              ? ' · <span style="color:' + (L.can === x.id ? 'inherit' : '#B42318') + '">đã có người cọc</span>'
              : '') +
            '</button>'
          );
        })
        .join('') +
      '</div><button class="btn w" data-act="ghicanlog">' +
      ic('plus', 18) +
      'Căn mới, ghi ngay tại nhà</button>' +
      (hs
        ? ''
        : '<label class="lbl" for="tra">Khách trả giá (nếu có)</label><input id="tra" class="inp" placeholder="' +
          (c.da === 'CT' ? 'Ví dụ: chị trả 8 triệu' : 'Ví dụ: anh trả 3,3 tỷ') +
          '" value="' +
          esc(L.tra || '') +
          '">') +
      (chotL ? '<div id="cong">' + vCong(c, L) + '</div>' : '');
  }
  if (!c.gia && (L.sig.indexOf('coc') >= 0 || L.sig.indexOf('ky') >= 0))
    o +=
      '<label class="lbl" for="gia">' +
      (hs ? 'Tiền khách trả một kỳ ở' : 'Giá căn khách chọn') +
      ' (' +
      (c.da === 'MB' ? 'tỷ' : 'triệu') +
      ')</label><input id="gia" class="inp" inputmode="decimal" placeholder="' +
      (c.da === 'MB' ? 'Ví dụ: 3,5' : 'Ví dụ: 8') +
      '" value="' +
      esc(L.gia || '') +
      '">';
  if (L.sig.indexOf('xem') >= 0 && !hs) {
    o +=
      '<div class="lbl">Khách thấy đi xem dễ không?</div><div class="seg">' +
      [1, 2, 3, 4, 5]
        .map(function (n) {
          return '<button data-ces="' + n + '" class="' + (L.ces === n ? 'on' : '') + '">' + n + '</button>';
        })
        .join('') +
      '</div><div class="row sub" style="justify-content:space-between;margin-top:-6px"><span>Rất khó</span><span>Rất dễ</span></div>';
  }
  o +=
    '<div class="sub" style="text-align:center">Lần chăm này ghi tên <b>' +
    esc(c.carer) +
    '</b>, có ngày giờ.</div><button class="btn y" data-act="save">Lưu vào sổ</button></div></div>';
  return o;
}
export { sLog };
