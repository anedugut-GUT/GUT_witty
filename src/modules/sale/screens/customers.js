import { stageBar, escapeHtml, moodFace, formatDay, icon, channelIcon, moodChart } from '../format.js';
import { findCustomers } from '../find-customers.js';
import { GROUPS, groupOf } from '../groups.js';
import { screenHead } from '../head.js';
import { customerDealCard } from '../after-deposit.js';
import { calendarLink, hasCallAhead } from '../next-call.js';
import { reasonOf } from '../reason.js';
import { isCallable, needsToday } from '../today.js';
import { careSuggestion, homesFor } from '../suggest.js';
import { homeStepChip } from './homes.js';
import {
  book,
  CUSTOMERS,
  CURRENT_AGENT,
  PHASE_COLORS,
  phaseOf,
  state,
  SIGNAL_STAGE,
  BLOCKER_COLORS,
  hasSignal,
  nextTask,
  priority,
  stageOf,
  blockerOf,
} from '../state.js';
import { ESTIMATE, moneySteps } from './commission.js';
import { customerRows, isMessageFirst } from './today-list.js';
import { customerVisitCard } from './visits.js';
import { FAIL_ICON, PASS_ICON } from '../../../shared/widgets/potential.js';

var SHOWN_AT_FIRST = 20,
  TALKS_AT_FIRST = 3;

/* Drawn on its own while someone types, so the search box keeps its place. */
function customerCards(list) {
  var found = findCustomers(list, state.query);
  if (!list.length)
    return '<div class="card empty">Chưa có khách nào ở tệp này.<button class="link-button" data-act="add">Thêm khách</button></div>';
  if (!found.length) return '<div role="status" class="card empty">Không có khách nào của bạn khớp. Thử gõ ít chữ hơn.</div>';
  return (
    (state.query ? '<div role="status" class="sub">Thấy ' + found.length + ' khách</div>' : '') +
    customerRows(state.showAll ? found : found.slice(0, SHOWN_AT_FIRST)) +
    (found.length > SHOWN_AT_FIRST
      ? '<button class="btn w" data-act="allCustomers">' +
        (state.showAll ? 'Thu gọn' : 'Xem thêm ' + (found.length - SHOWN_AT_FIRST) + ' khách') +
        '</button>'
      : '')
  );
}

function redrawCustomerCards() {
  var box = document.getElementById('customer-list');
  if (box) box.innerHTML = customerCards(customersShown());
}

function myCustomers() {
  return CUSTOMERS.filter(function (c) {
    return c.carer === CURRENT_AGENT;
  });
}

/* My customers of the chosen group. Who needs me today comes first. */
function customersShown() {
  return myCustomers()
    .filter(function (c) {
      return state.group === 'all' || groupOf(c) === state.group;
    })
    .sort(function (a, b) {
      return needsToday(b) - needsToday(a) || priority(a) - priority(b);
    });
}

/* My customers: search, five groups, one list. */
function customerListScreen() {
  var mine = myCustomers(),
    choices = [['all', 'Tất cả']].concat(GROUPS);
  return (
    screenHead('Khách của tôi', mine.length + ' khách đang ghi tên ' + escapeHtml(CURRENT_AGENT)) +
    '<input id="customer-search" class="grid-search" type="search" aria-label="Tìm khách của tôi" placeholder="Tìm tên, số điện thoại, căn nhà" value="' +
    escapeHtml(state.query) +
    '"><div class="pills scroll-x" role="group" aria-label="Lọc theo tệp">' +
    choices
      .map(function (choice) {
        var isOn = state.group === choice[0],
          count =
            choice[0] === 'all'
              ? mine.length
              : mine.filter(function (c) {
                  return groupOf(c) === choice[0];
                }).length;
        return (
          '<button data-group="' +
          choice[0] +
          '" aria-pressed="' +
          isOn +
          '" class="' +
          (isOn ? 'on' : '') +
          '">' +
          choice[1] +
          ' ' +
          count +
          '</button>'
        );
      })
      .join('') +
    '</div><div id="customer-list">' +
    customerCards(customersShown()) +
    '</div>'
  );
}

/* What the book suggests for this time, from what was written down. The ready message shows only on a press.
   Someone who waits for an answer gets that answer first, so nothing else is suggested then. */
function suggestionPart(c) {
  if (!isCallable(c) || nextTask(c).text === 'Nhắn lại khách') return '';
  var suggestion = careSuggestion(c),
    isOpen = state.section === 'suggestion';
  return (
    '<div class="suggest"><span>Gợi ý</span><b>' +
    escapeHtml(suggestion.advice) +
    '</b>' +
    (isOpen
      ? '<p class="suggest-message">' +
        escapeHtml(suggestion.message) +
        '</p><button class="btn w" data-act="suggestMessage">Chép tin gửi Zalo</button>'
      : '<button class="link-button" data-section="suggestion">Xem tin nhắn mẫu</button>') +
    '</div>'
  );
}

