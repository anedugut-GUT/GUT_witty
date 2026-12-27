import { stageBar, escapeHtml, moodFace, formatDay, icon, channelIcon, moodChart } from '../format.js';
import { findCustomers } from '../find-customers.js';
import { customerDealCard, dealTasksCard } from '../after-deposit.js';
import { remindersCard } from '../reminders.js';
import { homeStepChip } from './homes.js';
import {
  book,
  CUSTOMERS,
  CURRENT_AGENT,
  PHASE_COLORS,
  phaseOf,
  state,
  SIGNAL_STAGE,
  TODAY,
  BLOCKER_COLORS,
  hasSignal,
  warmth,
  nextTask,
  priority,
  stageOf,
  blockerOf,
} from '../state.js';
import { ESTIMATE, moneySteps } from './commission.js';
import { customerVisitCard, ownPressesCard } from './visits.js';
import { inbox } from '../../../shared/frame.js';
import { houseDrawing } from '../../../shared/widgets/house.js';
import { FAIL_ICON, PASS_ICON } from '../../../shared/widgets/potential.js';

var SHOWN_AT_FIRST = 8;

/* Drawn on its own while someone types, so the search box keeps its place. */
function customerCards(list) {
  var found = findCustomers(list, state.query),
    o = '';
  if (!list.length) return '<div class="sub" style="text-align:center;padding:12px">Chưa có khách nào ở đây.</div>';
  if (!found.length)
    return '<div role="status" class="sub" style="text-align:center;padding:12px">Không có khách nào của bạn khớp. Thử gõ ít chữ hơn.</div>';
  if (state.query) o += '<div role="status" class="sub">Thấy ' + found.length + ' khách</div>';
  found.slice(0, state.showAll ? found.length : SHOWN_AT_FIRST).forEach(function (c) {
    var h = warmth(c);
    o +=
      '<button data-open="' +
      c.id +
      '" class="card" style="text-align:left;padding:14px;display:flex;flex-direction:column;gap:9px;width:100%">' +
      '<span class="row"><span style="flex:1 1 auto;min-width:0"><span style="display:block;font-weight:800;font-size:16px">' +
      escapeHtml(c.name) +
      '</span><span class="sub">' +
      (c.carer === CURRENT_AGENT ? 'Bạn' : escapeHtml(c.carer)) +
      ' đang chăm</span></span><span class="chip ' +
      h[1] +
      '">' +
      escapeHtml(h[0]) +
      '</span></span>' +
      stageBar(stageOf(c), false, c) +
      '<span class="row" style="gap:8px">' +
      (blockerOf(c) && blockerOf(c).kind !== 'forgotten'
        ? '<span class="chip" style="background:' +
          BLOCKER_COLORS[blockerOf(c).kind][0] +
          ';color:' +
          BLOCKER_COLORS[blockerOf(c).kind][1] +
          '">' +
          blockerOf(c).text +
          '</span>'
        : '') +
      '<span style="font-size:14px;color:#2C3A5E">' +
      escapeHtml(nextTask(c).text) +
      '</span></span></button>';
  });
  if (found.length > SHOWN_AT_FIRST)
    o +=
      '<button class="btn w" data-act="allCustomers">' +
      (state.showAll ? 'Thu gọn' : 'Xem thêm ' + (found.length - SHOWN_AT_FIRST) + ' khách') +
      '</button>';
  return o;
}

function redrawCustomerCards() {
  var box = document.getElementById('customer-list');
  if (box) box.innerHTML = customerCards(customersShown());
}

/* The customers behind the chosen tab: mine who are still looking, or mine who signed */
function customersShown() {
  return CUSTOMERS.filter(function (c) {
    return c.carer === CURRENT_AGENT && (state.filter === 'bought') === stageOf(c) >= 5;
  }).sort(function (a, b) {
    return priority(a) - priority(b);
  });
}

