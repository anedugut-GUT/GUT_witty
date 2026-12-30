import { stageBar, escapeHtml, moodFace, formatDay, icon, channelIcon, moodChart } from '../format.js';
import { findCustomers } from '../find-customers.js';
import { foldedRows } from '../fold.js';
import { GROUPS, groupOf } from '../groups.js';
import { screenHead } from '../head.js';
import { customerDealCard } from '../after-deposit.js';
import { customerLinkRow } from '../link-part.js';
import { calendarLink, hasCallAhead } from '../next-call.js';
import { reasonOf } from '../reason.js';
import { isCallable, needsToday } from '../today.js';
import { careSuggestion, homesFor } from '../suggest.js';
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
import { moneySteps } from './commission.js';
import { customerRows, isMessageFirst } from './today-list.js';
import { customerVisitCard, infoLine } from './visits.js';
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

/* What the book suggests for this time, from what was written down. The ready message opens in the chat, to change and send.
   Someone who waits for an answer gets that answer first, so nothing else is suggested then. */
function suggestionPart(c) {
  if (!isCallable(c) || nextTask(c).text === 'Nhắn lại khách') return '';
  return (
    '<p class="suggest"><b>Gợi ý:</b> ' +
    escapeHtml(careSuggestion(c).advice) +
    '</p><button class="link-button with-arrow" data-act="useMessage">Dùng tin nhắn mẫu' +
    icon('next', 16) +
    '</button>'
  );
}

