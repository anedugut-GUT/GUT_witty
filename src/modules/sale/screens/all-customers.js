import { escapeHtml, moodFace, formatDay } from '../format.js';
import { infoBox, stageAtEntry } from './customers.js';
import {
  book,
  CUSTOMERS,
  CURRENT_AGENT,
  STAGES,
  TODAY,
  BLOCKER_COLORS,
  daysBetween,
  hasSignal,
  lastContact,
  stageOf,
  blockerOf,
} from '../state.js';

/* Overview of all customers */
function overviewScreen() {
  var n = CUSTOMERS.length,
    c1 = CUSTOMERS.filter(function (c) {
      return stageOf(c) >= 1;
    }).length,
    appointments = CUSTOMERS.filter(function (c) {
      return stageOf(c) >= 2;
    }).length,
    viewings = CUSTOMERS.filter(function (c) {
      return stageOf(c) >= 3;
    }).length,
    customer = CUSTOMERS.filter(function (c) {
      return stageOf(c) >= 4;
    }).length,
    signed = CUSTOMERS.filter(function (c) {
      return stageOf(c) >= 5;
    }).length;
  var form = [
    ['Khách mới', n],
    ['Đã liên hệ', c1],
    ['Hẹn xem', appointments],
    ['Đã xem nhà', viewings],
    ['Đã cọc', customer],
    ['Đã ký', signed],
  ];
  var drop = 0,
    dropIndex = 1;
  for (var i = 1; i < form.length; i++) {
    var d = form[i - 1][1] - form[i][1];
    if (d > drop) {
      drop = d;
      dropIndex = i;
    }
  }
  var o =
    '<div class="hero" style="padding-bottom:18px"><h1>' +
    (book.scope.isOwnOnly ? 'Khách của tôi' : 'Cả sổ') +
    '</h1><p>' +
    n +
    (book.scope.isOwnOnly ? ' khách bạn đang chăm · tới ' : ' khách · dữ liệu mẫu giả định · tới ') +
    formatDay(TODAY) +
    '</p></div>';
  o +=
    '<div id="funnel" class="card" style="padding:14px 16px;display:flex;flex-direction:column;gap:9px"><b style="font-size:16px">Khách rơi ở đâu</b>';
  form.forEach(function (f, i) {
    var w = Math.max(4, Math.round((100 * f[1]) / (n || 1)));
    var bad = i === dropIndex;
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
    form[dropIndex][0] +
    '</b>. Sổ đếm từ chính lịch sử chăm khách.</div></div>';
  var byBlocker = { forgotten: [], notReady: [], stuck: [] };
  CUSTOMERS.forEach(function (c) {
    var v = blockerOf(c);
    if (v) byBlocker[v.kind].push(c.carer === CURRENT_AGENT ? c.name : '');
  });
  o +=
    '<div id="blockers" class="card" style="padding:14px 16px;display:flex;flex-direction:column;gap:10px"><b style="font-size:16px">Khách đang vướng gì</b>';
  [
    ['forgotten', 'Chưa ai gọi lại', 'Nhắc sale'],
    ['stuck', 'Đang kẹt', 'Gỡ chỗ khó'],
    ['notReady', 'Chưa muốn', 'Chăm nhẹ'],
  ].forEach(function (x) {
    o +=
      '<div class="row"><span class="chip" style="background:' +
      BLOCKER_COLORS[x[0]][0] +
      ';color:' +
      BLOCKER_COLORS[x[0]][1] +
      ';min-width:108px;justify-content:center">' +
      x[1] +
      '</span><b style="font-size:20px;min-width:22px">' +
      byBlocker[x[0]].length +
      '</b><span class="sub" style="flex:1">' +
      (function (a) {
        var m = a.filter(Boolean);
        return m.length ? 'Của bạn: ' + escapeHtml(m.join(', ')) : a.length ? 'Không có khách của bạn' : 'Không ai';
      })(byBlocker[x[0]]) +
      '</span></div>';
  });
  o += '<div class="sub">Ba loại cần ba cách chăm khác nhau. </div></div>';
  var guessCount = 0,
    easeScores = [];
  CUSTOMERS.forEach(function (c) {
    c.hist.forEach(function (e) {
      if (e.guess) {
        guessCount++;
      }
      if (e.ces) easeScores.push(e.ces);
    });
  });
  if (guessCount || easeScores.length)
    o +=
      '<div class="card" style="padding:14px 16px;display:flex;gap:10px">' +
      (guessCount ? infoBox(guessCount, 'lần sale đoán trước khách sẽ nói gì', '#F7F1E1', '#5c4300') : '') +
      (easeScores.length
        ? infoBox(
            (
              easeScores.reduce(function (a, b) {
                return a + b;
              }, 0) / easeScores.length
            )
              .toFixed(1)
              .replace('.', ',') + '/5',
            'khách thấy đi xem dễ',
            '#e6f4f1',
            '#0f5f58',
          )
        : '') +
      '</div>';
  /* the stages where customers worry */
  var worry = {};
  CUSTOMERS.forEach(function (c) {
    if (c.carer !== CURRENT_AGENT) return;
    c.hist.forEach(function (e, i) {
      if (e.mood === 1) {
        var es = stageAtEntry(c, i);
        worry[es] = (worry[es] || []).concat([e.said]);
      }
    });
  });
  o +=
    '<div class="card" style="padding:14px 16px;display:flex;flex-direction:column;gap:8px"><b style="font-size:16px">Khách của bạn lo ở chặng nào</b>';
  var customers = Object.keys(worry);
  if (!customers.length) o += '<div class="sub">Chưa có lời khách nào chấm "Lo".</div>';
  customers.forEach(function (k) {
    worry[k].slice(0, 1).forEach(function (s) {
      o +=
        '<div class="row" style="align-items:flex-start">' +
        moodFace(1, 20) +
        '<div><b style="font-size:13px">' +
        STAGES[k] +
        '</b><div style="font-size:14px">“' +
        escapeHtml(s) +
        '”</div></div></div>';
    });
  });
  o += '</div>';
  var bought = CUSTOMERS.filter(function (c) {
    return stageOf(c) >= 5;
  });
  var ok = bought.filter(function (c) {
    var l = lastContact(c);
    return l && daysBetween(l, TODAY) <= 90;
  }).length;
  o +=
    '<div class="card" style="padding:14px 16px;display:flex;flex-direction:column;gap:8px"><b style="font-size:16px">Khách đã ký còn gắn bó?</b><div class="row" style="gap:8px">' +
    infoBox(ok, 'Hỏi thăm trong 90 ngày', '#e6f4f1', '#0f5f58') +
    infoBox(bought.length - ok, 'Lâu chưa hỏi thăm', '#F5ECD3', '#5c4300') +
    infoBox(
      CUSTOMERS.filter(function (c) {
        return hasSignal(c, 'referral');
      }).length,
      'Đã giới thiệu',
      '#e8eefc',
      '#1d3f8f',
    ) +
    '</div></div>';
  return o;
}
export { overviewScreen };
