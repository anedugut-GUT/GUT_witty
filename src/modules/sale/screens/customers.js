import { avatar, ring, stageBar, escapeHtml, moodFace, formatDay, icon, channelIcon, moodChart } from '../format.js';
import { findCustomers } from '../find-customers.js';
import { customerDealCard } from '../after-deposit.js';
import { stopButton, stoppedCard } from '../sheets/stop-care.js';
import { readDeal } from '../../../shared/book/after-deposit.js';
import { callButton } from '../call.js';
import { calendarLink, hasCallAhead } from '../next-call.js';
import { remindersCard } from '../reminders.js';
import { commissionInReach, isCallable, needsToday, shortLabel, todayPlan } from '../today.js';
import { agentChoice } from '../look-as.js';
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
  warmth,
  nextTask,
  priority,
  stageOf,
  blockerOf,
} from '../state.js';
import { ESTIMATE, moneySteps } from './commission.js';
import { customerVisitCard } from './visits.js';
import { inbox } from '../../../shared/frame.js';
import { FAIL_ICON, PASS_ICON } from '../../../shared/widgets/potential.js';

var SHOWN_AT_FIRST = 8;

/* Drawn on its own while someone types, so the search box keeps its place.
   One line per customer: the name, a short coloured label, and a call button. */
function customerCards(list) {
  var found = findCustomers(list, state.query),
    o = '';
  if (!list.length) return '<div class="sub" style="text-align:center;padding:12px">Chưa có khách nào ở đây.</div>';
  if (!found.length)
    return '<div role="status" class="sub" style="text-align:center;padding:12px">Không có khách nào của bạn khớp. Thử gõ ít chữ hơn.</div>';
  if (state.query) o += '<div role="status" class="sub">Thấy ' + found.length + ' khách</div>';
  o += '<div class="card customer-rows">';
  found.slice(0, state.showAll ? found.length : SHOWN_AT_FIRST).forEach(function (c) {
    var label = shortLabel(c),
      canCall = isCallable(c);
    o +=
      '<div class="customer-row"><button data-open="' +
      c.id +
      '" class="customer-row-main">' +
      avatar(c.name, label[1]) +
      '<span class="customer-row-text"><b>' +
      escapeHtml(c.name) +
      '</b><span class="chip ' +
      label[1] +
      '">' +
      escapeHtml(label[0]) +
      '</span></span></button>' +
      (canCall
        ? '<button data-dial="' + c.id + '" class="dial" aria-label="Gọi ' + escapeHtml(c.name) + '">' + icon('phone', 20) + '</button>'
        : '') +
      '</div>';
  });
  o += '</div>';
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

/* The customers behind the chosen tab: mine who are still looking, or mine who signed. Who needs me today comes first. */
function customersShown() {
  return CUSTOMERS.filter(function (c) {
    if (c.carer !== CURRENT_AGENT) return false;
    if (stageOf(c) >= 5) return state.filter === 'bought';
    return state.filter === (book.isActive(c) ? 'mine' : 'ended');
  }).sort(function (a, b) {
    return needsToday(b) - needsToday(a) || priority(a) - priority(b);
  });
}

/* The top of the screen: how far today is, and what is waiting in money. */
function todayHero(plan, callCard) {
  var money = commissionInReach(CUSTOMERS),
    left = plan.waiting.length;
  return (
    '<div class="hero"><div class="hl"><span class="who">Sale · ' +
    (agentChoice() || escapeHtml(CURRENT_AGENT)) +
    '</span><span class="row" style="gap:8px"><button aria-label="Sổ này hoạt động thế nào" data-act="help" class="hbtn" style="padding:0">' +
    icon('help') +
    '</button><button data-act="logout" class="hbtn">' +
    (parent.person ? 'Đăng xuất' : 'Đổi vai') +
    '</button></span></div>' +
    '<div id="today-goal" class="today-goal potential-top">' +
    ring(plan.done.length, plan.total, plan.done.length + ' trên ' + plan.total + ' khách đã chăm hôm nay') +
    '<div><h1>' +
    (!plan.total ? 'Hôm nay chưa ai cần gọi' : left ? 'Hôm nay gọi ' + plan.total + ' khách' : 'Xong việc hôm nay!') +
    '</h1><p>' +
    (left ? 'Còn ' + left + ' khách nữa là xong.' : plan.total ? 'Giỏi lắm!' : 'Hỏi thăm một khách cũ nhé.') +
    '</p></div></div>' +
    callCard +
    (money
      ? '<button class="money-pill" data-tab="commission" style="margin-bottom:18px">' +
        icon('coin', 18) +
        'Hoa hồng đang chờ: <b>' +
        book.formatMoney(money) +
        '</b></button>'
      : '') +
    '</div></div>'
  );
}

/* The one customer to call first, big enough to see without reading the rest. */
function callNowCard(customer) {
  if (!customer) return '';
  var label = shortLabel(customer),
    quote = customer.hist
      .filter(function (entry) {
        return entry.said;
      })
      .pop(),
    task = nextTask(customer).text,
    // What to say on the phone: the customer's own words from last time, else the next task when the label does not already say it.
    hint = quote ? 'Lần trước: “' + quote.said + '”' : /^Gọi (ngay|lại)/.test(task) ? '' : task;
  return (
    '<div id="call-now" class="call-now"><button data-open="' +
    customer.id +
    '" class="call-now-name">' +
    avatar(customer.name, label[1]) +
    '<span><span class="call-now-label">Gọi ngay</span><b>' +
    escapeHtml(customer.name) +
    '</b><span class="chip ' +
    label[1] +
    '">' +
    escapeHtml(label[0]) +
    '</span></span></button>' +
    (hint ? '<p class="call-now-hint">' + escapeHtml(hint) + '</p>' : '') +
    '<button class="btn y big" data-dial="' +
    customer.id +
    '">' +
    icon('phone', 20) +
    'Gọi ' +
    escapeHtml(customer.name) +
    '</button></div>'
  );
}

/* My customers */
function customerListScreen() {
  var list = CUSTOMERS.slice().sort(function (a, b) {
    return priority(a) - priority(b);
  });
  var mine = list.filter(function (c) {
      return c.carer === CURRENT_AGENT && book.isActive(c);
    }),
    ended = list.filter(function (c) {
      return c.carer === CURRENT_AGENT && stageOf(c) < 5 && !book.isActive(c);
    }),
    others = list.filter(function (c) {
      return c.carer !== CURRENT_AGENT && stageOf(c) < 5;
    }),
    bought = list.filter(function (c) {
      return c.carer === CURRENT_AGENT && stageOf(c) >= 5;
    });
  var show = customersShown(),
    plan = todayPlan(CUSTOMERS);
  // Only someone the agent may call goes into the call card. A customer who asked to be deleted still shows in the list, for the owner to handle.
  var o = todayHero(plan, callNowCard(plan.waiting.filter(isCallable)[0]));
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
  o += remindersCard(mine);

  o +=
    '<div class="row list-head"><b>Khách của tôi</b><button class="add-small" data-act="add">' +
    icon('plus', 18) +
    'Thêm khách</button></div>' +
    '<div class="seg" role="group" aria-label="Lọc khách"><button data-filter="mine" class="' +
    (state.filter === 'mine' ? 'on' : '') +
    '">Đang chăm · ' +
    mine.length +
    '</button><button data-filter="bought" class="' +
    (state.filter === 'bought' ? 'on' : '') +
    '">Đã ký · ' +
    bought.length +
    '</button>' +
    // The customers of other agents are not in this part of the book, so there is nothing to count.
    (book.scope.isOwnOnly
      ? ''
      : '<button data-filter="others" class="' + (state.filter === 'others' ? 'on' : '') + '">Bạn khác · ' + others.length + '</button>') +
    '</div>';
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
  if (show.length > SHOWN_AT_FIRST)
    o +=
      '<input id="customer-search" class="grid-search" type="search" aria-label="Tìm khách của tôi" placeholder="Tìm tên, số điện thoại, căn nhà" value="' +
      escapeHtml(state.query) +
      '">';
  o += '<div id="customer-list" style="display:flex;flex-direction:column;gap:12px">' + customerCards(show) + '</div>';
  if (ended.length)
    o +=
      '<button class="link-button" data-filter="' +
      (state.filter === 'ended' ? 'mine' : 'ended') +
      '">' +
      (state.filter === 'ended' ? 'Về khách đang chăm' : 'Đã thôi chăm · ' + ended.length) +
      '</button>';
  o +=
    '<button class="link-button" data-tab="overview">' +
    icon('chart', 18) +
    (book.scope.isOwnOnly ? ' Tổng quan khách của tôi' : ' Xem cả sổ') +
    '</button>';
  return o;
}

/* What the book suggests for this time, from what was written down. The ready message shows only on a press. */
function suggestionPart(c) {
  var suggestion = careSuggestion(c),
    isOpen = state.section === 'suggestion';
  return (
    '<div class="suggest"><span>Lần này nên</span><b>' +
    escapeHtml(suggestion.advice) +
    '</b>' +
    (isOpen
      ? '<p class="suggest-message">' +
        escapeHtml(suggestion.message) +
        '</p><button class="btn y" data-act="suggestMessage">Chép tin gửi Zalo</button>'
      : '<button class="link-button" data-section="suggestion">Xem tin nhắn mẫu</button>') +
    '</div>'
  );
}

/* What to keep in mind before calling: the customer's own words last time, what they need, and what a deal brings the agent. */
function rememberCard(c, st) {
  var last = null,
    quote = null;
  c.hist.forEach(function (entry) {
    if (!book.stopped.isTalkChannel(entry.channel)) return;
    last = entry;
    if (entry.said) quote = entry;
  });
  var shown = quote || last,
    isNewStory = /^(Khách mới|Vào sổ hôm nay)/.test(c.story || ''),
    mine = c.carer === CURRENT_AGENT && c.price ? book.commissionOf(c, CURRENT_AGENT) : 0,
    rows = [
      [
        'Lần trước',
        shown
          ? formatDay(shown.date) + ': ' + (shown.said ? '“' + shown.said + '”' : shown.note || shown.channel)
          : 'Chưa nói chuyện lần nào',
      ],
      ['Khách cần', !c.story || isNewStory ? 'Chưa ghi. Hỏi khách lần này' : c.story],
    ];
  return (
    '<div id="remember" class="card remember"><div class="lbl">Nhớ về khách này</div>' +
    rows
      .map(function (row) {
        return (
          '<div class="remember-row">' +
          icon(row[0] === 'Lần trước' ? 'ask' : 'home', 20) +
          '<span>' +
          row[0] +
          '</span><b>' +
          escapeHtml(row[1]) +
          '</b></div>'
        );
      })
      .join('') +
    (isCallable(c) ? suggestionPart(c) : '') +
    (mine
      ? '<button class="remember-money" data-section="money">' +
        icon('coin', 18) +
        (st >= 5 ? 'Hoa hồng của bạn: ' : 'Chốt khách này, bạn nhận: ') +
        '<b>' +
        book.formatMoney(mine) +
        '</b><small>tạm tính</small></button>'
      : '') +
    '</div>'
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
var SECTION_ICONS = { visit: 'calendar', deal: 'key', signs: 'star', money: 'coin', history: 'clock', more: 'people' };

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
  /* Calling is the main work of an agent, so the buttons sit right under the name. The one the next task asks for is green. */
  var contactButtons =
    c.carer !== CURRENT_AGENT
      ? '<div style="font-size:14px;line-height:1.5">' +
        escapeHtml(c.carer) +
        ' đang giữ khách này nên bạn không gọi trực tiếp, để hai người không gọi trùng.</div>' +
        (c.requested
          ? '<div class="done-note">Đã báo chủ công ty</div>'
          : '<button class="btn y" data-act="requestCustomer">Xin nhận khách này</button>')
      : book.askedToDelete(c)
        ? '<div class="visit-card"><b>Khách xin xóa thông tin</b><p>Đừng gọi, đừng nhắn. Báo chủ công ty để xóa.</p></div><button class="btn w" data-act="log">Ghi lại</button>'
        : book.wantsNoContact(c)
          ? '<div class="visit-card"><b>Khách xin đừng gọi và nhắn</b><p>Khách vẫn tự xem và tự bấm trên màn của họ. Muốn nói chuyện lại thì chờ khách mở liên hệ.</p></div><button class="btn w" data-act="log">Ghi lại</button>'
          : book.stopped.careStateOf(c) !== 'active'
            ? stoppedCard(c)
            : (messageFirst
                ? '<button class="btn y big" data-act="chat">' + chatIcon + 'Nhắn cho khách</button>'
                : callButton(c, 'y big', 'Gọi khách')) +
              '<div class="row contact-row">' +
              (messageFirst ? callButton(c, 'w', 'Gọi') : '<button class="btn w" data-act="chat">' + chatIcon + 'Nhắn</button>') +
              '<button class="btn w" data-act="log">' +
              icon('plus', 18) +
              'Ghi lại</button></div>';
  var homeName = c.homeId ? book.findHome(c.homeId).name : '';
  var o =
    '<div class="row"><button data-act="back" aria-label="Quay lại" style="width:44px;height:44px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center">' +
    icon('back') +
    '</button></div>';
  /* One card that answers, in order: who is this, where are they, what do I do now. */
  o +=
    '<div class="card profile-top"><div class="row">' +
    avatar(c.name, h[1]) +
    '<h1 class="h1" style="flex:1">' +
    escapeHtml(c.name) +
    '</h1><span class="chip ' +
    h[1] +
    '">' +
    escapeHtml(h[0]) +
    '</span></div><div class="sub">' +
    (c.carer === CURRENT_AGENT ? '' : escapeHtml(c.carer) + ' đang chăm · ') +
    book.lineOf(c.line).name +
    (homeName ? ' · ' + escapeHtml(homeName) : '') +
    (c.price ? ' · ' + book.formatPrice(c) : '') +
    '</div>' +
    stageBar(st, true, c) +
    (c.line === 'HS' && st >= 5
      ? '<div style="background:#FCE9C4;color:#774400;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.45"><b>Cần hỏi chủ công ty</b><br>' +
        book.HOMESTAY_OPEN_QUESTION +
        '</div>'
      : '') +
    '<div id="next-task" class="now-task' +
    (n.urgent ? ' urgent' : '') +
    '"><span>Việc bây giờ</span><b>' +
    escapeHtml(n.text) +
    '</b><small>' +
    escapeHtml(n.why) +
    '</small></div>' +
    (c.carer === CURRENT_AGENT && isCallable(c) && hasCallAhead(c)
      ? '<a class="btn w calendar-link" target="_blank" rel="noopener" href="' +
        escapeHtml(calendarLink(c)) +
        '">' +
        icon('calendar', 18) +
        'Nhắc tôi trên lịch điện thoại</a>'
      : '') +
    contactButtons +
    '</div>';
  o += matchCard(c) + rememberCard(c, st) + '<!--money-->';
  /* The rest folds away: one short row each, opened one at a time, so the page fits on one screen. */
  var sections = [];
  var visitCard = customerVisitCard(c);
  if (visitCard) sections.push(['visit', 'Lịch xem nhà', c.viewingAt ? book.visits.formatMoment(c.viewingAt) : 'Chưa hẹn', visitCard]);
  var dealCard = customerDealCard(c);
  if (dealCard) {
    var steps = readDeal(c);
    sections.push([
      'deal',
      'Sau khi cọc',
      steps.filter(function (step) {
        return step.state === 'done' || step.state === 'skipped';
      }).length +
        '/' +
        steps.length +
        ' bước',
      dealCard,
    ]);
  }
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
      if (book.stopped.isTalkChannel(entry.channel)) es = Math.max(es, 1);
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
  sections.push([
    'history',
    'Lịch sử chăm',
    c.hist.filter(function (entry) {
      return entry.channel !== 'Tự động';
    }).length + ' lần',
    history,
  ]);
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
      (c.carer === CURRENT_AGENT
        ? '<button class="btn w" data-act="handover">' + icon('swap', 18) + 'Xin chuyển khách cho bạn khác</button>'
        : '') +
      '</div>',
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
    // The commission already has its button in the card above, and opens right under it.
    if (section[0] === 'money' && o.indexOf('data-section="money"') >= 0) {
      o = o.replace('<!--money-->', isOpen ? section[3] : '');
      return;
    }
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
  o += stopButton(c);
  return o.replace('<!--money-->', '');
}

function stageAtEntry(c, i) {
  var es = 0;
  for (var j = 0; j <= i; j++) {
    var entry = c.hist[j];
    if (book.stopped.isTalkChannel(entry.channel)) es = Math.max(es, 1);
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