/* My customers */
function customerListScreen() {
  var list = CUSTOMERS.slice().sort(function (a, b) {
    return priority(a) - priority(b);
  });
  var mine = list.filter(function (c) {
      return c.carer === CURRENT_AGENT && stageOf(c) < 5;
    }),
    others = list.filter(function (c) {
      return c.carer !== CURRENT_AGENT && stageOf(c) < 5;
    }),
    bought = list.filter(function (c) {
      return c.carer === CURRENT_AGENT && stageOf(c) >= 5;
    });
  var show = customersShown();
  var urgent = mine
    .filter(function (c) {
      return nextTask(c).urgent || warmth(c)[1] === 'hot';
    })
    .slice(0, 3);
  var logs = 0,
    today = 0;
  CUSTOMERS.forEach(function (c) {
    c.hist.forEach(function (h) {
      if (h.who === CURRENT_AGENT && h.channel !== 'Tự động') {
        logs++;
        if (h.date === TODAY) today++;
      }
    });
  });
  var lights = Math.min(today, 6);
  var o =
    '<div class="hero"><div class="hl"><span class="who">Sale · ' +
    escapeHtml(CURRENT_AGENT) +
    (parent.person ? '' : ' (ví dụ)') +
    '</span><span class="row" style="gap:8px"><button aria-label="Sổ này hoạt động thế nào" data-act="help" class="hbtn" style="padding:0">' +
    icon('help') +
    '</button><button data-act="logout" class="hbtn">' +
    (parent.person ? 'Đăng xuất' : 'Đổi vai') +
    '</button></span></div>' +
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
    houseDrawing(lights, 6, 2, lights + ' trên 6 ô cửa đã sáng') +
    '</div></div>';
  o += '<button class="btn y" data-act="add" style="margin-top:2px">' + icon('plus', 20) + 'Thêm khách tôi tự kiếm</button>';
  var messages = inbox.sale.filter(function (x) {
      return x.to === CURRENT_AGENT;
    }),
    recent = messages.filter(function (x) {
      return !x.seen;
    }),
    oldAgent = messages.filter(function (x) {
      return x.seen && x.kind === 'note';
    });
  if (recent.length)
    o +=
      '<div id="note-input" class="advice"><span class="t">Chủ công ty ' +
      (recent.some(function (x) {
        return x.kind === 'note';
      })
        ? 'dặn bạn'
        : 'nhắn bạn') +
      '</span>' +
      recent
        .map(function (x) {
          return '<span class="m">' + escapeHtml(x.text) + '</span>';
        })
        .join('') +
      '<button class="btn y" data-act="seen">Tôi đã đọc</button></div>';
  else if (oldAgent.length)
    o +=
      '<div id="note-input" class="advice" style="gap:2px"><span class="t">Điều cần nhớ tuần này</span><span class="m" style="font-size:15px">' +
      escapeHtml(oldAgent[0].text) +
      '</span></div>';
  o += remindersCard(mine) + dealTasksCard() + ownPressesCard(CUSTOMERS.filter((c) => c.carer === CURRENT_AGENT));
  if (urgent.length) {
    o += '<div id="today" class="card" style="padding:14px 16px 6px"><b style="font-size:18px">Làm trước hôm nay</b>';
    urgent.forEach(function (c, i) {
      var n = nextTask(c);
      o +=
        '<button data-open="' +
        c.id +
        '" style="width:100%;text-align:left;display:flex;align-items:center;gap:12px;padding:12px 0;min-height:60px;' +
        (i ? 'border-top:1px solid var(--line)' : '') +
        '"><span style="flex:0 0 34px;height:34px;border-radius:50%;background:#C9A54A;display:flex;align-items:center;justify-content:center;font-weight:800">' +
        (i + 1) +
        '</span><span style="flex:1 1 auto;min-width:0"><b style="font-size:16px">' +
        escapeHtml(c.name) +
        '</b><span class="sub" style="display:block">' +
        escapeHtml(n.text) +
        '</span></span>' +
        icon('arrow', 20) +
        '</button>';
    });
    o += '</div>';
  }

  o +=
    '<div class="seg" role="group" aria-label="Lọc khách"><button data-filter="mine" class="' +
    (state.filter === 'mine' ? 'on' : '') +
    '">Của tôi · ' +
    mine.length +
    '</button><button data-filter="others" class="' +
    (state.filter === 'others' ? 'on' : '') +
    '">Bạn khác · ' +
    others.length +
    '</button><button data-filter="bought" class="' +
    (state.filter === 'bought' ? 'on' : '') +
    '">Đã ký · ' +
    bought.length +
    '</button></div>';
  if (state.filter === 'others') {
    var countByAgent = {};
    others.forEach(function (c) {
      countByAgent[c.carer] = (countByAgent[c.carer] || 0) + 1;
    });
    o +=
      '<div class="card" style="padding:14px 16px"><b style="font-size:16px">' +
      icon('lock', 18) +
      ' Khách của bạn khác được giữ kín</b><div class="sub" style="margin-top:4px">Bạn chỉ xem được khách của mình.</div>' +
      Object.keys(countByAgent)
        .sort(function (a, b) {
          return countByAgent[b] - countByAgent[a];
        })
        .map(function (n) {
          return (
            '<div class="row" style="justify-content:space-between;padding:8px 0;border-top:1px solid var(--line);margin-top:8px"><span>' +
            escapeHtml(n) +
            '</span><b>' +
            countByAgent[n] +
            ' khách</b></div>'
          );
        })
        .join('') +
      '</div>';
    return o;
  }
  if (show.length)
    o +=
      '<input id="customer-search" class="grid-search" type="search" aria-label="Tìm khách của tôi" placeholder="Tìm tên, số điện thoại, căn nhà" value="' +
      escapeHtml(state.query) +
      '">';
  o += '<div id="customer-list" style="display:flex;flex-direction:column;gap:12px">' + customerCards(show) + '</div>';
  o += '<button class="btn w" data-tab="overview">' + icon('chart', 20) + 'Xem cả sổ</button>';
  return o;
}

