import { bar, esc, faceSvg, fmt, ic, kIc, spark } from '../format.js';
import { cchip } from './homes.js';
import { C, KH, ME, PCOL, PHASE, S, SIG_STAGE, TODAY, VCOL, has, heat, next, prio, stageOf, vuong } from '../state.js';
import { KHO } from '../../../shared/frame.js';
import { nha } from '../../../shared/widgets/house.js';
import { CHUA, TICH } from '../../../shared/widgets/potential.js';

/* ======= Màn: Danh sách khách ======= */
function vList() {
  var list = KH.slice().sort(function (a, b) {
    return prio(a) - prio(b);
  });
  var ban = list.filter(function (c) {
      return c.carer === ME && stageOf(c) < 5;
    }),
    dn = list.filter(function (c) {
      return c.carer !== ME && stageOf(c) < 5;
    }),
    mua = list.filter(function (c) {
      return c.carer === ME && stageOf(c) >= 5;
    });
  var show = S.filter === 'ban' ? ban : S.filter === 'dn' ? dn : mua;
  var urgent = ban
    .filter(function (c) {
      return next(c).urgent || heat(c)[1] === 'hot';
    })
    .slice(0, 3);
  var logs = 0,
    today = 0;
  KH.forEach(function (c) {
    c.hist.forEach(function (h) {
      if (h.who === ME && h.k !== 'Tự động') {
        logs++;
        if (h.d === TODAY) today++;
      }
    });
  });
  var den = Math.min(today, 6);
  var o =
    '<div class="hero"><div class="hl"><span class="who">Sale · Minh (ví dụ)</span><span class="row" style="gap:8px"><button aria-label="Sổ này hoạt động thế nào" data-act="help" class="hbtn" style="padding:0">' +
    ic('help') +
    '</button><button data-act="logout" class="hbtn">Đổi vai</button></span></div>' +
    '<div class="hb"><div><h1>' +
    (today >= 6
      ? 'Cả tòa nhà sáng đèn rồi!'
      : today
        ? 'Đã chăm ' + today + ' lần hôm nay'
        : 'Hôm nay mình gọi ' + urgent.length + ' khách nhé') +
    '</h1><p>' +
    (today ? 'Mỗi lần chăm, thêm một ô cửa sáng.' : 'Chăm một khách, sáng một ô cửa.') +
    '<br>' +
    logs +
    ' lần chăm đã ghi tên bạn.</p></div>' +
    nha(den, 6, 2, den + ' trên 6 ô cửa đã sáng') +
    '</div></div>';
  o += '<button class="btn y" data-act="add" style="margin-top:2px">' + ic('plus', 20) + 'Thêm khách tôi tự kiếm</button>';
  var tin = KHO.sale.filter(function (x) {
      return x.to === ME;
    }),
    moi = tin.filter(function (x) {
      return !x.seen;
    }),
    cu = tin.filter(function (x) {
      return x.seen && x.kind === 'dan';
    });
  if (moi.length)
    o +=
      '<div id="dan" class="dan"><span class="t">Chủ công ty ' +
      (moi.some(function (x) {
        return x.kind === 'dan';
      })
        ? 'dặn bạn'
        : 'nhắn bạn') +
      '</span>' +
      moi
        .map(function (x) {
          return '<span class="m">' + esc(x.t) + '</span>';
        })
        .join('') +
      '<button class="btn y" data-act="seen">Tôi đã đọc</button></div>';
  else if (cu.length)
    o +=
      '<div id="dan" class="dan" style="gap:2px"><span class="t">Điều cần nhớ tuần này</span><span class="m" style="font-size:15px">' +
      esc(cu[0].t) +
      '</span></div>';
  if (urgent.length) {
    o += '<div id="today" class="card" style="padding:14px 16px 6px"><b style="font-size:18px">Làm trước hôm nay</b>';
    urgent.forEach(function (c, i) {
      var n = next(c);
      o +=
        '<button data-open="' +
        c.id +
        '" style="width:100%;text-align:left;display:flex;align-items:center;gap:12px;padding:12px 0;min-height:60px;' +
        (i ? 'border-top:1px solid var(--line)' : '') +
        '"><span style="flex:0 0 34px;height:34px;border-radius:50%;background:#C9A54A;display:flex;align-items:center;justify-content:center;font-weight:800">' +
        (i + 1) +
        '</span><span style="flex:1 1 auto;min-width:0"><b style="font-size:16px">' +
        esc(c.name) +
        '</b><span class="sub" style="display:block">' +
        esc(n.t) +
        '</span></span>' +
        ic('arrow', 20) +
        '</button>';
    });
    o += '</div>';
  }

  o +=
    '<div class="seg" role="group" aria-label="Lọc khách"><button data-filter="ban" class="' +
    (S.filter === 'ban' ? 'on' : '') +
    '">Của tôi · ' +
    ban.length +
    '</button><button data-filter="dn" class="' +
    (S.filter === 'dn' ? 'on' : '') +
    '">Bạn khác · ' +
    dn.length +
    '</button><button data-filter="mua" class="' +
    (S.filter === 'mua' ? 'on' : '') +
    '">Đã ký · ' +
    mua.length +
    '</button></div>';
  if (S.filter === 'dn') {
    var dm = {};
    dn.forEach(function (c) {
      dm[c.carer] = (dm[c.carer] || 0) + 1;
    });
    o +=
      '<div class="card" style="padding:14px 16px"><b style="font-size:16px">' +
      ic('lock', 18) +
      ' Khách của bạn khác được giữ kín</b><div class="sub" style="margin-top:4px">Bạn chỉ xem được khách của mình.</div>' +
      Object.keys(dm)
        .slice(0, 8)
        .map(function (n) {
          return (
            '<div class="row" style="justify-content:space-between;padding:8px 0;border-top:1px solid var(--line);margin-top:8px"><span>' +
            esc(n) +
            '</span><b>' +
            dm[n] +
            ' khách</b></div>'
          );
        })
        .join('') +
      '</div>';
    return o;
  }
  if (!show.length) o += '<div class="sub" style="text-align:center;padding:12px">Chưa có khách nào ở đây.</div>';
  var du = show.length - 8;
  show.slice(0, 8).forEach(function (c) {
    var h = heat(c);
    o +=
      '<button data-open="' +
      c.id +
      '" class="card" style="text-align:left;padding:14px;display:flex;flex-direction:column;gap:9px;width:100%">' +
      '<span class="row"><span style="flex:1 1 auto;min-width:0"><span style="display:block;font-weight:800;font-size:16px">' +
      esc(c.name) +
      '</span><span class="sub">' +
      (c.carer === ME ? 'Bạn' : esc(c.carer)) +
      ' đang chăm</span></span><span class="chip ' +
      h[1] +
      '">' +
      esc(h[0]) +
      '</span></span>' +
      bar(stageOf(c), false, c) +
      '<span class="row" style="gap:8px">' +
      (vuong(c) && vuong(c).k !== 'nhac'
        ? '<span class="chip" style="background:' + VCOL[vuong(c).k][0] + ';color:' + VCOL[vuong(c).k][1] + '">' + vuong(c).t + '</span>'
        : '') +
      '<span style="font-size:14px;color:#2C3A5E">' +
      esc(next(c).t) +
      '</span></span></button>';
  });
  if (du > 0) o += '<div class="sub" style="text-align:center;padding:6px">Và ' + du + ' khách nữa. </div>';
  o += '<button class="btn w" data-tab="all">' + ic('chart', 20) + 'Xem cả sổ</button>';
  return o;
}