/* What to keep in mind before calling: what they need, when, with what money. */
function rememberCard(c) {
  var isNewStory = /^(Khách mới|Vào sổ hôm nay)/.test(c.story || ''),
    rows = [
      ['Nhu cầu', isNewStory ? '' : c.story],
      [c.line === 'HS' ? 'Giao nhà' : 'Khi nào', c.when],
      [c.line === 'MB' ? 'Vay' : c.line === 'CT' ? 'Ngân sách' : 'Giá đêm', c.loan],
    ];
  return (
    '<h2 class="section-title">Cần nhớ</h2><div id="remember" class="card remember">' +
    rows
      .map(function (row) {
        return (
          '<div class="remember-row"><span>' +
          row[0] +
          '</span>' +
          (row[1] ? '<b>' + escapeHtml(row[1]) + '</b>' : '<i>Chưa hỏi</i>') +
          '</div>'
        );
      })
      .join('') +
    '</div>'
  );
}

/* The last talks, the newest first. The whole journey opens on a press. */
function lastTalks(c, wholeJourney) {
  var talks = c.hist
      .filter(function (entry) {
        return entry.said || entry.channel !== 'Tự động';
      })
      .reverse(),
    isOpen = state.section === 'history';
  return (
    '<h2 class="section-title">Lịch sử chăm<span>' +
    talks.length +
    ' lần</span></h2>' +
    (isOpen
      ? wholeJourney
      : '<div class="card talks">' +
        (talks
          .slice(0, TALKS_AT_FIRST)
          .map(function (entry) {
            var words = entry.said ? '“' + entry.said + '”' : book.visits.ownPress(entry) || entry.note || 'Không ghi gì thêm';
            return (
              '<div class="talk"><small>' +
              formatDay(entry.date) +
              ' · ' +
              escapeHtml(entry.who) +
              ' · ' +
              escapeHtml(entry.channel) +
              '</small>' +
              escapeHtml(words) +
              '</div>'
            );
          })
          .join('') || '<div class="talk">Chưa nói chuyện lần nào.</div>') +
        '</div>') +
    '<button class="link-button" data-section="history" aria-expanded="' +
    isOpen +
    '">' +
    (isOpen ? 'Thu gọn' : 'Xem cả hành trình') +
    '</button>'
  );
}

/* Write, call and note stay under the thumb wherever the page is scrolled to. The one the next task asks for is green. */
function contactBar(c) {
  var note = '<button class="btn w" data-act="log">' + icon('pen', 18) + 'Ghi lại</button>';
  if (!isCallable(c)) return note;
  var isWriting = isMessageFirst(c);
  return (
    '<button class="btn ' +
    (isWriting ? 'y' : 'w') +
    '" data-act="chat">' +
    icon('chat', 18) +
    'Nhắn</button><button class="btn ' +
    (isWriting ? 'w' : 'y') +
    '" data-act="call">' +
    icon('phone', 18) +
    'Gọi</button>' +
    note
  );
}

/* Up to three homes of the company for this customer, each with the reason, and one press to send them. */
function matchCard(customer) {
  var match = homesFor(customer);
  if (!match) return '';
  if (!match.isKnown)
    return '<div id="match" class="card match-card"><b>Căn hợp với khách</b><p>Hỏi thêm ngân sách hoặc khu vực, bấm "Ghi lại", app chọn căn giúp.</p></div>';
  if (!match.homes.length)
    return '<div id="match" class="card match-card"><b>Căn hợp với khách</b><p>Kho của công ty chưa có căn vừa ngân sách và khu khách muốn.</p></div>';
  // A home in another area or with fewer rooms is a second best, and the agent has to know before sending it.
  var full = match.homes.filter(function (found) {
      return found.isFull;
    }).length,
    near = match.homes.length - full,
    title = [full && full + ' căn hợp', near && near + ' căn gần đúng'].filter(Boolean).join(', ');
  return (
    '<div id="match" class="card match-card"><b>' +
    title +
    '</b>' +
    match.homes
      .map(function (found) {
        return (
          '<button data-home="' +
          escapeHtml(found.home.id) +
          '" class="match-home"><span class="match-picture">' +
          book.homePicture(found.home, 0) +
          '</span><span class="match-text"><b>' +
          escapeHtml(book.homePrice(found.home)) +
          '</b><span>' +
          escapeHtml(found.home.name) +
          '</span><small>' +
          found.reasons
            .map(function (reason) {
              return '<i class="' + (reason.isGood ? 'fits' : 'differs') + '">' + escapeHtml(reason.text) + '</i>';
            })
            .join('') +
          '</small></span></button>'
        );
      })
      .join('') +
    '<button class="btn y" data-act="sendHomes">Gửi ' +
    (match.homes.length > 1 ? 'các căn này' : 'căn này') +
    ' cho khách</button></div>'
  );
}

/* A picture for each folded row of a customer's page */
var SECTION_ICONS = { signs: 'star', money: 'coin', more: 'people' };

