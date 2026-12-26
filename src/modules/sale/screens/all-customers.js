import { esc, faceSvg, fmt } from '../format.js';
import { box, stageAt } from './customers.js';
import { KH, ME, STAGES, TODAY, VCOL, days, has, lastTouch, stageOf, vuong } from '../state.js';

/* ======= Màn: Tổng quan ======= */
function vAll() {
  var n = KH.length,
    c1 = KH.filter(function (c) {
      return stageOf(c) >= 1;
    }).length,
    cv = KH.filter(function (c) {
      return stageOf(c) >= 2;
    }).length,
    cx = KH.filter(function (c) {
      return stageOf(c) >= 3;
    }).length,
    cc = KH.filter(function (c) {
      return stageOf(c) >= 4;
    }).length,
    ck = KH.filter(function (c) {
      return stageOf(c) >= 5;
    }).length;
  var F = [
    ['Khách mới', n],
    ['Đã liên hệ', c1],
    ['Hẹn xem', cv],
    ['Đã xem nhà', cx],
    ['Đã cọc', cc],
    ['Đã ký', ck],
  ];
  var drop = 0,
    dropI = 1;
  for (var i = 1; i < F.length; i++) {
    var d = F[i - 1][1] - F[i][1];
    if (d > drop) {
      drop = d;
      dropI = i;
    }
  }
  var o =
    '<div class="hero" style="padding-bottom:18px"><h1>Cả sổ</h1><p>' +
    n +
    ' khách · dữ liệu mẫu giả định · tới ' +
    fmt(TODAY) +
    '</p></div>';
  o +=
    '<div id="funnel" class="card" style="padding:14px 16px;display:flex;flex-direction:column;gap:9px"><b style="font-size:16px">Khách rơi ở đâu</b>';
  F.forEach(function (f, i) {
    var w = Math.max(4, Math.round((100 * f[1]) / n));
    var bad = i === dropI;
    o +=
      '<div><div class="row" style="justify-content:space-between;font-size:14px"><span style="font-weight:' +
      (bad ? 800 : 500) +
      ';color:' +
      (bad ? '#B42318' : 'inherit') +
      '">' +
      f[0] +
      '</span><b>' +
      f[1] +
      '</b></div><div style="height:10px;border-radius:5px;background:#ECEEF2;margin-top:4px"><div style="width:' +
      w +
      '%;height:10px;border-radius:5px;background:' +
      (bad ? '#B42318' : '#C9A54A') +
      '"></div></div></div>';
  });
  o +=
    '<div class="sub">Rơi nhiều nhất ở bước <b style="color:#B42318">' +
    F[dropI][0] +
    '</b>. Sổ đếm từ chính lịch sử chăm khách.</div></div>';
  var VB = { nhac: [], muon: [], lam: [] };
  KH.forEach(function (c) {
    var v = vuong(c);
    if (v) VB[v.k].push(c.carer === ME ? c.name : '');
  });
  o +=
    '<div id="vuongc" class="card" style="padding:14px 16px;display:flex;flex-direction:column;gap:10px"><b style="font-size:16px">Khách đang vướng gì</b>';
  [
    ['nhac', 'Chưa ai gọi lại', 'Nhắc sale'],
    ['lam', 'Đang kẹt', 'Gỡ chỗ khó'],
    ['muon', 'Chưa muốn', 'Chăm nhẹ'],
  ].forEach(function (x) {
    o +=
      '<div class="row"><span class="chip" style="background:' +
      VCOL[x[0]][0] +
      ';color:' +
      VCOL[x[0]][1] +
      ';min-width:108px;justify-content:center">' +
      x[1] +
      '</span><b style="font-size:20px;min-width:22px">' +
      VB[x[0]].length +
      '</b><span class="sub" style="flex:1">' +
      (function (a) {
        var m = a.filter(Boolean);
        return m.length ? 'Của bạn: ' + esc(m.join(', ')) : a.length ? 'Không có khách của bạn' : 'Không ai';
      })(VB[x[0]]) +
      '</span></div>';
  });
  o += '<div class="sub">Ba loại cần ba cách chăm khác nhau. </div></div>';
  var gn = 0,
    cs = [];
  KH.forEach(function (c) {
    c.hist.forEach(function (e) {
      if (e.guess) {
        gn++;
      }
      if (e.ces) cs.push(e.ces);
    });
  });
  if (gn || cs.length)
    o +=
      '<div class="card" style="padding:14px 16px;display:flex;gap:10px">' +
      (gn ? box(gn, 'lần sale đoán trước khách sẽ nói gì', '#F7F1E1', '#5c4300') : '') +
      (cs.length
        ? box(
            (
              cs.reduce(function (a, b) {
                return a + b;
              }, 0) / cs.length
            )
              .toFixed(1)
              .replace('.', ',') + '/5',
            'khách thấy đi xem dễ',
            '#e6f4f1',
            '#0f5f58',
          )
        : '') +
      '</div>';
  /* chặng khách lo */
  var worry = {};
  KH.forEach(function (c) {
    if (c.carer !== ME) return;
    c.hist.forEach(function (e, i) {
      if (e.mood === 1) {
        var es = stageAt(c, i);
        worry[es] = (worry[es] || []).concat([e.said]);
      }
    });
  });
  o +=
    '<div class="card" style="padding:14px 16px;display:flex;flex-direction:column;gap:8px"><b style="font-size:16px">Khách của bạn lo ở chặng nào</b>';
  var ks = Object.keys(worry);
  if (!ks.length) o += '<div class="sub">Chưa có lời khách nào chấm "Lo".</div>';
  ks.forEach(function (k) {
    worry[k].slice(0, 1).forEach(function (s) {
      o +=
        '<div class="row" style="align-items:flex-start">' +
        faceSvg(1, 20) +
        '<div><b style="font-size:13px">' +
        STAGES[k] +
        '</b><div style="font-size:14px">“' +
        esc(s) +
        '”</div></div></div>';
    });
  });
  o += '</div>';
  var mua = KH.filter(function (c) {
    return stageOf(c) >= 5;
  });
  var ok = mua.filter(function (c) {
    var l = lastTouch(c);
    return l && days(l, TODAY) <= 90;
  }).length;
  o +=
    '<div class="card" style="padding:14px 16px;display:flex;flex-direction:column;gap:8px"><b style="font-size:16px">Khách đã ký còn gắn bó?</b><div class="row" style="gap:8px">' +
    box(ok, 'Hỏi thăm trong 90 ngày', '#e6f4f1', '#0f5f58') +
    box(mua.length - ok, 'Lâu chưa hỏi thăm', '#F5ECD3', '#5c4300') +
    box(
      KH.filter(function (c) {
        return has(c, 'gt');
      }).length,
      'Đã giới thiệu',
      '#e8eefc',
      '#1d3f8f',
    ) +
    '</div></div>';
  return o;
}
export { vAll };