/* ======= Màn: Hành trình của một khách ======= */
function vCust() {
  var c = KH.filter(function (x) {
      return x.id === S.cur;
    })[0],
    st = stageOf(c),
    h = heat(c),
    n = next(c);
  var o =
    '<div class="row"><button data-act="back" aria-label="Quay lại" style="width:44px;height:44px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center">' +
    ic('back') +
    '</button><span class="sub" style="flex:1">' +
    c.id +
    '</span><span class="chip" style="background:#1B2A4E;color:#fff">Của công ty</span></div>';
  o +=
    '<div class="card" style="padding:16px;display:flex;flex-direction:column;gap:10px"><div class="row"><h1 class="h1" style="flex:1">' +
    esc(c.name) +
    '</h1><span class="chip ' +
    h[1] +
    '">' +
    esc(h[0]) +
    '</span></div>' +
    '<div style="font-size:14px;line-height:1.5;color:#2C3A5E">' +
    esc(c.story) +
    '</div>' +
    bar(st, true, c) +
    (c.da === 'HS' && st >= 5
      ? '<div style="background:#FCE9C4;color:#774400;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.45"><b>Cần hỏi chủ công ty</b><br>' +
        C.HOI_HS +
        '</div>'
      : '') +
    '<div class="sub">' +
    esc(c.carer) +
    ' đang chăm · ' +
    C.duan(c.da).ten +
    (c.can ? ' · căn ' + c.can : '') +
    (c.gia ? ' · ' + C.giaCan(c) : '') +
    ' · khách đến từ ' +
    esc(c.from) +
    '</div><div class="sub">' +
    ic('lock', 14) +
    ' Số khách: <b>' +
    (S.so === c.id ? esc(c.sdt) : C.soChe(c.sdt)) +
    '</b></div>' +
    (function () {
      var f = null;
      for (var i = 0; i < c.hist.length; i++) {
        if (c.hist[i].who && c.hist[i].who !== 'Hệ thống') {
          f = c.hist[i];
          break;
        }
      }
      if (!f) return '';
      var d = f.d;
      return (
        '<div style="background:#E6F0FA;color:#12406B;border-radius:10px;padding:8px 10px;font-size:13px;line-height:1.4"><b>Người ghi đầu tiên: ' +
        esc(f.who) +
        ' · ' +
        d.getDate() +
        '/' +
        (d.getMonth() + 1) +
        '</b><br>Ghi trước = giữ công khi tính hoa hồng.</div>'
      );
    })() +
    '</div>';
  if (c.can) {
    var kc = C.canNha(c.can);
    o +=
      '<button data-can="' +
      kc.id +
      '" class="card" style="text-align:left;padding:12px 16px;display:flex;align-items:center;gap:10px;width:100%;min-height:56px">' +
      ic('home', 20) +
      '<span style="flex:1"><span class="sub" style="display:block">' +
      (c.da === 'HS' ? 'Nhà của khách' : 'Căn khách xem') +
      '</span><b>' +
      esc(kc.ten) +
      '</b></span>' +
      cchip(kc) +
      '</button>';
  }
  o +=
    '<div id="nextc" class="card" style="padding:14px 16px;display:flex;flex-direction:column;gap:10px;' +
    (n.urgent ? 'border:2px solid #C9A54A' : '') +
    '"><div class="lbl">Việc tiếp theo</div><div style="font-size:17px;font-weight:800">' +
    esc(n.t) +
    '</div><div class="sub">' +
    esc(n.w) +
    '</div>' +
    (c.carer !== ME
      ? '<div style="font-size:14px;line-height:1.5">' +
        esc(c.carer) +
        ' đang giữ khách này nên bạn không gọi trực tiếp, để hai người không gọi trùng.</div>' +
        (c.xin ? '<div class="xong">Đã báo chủ công ty</div>' : '<button class="btn y" data-act="xin">Xin nhận khách này</button>') +
        '</div>'
      : '<div class="row"><button class="btn y" data-act="call">' +
        ic('phone', 18) +
        'Gọi</button><button class="btn w" data-act="log">' +
        ic('plus', 18) +
        'Ghi lại</button></div><button class="btn w" data-act="chat"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>Nhắn khách</button></div>');
  var vv = vuong(c);
  if (vv)
    o +=
      '<div class="card" style="padding:12px 16px;display:flex;gap:12px;align-items:flex-start"><span class="chip" style="background:' +
      VCOL[vv.k][0] +
      ';color:' +
      VCOL[vv.k][1] +
      ';margin-top:2px">' +
      vv.t +
      '</span><div style="font-size:13px;line-height:1.5;color:#2C3A5E">' +
      {
        nhac: 'Khách không chê, chỉ là chưa ai hỏi lại. Hỏi thăm hôm nay là vừa.',
        muon: 'Khách chưa vội. Ép là mất. Gửi thông tin nhẹ, hẹn hỏi lại.',
        lam: 'Khách muốn nhưng đang kẹt một chỗ. Gỡ đúng chỗ đó.',
      }[vv.k] +
      '</div></div>';
  var DH =
      c.da === 'HS'
        ? [
            ['Biết khi nào giao nhà', c.when || ''],
            ['Biết giá đêm chủ muốn', c.loan || ''],
            ['Đã khảo sát nhà', has(c, 'xem') ? 'Rồi' : ''],
            ['Đã đồng ý điều kiện', has(c, 'coc') ? 'Rồi' : ''],
          ]
        : [
            ['Biết khi nào cần nhà', c.when || ''],
            [c.da === 'MB' ? 'Biết có cần vay không' : 'Biết ngân sách', c.da === 'MB' ? c.loan || '' : c.loan ? 'Rồi' : ''],
            ['Đã đi xem nhà', has(c, 'xem') ? 'Rồi' : ''],
            ['Đã đặt cọc', has(c, 'coc') ? 'Rồi' : ''],
          ],
    nd = DH.filter(function (x) {
      return x[1];
    }).length;
  if (st < 5)
    o +=
      '<div id="dauhieu" class="td"><b>Dấu hiệu sắp chốt: ' +
      nd +
      '/4</b>' +
      DH.map(function (x) {
        return (
          '<div class="tdr">' +
          (x[1] ? TICH : CHUA) +
          '<div>' +
          x[0] +
          '</div><div class="v"><b>' +
          (x[1] ? esc(x[1]) : 'Chưa') +
          '</b></div></div>'
        );
      }).join('') +
      '</div>';
  var ch = C.chia(c),
    cn = Object.keys(ch);
  if (c.gia)
    o +=
      '<div class="td"><b>Hoa hồng căn này' +
      (st < 5 ? ' nếu khách ký' : '') +
      '</b>' +
      cn
        .map(function (n) {
          return (
            '<div class="tdr"><div>' +
            (n === ME ? 'Bạn' : esc(n)) +
            ' · ' +
            Math.round(ch[n] * 100) +
            '%</div><div class="v"><b>' +
            C.tien(C.hhCan(c, n)) +
            '</b></div></div>'
          );
        })
        .join('') +
      (cn.length > 1 ? '<p>Khách đã chuyển người nên chia đôi.</p>' : '') +
      '</div>';
  /* hành trình riêng */
  var moods = c.hist.filter(function (x) {
    return x.mood;
  });
  o +=
    '<div id="journey" class="card" style="padding:14px 16px"><div class="row" style="justify-content:space-between"><b style="font-size:16px">Hành trình của ' +
    esc(c.name.split(' ').slice(-1)[0]) +
    '</b>' +
    (moods.length > 1 ? spark(moods) : '') +
    '</div><div class="tl">';
  var curSt = -1;
  c.hist.slice().forEach(function (e, i) {
    var es = 0;
    for (var j = 0; j <= i; j++) {
      var hh = c.hist[j];
      if (hh.k !== 'Tự động' && hh.k !== 'Bàn giao') es = Math.max(es, 1);
      hh.sig.forEach(function (s) {
        if (SIG_STAGE[s] != null) es = Math.max(es, SIG_STAGE[s]);
      });
    }
    if (PHASE(es) !== curSt) {
      curSt = PHASE(es);
      o += '<div class="stg" style="color:' + PCOL[curSt] + '">' + C.tenGD(c, curSt) + '</div>';
    }
    var col = e.mood === 3 ? '#0f766e' : e.mood === 1 ? '#B42318' : e.mood === 2 ? '#C9A54A' : '#C3C8D0';
    o +=
      '<div class="ev"><span class="dot" style="background:' +
      col +
      '"></span><div class="row" style="gap:8px"><span class="sub" style="min-width:40px">' +
      fmt(e.d) +
      '</span><span class="chip" style="background:#F2F3F5">' +
      C.tenB(c, es) +
      '</span><b style="font-size:13px">' +
      esc(e.who) +
      '</b><span class="sub" style="display:inline-flex;align-items:center;gap:4px">' +
      kIc(e.k, 16) +
      esc(e.k) +
      '</span>' +
      (e.mood ? '<span style="margin-left:auto">' + faceSvg(e.mood, 20) + '</span>' : '') +
      '</div>' +
      (e.guess ? '<div class="sub" style="margin-top:3px">Đoán trước: ' + esc(e.guess) + '</div>' : '') +
      (e.said ? '<div style="font-size:14px;line-height:1.45;margin-top:3px">“' + esc(e.said) + '”</div>' : '') +
      (e.ces ? '<div class="sub">Khách thấy đi xem dễ: ' + e.ces + '/5</div>' : '') +
      (e.note ? '<div class="sub" style="margin-top:3px">' + esc(e.note) + '</div>' : '') +
      (e.sig.length
        ? '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px">' +
          e.sig
            .map(function (s) {
              return '<span class="chip done">' + C.tenSig(c, s) + '</span>';
            })
            .join('') +
          '</div>'
        : '') +
      '</div>';
  });
  o += '</div></div>';
  if (c.carer === ME) o += '<button class="btn w" data-act="handover">' + ic('swap', 18) + 'Xin chuyển khách cho bạn khác</button>';
  return o;
}

function stageAt(c, i) {
  var es = 0;
  for (var j = 0; j <= i; j++) {
    var hh = c.hist[j];
    if (hh.k !== 'Tự động' && hh.k !== 'Bàn giao') es = Math.max(es, 1);
    hh.sig.forEach(function (s) {
      if (SIG_STAGE[s] != null) es = Math.max(es, SIG_STAGE[s]);
    });
  }
  return es;
}

function box(n, t, bg, fg) {
  return (
    '<div style="flex:1 1 0;background:' +
    bg +
    ';color:' +
    fg +
    ';border-radius:16px;padding:12px"><div style="font-size:26px;font-weight:800;line-height:1">' +
    n +
    '</div><div style="font-size:12px;font-weight:600;margin-top:4px">' +
    t +
    '</div></div>'
  );
}
export { box, stageAt, vCust, vList };
