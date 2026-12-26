import { esc, fmt, ic } from '../format.js';
import { C, ME, S, stageOf } from '../state.js';
import { boCan } from '../../../shared/widgets/home-grid.js';

/* ======= Tấm: Ghi lần chăm ======= */
var CZC = ['#F5ECD3', '#FDE2E1', '#e6f4f1', '#e6f4f1', '#E1E4EA'],
  CZT = ['#5c4300', '#7A1F1F', '#0f5f58', '#0f5f58', '#1B2A4E'];

function cchip(x) {
  return (
    '<span class="chip" style="background:' +
    CZC[x.st] +
    ';color:' +
    CZT[x.st] +
    '">' +
    C.tenCST(x, x.st) +
    '</span>' +
    (x.st < 4 && x.theChap === 'Đang thế chấp' ? ' <span class="chip" style="background:#B42318;color:#fff">Đang thế chấp</span>' : '')
  );
}

function vCan() {
  var mg = S.mg || '',
    cua = S.canAll
      ? C.CAN
      : C.CAN.filter(function (x) {
          return x.phu === ME;
        }),
    ds = cua
      .filter(function (x) {
        return !mg || x.da === mg;
      })
      .sort(function (a, b) {
        return a.st - b.st || b.ngay - a.ngay;
      });
  var o = '<div class="hero" style="padding-bottom:18px"><h1>Căn nhà</h1><p>Đi xem nhà, ghi ngay tại chỗ.</p></div>';
  o += '<button id="ghican" class="btn y" data-act="ghican">' + ic('plus', 20) + 'Ghi căn khi đi xem</button>';
  o +=
    '<div class="seg" role="group" aria-label="Căn của ai"><button data-call="0" class="' +
    (S.canAll ? '' : 'on') +
    '">Tôi phụ trách</button><button data-call="1" class="' +
    (S.canAll ? 'on' : '') +
    '">Cả công ty</button></div>';
  o +=
    '<div class="pills truot" role="group" aria-label="Lọc theo mảng"><button data-mg2="" class="' +
    (mg ? '' : 'on') +
    '">Cả 3 mảng</button>' +
    C.DA.map(function (m) {
      return '<button data-mg2="' + m.id + '" class="' + (mg === m.id ? 'on' : '') + '">' + m.ten + '</button>';
    }).join('') +
    '</div>';
  o +=
    '<div>' +
    boCan(ds, function (id) {
      return 'data-can="' + id + '"';
    }) +
    '</div>';
  return o;
}

function vCanD() {
  var x = C.canNha(S.can),
    ks = C.khCan(x.id);
  var o =
    '<div class="row"><button data-act="canback" aria-label="Quay lại" style="width:48px;height:48px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center">' +
    ic('back') +
    '</button><span class="sub" style="flex:1">' +
    x.id +
    '</span>' +
    cchip(x) +
    '</div>';
  o +=
    '<div class="card" style="padding:16px;display:flex;flex-direction:column;gap:8px"><h1 class="h1">' +
    esc(x.ten) +
    '</h1><div class="sub">' +
    C.duan(x.da).ten +
    ' · ' +
    C.giaNha(x) +
    ' · ' +
    esc(x.phu) +
    ' phụ trách</div>' +
    C.boAnh(x) +
    '<div style="display:flex;gap:4px">' +
    C.CST.map(function (t, i) {
      return (
        '<span style="flex:1;height:7px;border-radius:4px;background:' +
        (i < x.st ? '#0f766e' : i === x.st ? '#C9A54A' : '#DDE1E7') +
        '"></span>'
      );
    }).join('') +
    '</div><div class="sub" style="font-size:13px">' +
    C.CST.map(function (t0, i) {
      var t = C.tenCST(x, i);
      return i === x.st ? '<b style="color:#1B2A4E">' + t + '</b>' : t;
    }).join(' › ') +
    '</div></div>';
  if (x.st < 4 && !C.tcOk(x))
    o +=
      '<div style="background:#FDECEA;color:#7A1F1F;border:2px solid #B42318;border-radius:14px;padding:12px 14px;font-size:15px;line-height:1.45"><b>' +
      (x.theChap === 'Đang thế chấp' ? 'Căn đang thế chấp ngân hàng' : 'Chưa rõ căn có thế chấp không') +
      '</b><br>Dừng lại: chưa chào khách, không nhận cọc.</div>';
  if (x.da === 'HS' && x.st >= 4)
    o +=
      '<div style="background:#FCE9C4;color:#774400;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.45"><b>Cần hỏi chủ công ty</b><br>' +
      C.HOI_HS +
      '</div>';
  if (x.st === 0 && x.phu === ME) o += '<button class="btn y" data-act="guikiem">Gửi chủ công ty kiểm giấy tờ</button>';
  if (x.st === 1)
    o +=
      '<div class="dan"><span class="t">Đang chờ kiểm giấy tờ</span><span class="m">Chủ công ty xem sổ hồng bản gốc xong thì ' +
      (x.da === 'HS' ? 'công ty mới nhận quản lý.' : 'căn mới được chào khách.') +
      '</span></div>';
  C.oCan(x).forEach(function (g, i) {
    o +=
      '<div class="td"><b>' +
      g[0] +
      '</b>' +
      (i ? '' : '<span class="sub"> · thiếu là không lưu được</span>') +
      g[1]
        .map(function (r) {
          var v = r[1] === '' || r[1] == null;
          return (
            '<div class="tdr"><div>' +
            r[0] +
            '</div><div class="v">' +
            (v ? '<span class="sub">Chưa ghi</span>' : '<b>' + esc(r[1]) + '</b>') +
            '</div></div>'
          );
        })
        .join('') +
      '</div>';
  });
  o +=
    '<div class="card" style="padding:14px 16px"><b>' +
    (x.da === 'HS' ? 'Chủ nhà' : 'Khách đã xem căn') +
    ' · ' +
    ks.length +
    '</b>' +
    (ks
      .map(function (c) {
        if (c.carer !== ME)
          return (
            '<div style="display:flex;justify-content:space-between;padding:12px 0;border-top:1px solid var(--line)"><span class="sub">Khách của ' +
            esc(c.carer) +
            '</span><span class="sub">' +
            C.tenB(c, stageOf(c)) +
            '</span></div>'
          );
        return (
          '<button data-open="' +
          c.id +
          '" style="display:flex;justify-content:space-between;width:100%;padding:10px 0;min-height:48px;text-align:left;border-top:1px solid var(--line)"><span>' +
          esc(c.name) +
          '</span><span class="sub">' +
          C.tenB(c, stageOf(c)) +
          '</span></button>'
        );
      })
      .join('') ||
      '<div class="sub" style="padding-top:6px">' + (x.da === 'HS' ? 'Chưa ghi chủ nhà.' : 'Chưa có khách xem căn này.') + '</div>') +
    '</div>';
  o +=
    '<div class="card" style="padding:14px 16px"><b>Lịch sử căn</b>' +
    x.ls
      .slice()
      .reverse()
      .map(function (h) {
        return (
          '<div style="padding:6px 0;font-size:14px"><span class="sub">' +
          fmt(h.d) +
          ' · ' +
          esc(h.who) +
          '</span><br>' +
          esc(h.t) +
          '</div>'
        );
      })
      .join('') +
    '</div>';
  return o;
}
export { cchip, vCan, vCanD };