/* The journey of one customer */
function customerScreen() {
  var c = CUSTOMERS.filter(function (x) {
      return x.id === state.current;
    })[0],
    st = stageOf(c),
    n = nextTask(c),
    reason = reasonOf(c);
  var o =
    screenHead(escapeHtml(c.name), book.lineOf(c.line).name + (c.price ? ' · ' + book.formatPrice(c) : ''), 'back') +
    '<div class="card profile-top">' +
    stageBar(st, true, c) +
    (c.line === 'HS' && st >= 5
      ? '<div class="owner-question"><b>Cần hỏi chủ công ty</b><br>' + book.HOMESTAY_OPEN_QUESTION + '</div>'
      : '') +
    '</div>';
  /* One card that answers: what do I do now, and why. */
  o +=
    '<h2 class="section-title">Việc bây giờ</h2><div id="next-task" class="card now-task"><b>' +
    escapeHtml(n.text) +
    '</b><span class="reason' +
    (reason[1] ? ' urgent' : '') +
    '">' +
    escapeHtml(n.why || reason[0]) +
    '</span>' +
    (book.askedToDelete(c)
      ? '<p>Đừng gọi, đừng nhắn. Báo chủ công ty để xóa.</p>'
      : book.wantsNoContact(c)
        ? '<p>Khách vẫn tự xem và tự bấm trên màn của họ. Muốn nói chuyện lại thì chờ khách mở liên hệ.</p>'
        : '') +
    suggestionPart(c) +
    (isCallable(c) && hasCallAhead(c)
      ? '<a class="btn w calendar-link" target="_blank" rel="noopener" href="' +
        escapeHtml(calendarLink(c)) +
        '">' +
        icon('calendar', 18) +
        'Nhắc tôi trên lịch điện thoại</a>'
      : '') +
    '</div>';
  /* What this step is about stands open. The rest folds away, one short row each. */
  o += customerDealCard(c) + customerVisitCard(c) + matchCard(c) + rememberCard(c);
  var sections = [];
  var blocker = blockerOf(c),
    blockerCard = blocker
      ? '<div class="card" style="padding:12px 16px;display:flex;gap:12px;align-items:flex-start"><span class="chip" style="background:' +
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
        '</div></div>'
      : '';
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
    sections.push([
      'signs',
      'Dấu hiệu sắp chốt',
      signCount + '/4',
      blockerCard +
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
        '</div>',
    ]);
  var split = book.commissionSplit(c),
    cn = Object.keys(split);
  if (c.price)
    sections.push([
      'money',
      'Hoa hồng tạm tính',
      book.formatMoney(book.commissionOf(c, CURRENT_AGENT)),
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
          ? '<p>Khách đã qua tay sale khác. Bán được nhà thì sale đang chăm và sale trước chia đôi phần của sale.</p>'
          : '') +
        '</div>',
    ]);
  /* everything that happened, by stage */
  var moods = c.hist.filter(function (x) {
    return x.mood;
  });
  var history =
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
      history += '<div class="stg" style="color:' + PHASE_COLORS[currentPhase] + '">' + book.phaseName(c, currentPhase) + '</div>';
    }
    var col = e.mood === 3 ? '#0f766e' : e.mood === 1 ? '#B42318' : e.mood === 2 ? '#C9A54A' : '#C3C8D0';
    history +=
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
  history += '</div></div>';
  o += lastTalks(c, history);
  var firstRecorder = (function () {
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
  })();
  sections.push([
    'more',
    'Nguồn khách',
    '',
    // No number here, not even masked: the agent calls with the call button, which hands the number to the phone.
    '<div class="card" style="padding:14px 16px;display:flex;flex-direction:column;gap:10px"><div class="sub">Khách đến từ ' +
      escapeHtml(c.from) +
      '</div>' +
      firstRecorder +
      '<button class="btn w" data-act="handover">' +
      icon('swap', 18) +
      'Xin chuyển khách cho bạn khác</button></div>',
  ]);
  /* The folded rows sit together in one list; an opened row shows its content right under it, then the list goes on. */
  var rows = [];
  function closeRows() {
    if (rows.length) o += '<div class="card more-list">' + rows.join('') + '</div>';
    rows = [];
  }
  if (c.homeId) {
    var kc = book.findHome(c.homeId);
    rows.push(
      '<button data-home="' +
        kc.id +
        '" class="more-row">' +
        icon('home', 20) +
        '<span class="more-name">' +
        (c.line === 'HS' ? 'Nhà của khách' : 'Căn khách xem') +
        '<b>' +
        escapeHtml(kc.name) +
        '</b></span>' +
        homeStepChip(kc) +
        '</button>',
    );
  }
  sections.forEach(function (section) {
    var isOpen = state.section === section[0];
    rows.push(
      '<button class="more-row" data-section="' +
        section[0] +
        '" aria-expanded="' +
        isOpen +
        '">' +
        icon(SECTION_ICONS[section[0]] || 'star', 20) +
        '<span class="more-name"><b>' +
        section[1] +
        '</b></span>' +
        (section[2] ? '<span class="more-value">' + escapeHtml(section[2]) + '</span>' : '') +
        '<span class="more-arrow">' +
        icon(isOpen ? 'up' : 'down', 18) +
        '</span></button>',
    );
    if (isOpen) {
      closeRows();
      o += section[3];
    }
  });
  closeRows();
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
export { contactBar, infoBox, stageAtEntry, customerScreen, customerListScreen, redrawCustomerCards };