/* The journey of one customer */
function customerScreen() {
  var c = CUSTOMERS.filter(function (x) {
      return x.id === state.current;
    })[0],
    st = stageOf(c),
    h = warmth(c),
    n = nextTask(c);
  var messageFirst = /^Nhắn/.test(n.text),
    chatIcon =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
  /* Calling is the main work of an agent, so the buttons sit right under the name. The one the next task asks for is yellow. */
  var contactButtons =
    c.carer !== CURRENT_AGENT
      ? '<div style="font-size:14px;line-height:1.5">' +
        escapeHtml(c.carer) +
        ' đang giữ khách này nên bạn không gọi trực tiếp, để hai người không gọi trùng.</div>' +
        (c.requested
          ? '<div class="done-note">Đã báo chủ công ty</div>'
          : '<button class="btn y" data-act="requestCustomer">Xin nhận khách này</button>')
      : book.wantsNoContact(c)
        ? '<div class="visit-card"><b>Khách xin đừng gọi và nhắn</b><p>Khách vẫn tự xem và tự bấm trên màn của họ. Muốn nói chuyện lại thì chờ khách mở liên hệ.</p></div><button class="btn w" data-act="log">Ghi lại</button>'
        : '<div class="row contact-row"><button class="btn ' +
          (messageFirst ? 'w' : 'y') +
          '" data-act="call">' +
          icon('phone', 18) +
          'Gọi</button><button class="btn ' +
          (messageFirst ? 'y' : 'w') +
          '" data-act="chat">' +
          chatIcon +
          'Nhắn</button></div><button class="btn w" data-act="log">' +
          icon('plus', 18) +
          'Ghi lại lần chăm</button>';
  var o =
    '<div class="row"><button data-act="back" aria-label="Quay lại" style="width:44px;height:44px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center">' +
    icon('back') +
    '</button><span class="sub" style="flex:1">' +
    c.id +
    '</span><span class="chip" style="background:#1B2A4E;color:#fff">Của công ty</span></div>';
  o +=
    '<div class="card" style="padding:16px;display:flex;flex-direction:column;gap:10px"><div class="row"><h1 class="h1" style="flex:1">' +
    escapeHtml(c.name) +
    '</h1><span class="chip ' +
    h[1] +
    '">' +
    escapeHtml(h[0]) +
    '</span></div>' +
    '<div style="font-size:14px;line-height:1.5;color:#2C3A5E">' +
    escapeHtml(c.story) +
    '</div>' +
    stageBar(st, true, c) +
    (c.line === 'HS' && st >= 5
      ? '<div style="background:#FCE9C4;color:#774400;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.45"><b>Cần hỏi chủ công ty</b><br>' +
        book.HOMESTAY_OPEN_QUESTION +
        '</div>'
      : '') +
    '<div class="sub">' +
    escapeHtml(c.carer) +
    ' đang chăm · ' +
    book.lineOf(c.line).name +
    (c.homeId ? ' · căn ' + c.homeId : '') +
    (c.price ? ' · ' + book.formatPrice(c) : '') +
    ' · khách đến từ ' +
    escapeHtml(c.from) +
    '</div>' +
    contactButtons +
    '<div class="sub">' +
    icon('lock', 14) +
    ' Số khách: <b>' +
    (state.shownPhone === c.id ? escapeHtml(c.phone) : book.maskPhone(c.phone)) +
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
      var d = f.date;
      return (
        '<div style="background:#E6F0FA;color:#12406B;border-radius:10px;padding:8px 10px;font-size:13px;line-height:1.4"><b>Người ghi đầu tiên: ' +
        escapeHtml(f.who) +
        ' · ' +
        d.getDate() +
        '/' +
        (d.getMonth() + 1) +
        '</b><br>Ghi trước thì giữ khách. Hoa hồng thuộc sale đang chăm khi bán được.</div>'
      );
    })() +
    '</div>';
  if (c.homeId) {
    var kc = book.findHome(c.homeId);
    o +=
      '<button data-home="' +
      kc.id +
      '" class="card" style="text-align:left;padding:12px 16px;display:flex;align-items:center;gap:10px;width:100%;min-height:56px">' +
      icon('home', 20) +
      '<span style="flex:1"><span class="sub" style="display:block">' +
      (c.line === 'HS' ? 'Nhà của khách' : 'Căn khách xem') +
      '</span><b>' +
      escapeHtml(kc.name) +
      '</b></span>' +
      homeStepChip(kc) +
      '</button>';
  }
  o += customerVisitCard(c) + customerDealCard(c);
  o +=
    '<div id="next-task" class="card" style="padding:14px 16px;display:flex;flex-direction:column;gap:10px;' +
    (n.urgent ? 'border:2px solid #C9A54A' : '') +
    '"><div class="lbl">Việc tiếp theo</div><div style="font-size:17px;font-weight:800">' +
    escapeHtml(n.text) +
    '</div><div class="sub">' +
    escapeHtml(n.why) +
    '</div></div>';
  var blocker = blockerOf(c);
  if (blocker)
    o +=
      '<div class="card" style="padding:12px 16px;display:flex;gap:12px;align-items:flex-start"><span class="chip" style="background:' +
      BLOCKER_COLORS[blocker.kind][0] +
      ';color:' +
      BLOCKER_COLORS[blocker.kind][1] +
      ';margin-top:2px">' +
      blocker.text +
      '</span><div style="font-size:13px;line-height:1.5;color:#2C3A5E">' +
      {
        forgotten: 'Khách không chê, chỉ là chưa ai hỏi lại. Hỏi thăm hôm nay là vừa.',
        notReady: 'Khách chưa vội. Ép là mất. Gửi thông tin nhẹ, hẹn hỏi lại.',
        stuck: 'Khách muốn nhưng đang kẹt một chỗ. Gỡ đúng chỗ đó.',
      }[blocker.kind] +
      '</div></div>';
  var signs =
      c.line === 'HS'
        ? [
            ['Biết khi nào giao nhà', c.when || ''],
            ['Biết giá đêm chủ muốn', c.loan || ''],
            ['Đã khảo sát nhà', hasSignal(c, 'viewed') ? 'Rồi' : ''],
            ['Đã đồng ý điều kiện', hasSignal(c, 'deposit') ? 'Rồi' : ''],
          ]
        : [
            ['Biết khi nào cần nhà', c.when || ''],
            [c.line === 'MB' ? 'Biết có cần vay không' : 'Biết ngân sách', c.line === 'MB' ? c.loan || '' : c.loan ? 'Rồi' : ''],
            ['Đã đi xem nhà', hasSignal(c, 'viewed') ? 'Rồi' : ''],
            ['Đã đặt cọc', hasSignal(c, 'deposit') ? 'Rồi' : ''],
          ],
    signCount = signs.filter(function (x) {
      return x[1];
    }).length;
  if (st < 5)
    o +=
      '<div id="signs" class="score-card"><b>Dấu hiệu sắp chốt: ' +
      signCount +
      '/4</b>' +
      signs
        .map(function (x) {
          return (
            '<div class="score-row">' +
            (x[1] ? PASS_ICON : FAIL_ICON) +
            '<div>' +
            x[0] +
            '</div><div class="v"><b>' +
            (x[1] ? escapeHtml(x[1]) : 'Chưa') +
            '</b></div></div>'
          );
        })
        .join('') +
      '</div>';
  var split = book.commissionSplit(c),
    cn = Object.keys(split);
  if (c.price)
    o +=
      '<div class="score-card"><b>Hoa hồng tạm tính' +
      (st < 5 ? ' nếu khách ký' : '') +
      '</b>' +
      cn
        .map(function (n) {
          return (
            '<div class="score-row"><div>' +
            (n === CURRENT_AGENT ? 'Bạn' : escapeHtml(n)) +
            ' · ' +
            Math.round(split[n] * 100) +
            '%</div><div class="v"><b>' +
            book.formatMoney(book.commissionOf(c, n)) +
            '</b><br>' +
            ESTIMATE +
            '</div></div>'
          );
        })
        .join('') +
      (st >= 4 ? moneySteps(c) : '') +
      ((c.previousAgents || []).length
        ? '<p>Khách đã qua tay sale khác. Sale đang chăm khi bán được nhà nhận hết phần của sale.</p>'
        : '') +
      '</div>';
  /* everything that happened, by stage */
  var moods = c.hist.filter(function (x) {
    return x.mood;
  });
  o +=
    '<div id="journey" class="card" style="padding:14px 16px"><div class="row" style="justify-content:space-between"><b style="font-size:16px">Hành trình của ' +
    escapeHtml(c.name.split(' ').slice(-1)[0]) +
    '</b>' +
    (moods.length > 1 ? moodChart(moods) : '') +
    '</div><div class="tl">';
  var currentPhase = -1;
  c.hist.slice().forEach(function (e, i) {
    var es = 0;
    for (var j = 0; j <= i; j++) {
      var entry = c.hist[j];
      if (entry.channel !== 'Tự động' && entry.channel !== 'Bàn giao') es = Math.max(es, 1);
      entry.signals.forEach(function (s) {
        if (SIGNAL_STAGE[s] != null) es = Math.max(es, SIGNAL_STAGE[s]);
      });
    }
    if (phaseOf(es) !== currentPhase) {
      currentPhase = phaseOf(es);
      o += '<div class="stg" style="color:' + PHASE_COLORS[currentPhase] + '">' + book.phaseName(c, currentPhase) + '</div>';
    }
    var col = e.mood === 3 ? '#0f766e' : e.mood === 1 ? '#B42318' : e.mood === 2 ? '#C9A54A' : '#C3C8D0';
    o +=
      '<div class="ev"><span class="dot" style="background:' +
      col +
      '"></span><div class="row" style="gap:8px"><span class="sub" style="min-width:40px">' +
      formatDay(e.date) +
      '</span><span class="chip" style="background:#F2F3F5">' +
      book.stageName(c, es) +
      '</span><b style="font-size:13px">' +
      (book.visits.pressedBy(e) ? book.visits.pressedBy(e) + ' tự bấm' : escapeHtml(e.who)) +
      '</b><span class="sub" style="display:inline-flex;align-items:center;gap:4px">' +
      channelIcon(e.channel, 16) +
      escapeHtml(e.channel) +
      '</span>' +
      (e.mood ? '<span style="margin-left:auto">' + moodFace(e.mood, 20) + '</span>' : '') +
      '</div>' +
      (e.guess ? '<div class="sub" style="margin-top:3px">Đoán trước: ' + escapeHtml(e.guess) + '</div>' : '') +
      (e.said ? '<div style="font-size:14px;line-height:1.45;margin-top:3px">“' + escapeHtml(e.said) + '”</div>' : '') +
      (e.ces ? '<div class="sub">Khách thấy đi xem dễ: ' + e.ces + '/5</div>' : '') +
      (e.note ? '<div class="sub" style="margin-top:3px">' + escapeHtml(book.visits.ownPress(e) || e.note) + '</div>' : '') +
      (e.signals.length
        ? '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px">' +
          e.signals
            .map(function (s) {
              return '<span class="chip done">' + book.signalName(c, s) + '</span>';
            })
            .join('') +
          '</div>'
        : '') +
      '</div>';
  });
  o += '</div></div>';
  if (c.carer === CURRENT_AGENT)
    o += '<button class="btn w" data-act="handover">' + icon('swap', 18) + 'Xin chuyển khách cho bạn khác</button>';
  return o;
}

function stageAtEntry(c, i) {
  var es = 0;
  for (var j = 0; j <= i; j++) {
    var entry = c.hist[j];
    if (entry.channel !== 'Tự động' && entry.channel !== 'Bàn giao') es = Math.max(es, 1);
    entry.signals.forEach(function (s) {
      if (SIGNAL_STAGE[s] != null) es = Math.max(es, SIGNAL_STAGE[s]);
    });
  }
  return es;
}

function infoBox(n, t, bg, fg) {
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
export { infoBox, stageAtEntry, customerScreen, customerListScreen, redrawCustomerCards };