/* What to keep in mind before calling: what they need, when, with what money, and where they come from. */
function rememberCard(c) {
  var isNewStory = /^(Khách mới|Vào sổ hôm nay)/.test(c.story || ''),
    rows = [
      ['Nhu cầu', isNewStory ? '' : c.story],
      [c.line === 'HS' ? 'Giao nhà' : 'Khi nào', c.when],
      [c.line === 'MB' ? 'Vay' : c.line === 'CT' ? 'Ngân sách' : 'Giá đêm', c.loan],
      ['Nguồn', c.from],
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

function homeCard(c) {
  if (!c.homeId) return '';
  var home = book.findHome(c.homeId);
  return (
    '<h2 class="section-title">' +
    (c.line === 'HS' ? 'Nhà của khách' : 'Căn đang xem') +
    '</h2><button class="card home-row" data-home="' +
    escapeHtml(home.id) +
    '"><span class="home-row-photo small">' +
    book.homePicture(home, 0, true) +
    '</span><span class="row-text"><b>' +
    escapeHtml(home.name) +
    '</b><small>' +
    escapeHtml(home.id) +
    ' · ' +
    escapeHtml(book.homePrice(home)) +
    '</small></span>' +
    icon('next', 18) +
    '</button>'
  );
}

/* The last talks, the newest first. The whole journey opens on a press. */
function lastTalks(c, wholeJourney) {
  var talks = c.hist
      .filter(function (entry) {
        return entry.said || entry.note || entry.channel !== 'Tự động';
      })
      .reverse(),
    isOpen = state.section === 'history';
  return (
    '<h2 class="section-title">Lịch sử chăm</h2><div class="card talks">' +
    (isOpen
      ? wholeJourney
      : '<div class="timeline">' +
        (talks
          .slice(0, TALKS_AT_FIRST)
          .map(function (entry) {
            var words = entry.said ? '“' + entry.said + '”' : entry.note || 'Không ghi gì thêm';
            return (
              '<div><small>' +
              formatDay(entry.date) +
              ' · ' +
              escapeHtml(entry.who) +
              ' · ' +
              escapeHtml(entry.channel) +
              '</small>' +
              escapeHtml(words) +
              (entry.signals.length
                ? '<span class="talk-signals">' +
                  entry.signals
                    .map(function (signal) {
                      return '<span class="chip cold">' + escapeHtml(book.signalName(c, signal)) + '</span>';
                    })
                    .join('') +
                  '</span>'
                : '') +
              '</div>'
            );
          })
          .join('') || '<p>Chưa nói chuyện lần nào.</p>') +
        '</div>') +
    (talks.length
      ? '<button class="link-button" data-section="history" aria-expanded="' +
        isOpen +
        '">' +
        (isOpen ? 'Thu gọn' : 'Xem cả ' + talks.length + ' lần') +
        '</button>'
      : '') +
    '</div>'
  );
}

/* What each agent gets when this customer signs, and where the money is. */
function commissionCard(c) {
  if (!c.price) return '';
  var split = book.commissionSplit(c);
  return (
    '<h2 class="section-title">Hoa hồng tạm tính</h2><div class="card info-card">' +
    Object.keys(split)
      .map(function (name) {
        return infoLine(
          (name === CURRENT_AGENT ? 'Bạn' : escapeHtml(name)) + ' · ' + Math.round(split[name] * 100) + '%',
          book.formatMoney(book.commissionOf(c, name)),
        );
      })
      .join('') +
    (stageOf(c) >= 4 ? moneySteps(c) : '') +
    ((c.previousAgents || []).length
      ? '<p>Khách đã qua tay sale khác. Bán được nhà thì sale đang chăm và sale trước chia đôi phần của sale.</p>'
      : '') +
    '</div>'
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
function matchRow(customer) {
  var match = homesFor(customer);
  if (!match) return null;
  var row = { id: 'match', picture: 'home', title: 'Căn hợp với khách' };
  if (!match.isKnown)
    return Object.assign(row, {
      value: 'Cần hỏi thêm',
      content: '<div id="match" class="card match-card"><p>Hỏi thêm ngân sách hoặc khu vực, bấm "Ghi lại", app chọn căn giúp.</p></div>',
    });
  if (!match.homes.length)
    return Object.assign(row, {
      value: 'Chưa có',
      content: '<div id="match" class="card match-card"><p>Kho của công ty chưa có căn vừa ngân sách và khu khách muốn.</p></div>',
    });
  // A home in another area or with fewer rooms is a second best, and the agent has to know before sending it.
  var full = match.homes.filter(function (found) {
      return found.isFull;
    }).length,
    near = match.homes.length - full,
    title = [full && full + ' căn hợp', near && near + ' căn gần đúng'].filter(Boolean).join(', ');
  row.value = match.homes.length + ' căn';
  row.content =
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
    ' cho khách</button></div>';
  return row;
}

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
    stageBar(st, c) +
    (c.line === 'HS' && st >= 5
      ? '<div class="owner-question"><b>Mỗi tháng mình làm gì cho chủ nhà</b><br>' + book.HOMESTAY_PLAN.join('<br>') + '</div>'
      : '') +
    '</div>';
  /* One card that answers: what do I do now, and why. */
  o +=
    '<h2 class="section-title">Việc bây giờ</h2><div id="next-task" class="card now-task"><b>' +
    escapeHtml(n.text) +
    '</b><span class="reason' +
    (reason[1] ? ' urgent' : '') +
    '">' +
    escapeHtml(reason[0] === n.text ? n.why || '' : reason[0]) +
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
  /* What this step is about stands open. What is needed less often folds away below, one short row each. */
  o += customerVisitCard(c) + customerDealCard(c) + rememberCard(c) + homeCard(c);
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
  var signsRow = st < 5 && {
    id: 'signs',
    picture: 'star',
    title: 'Dấu hiệu sắp chốt',
    value: signCount + '/4',
    content:
      blockerCard +
      '<div id="signs" class="score-card">' +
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
  };
  /* everything that happened, by stage */
  var moods = c.hist.filter(function (x) {
    return x.mood;
  });
  var history =
    '<div id="journey"><div class="row" style="justify-content:space-between"><b style="font-size:16px">Hành trình của ' +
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
  var writer = c.hist.find(function (entry) {
    return entry.who && entry.who !== 'Hệ thống';
  });
  var writerRow = writer && {
    id: 'writer',
    picture: 'pen',
    title: 'Người ghi đầu tiên',
    value: writer.who + ' · ' + formatDay(writer.date),
    content: '<div class="card visit-card"><p>Ghi trước thì giữ khách. Hoa hồng thuộc sale đang chăm khi bán được.</p></div>',
  };
  return (
    o +
    lastTalks(c, history) +
    commissionCard(c) +
    foldedRows([customerLinkRow(c), matchRow(c), signsRow, writerRow]) +
    '<button class="btn w" data-act="handover">' +
    icon('swap', 18) +
    'Xin chuyển khách cho bạn khác</button>'
  );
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
