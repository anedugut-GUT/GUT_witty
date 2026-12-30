import { escapeHtml, moodFace, icon, channelIcon } from '../format.js';
import { book, CUSTOMERS, CURRENT_AGENT, MOODS, nextTask, state, stageOf, TODAY } from '../state.js';
import { missingCallDate } from '../next-call.js';
import { isWaitingForPrice } from '../price-approval.js';
import { homesFor } from '../suggest.js';
import { needsPlanningAnswer } from '../visits.js';
import { isListening } from '../voice.js';
import { FAIL_ICON, PASS_ICON } from '../../../shared/widgets/potential.js';

/* What the book checks before a deposit is taken. Green = fine, red = stop. */
function depositCheckBox(c, draft) {
  var a = book.depositChecks(c, draft.homeId, draft.offer),
    failed = a.filter(function (x) {
      return !x.ok;
    }),
    isHomestay = c.line === 'HS',
    belowFloor = failed.find(function (x) {
      return x.priceToApprove;
    });
  return (
    '<div role="status" class="card" style="padding:12px 14px;display:flex;flex-direction:column;gap:8px;border:2px solid ' +
    (failed.length ? '#B42318' : '#0f766e') +
    '"><b style="font-size:16px;color:' +
    (failed.length ? '#B42318' : '#0f5f58') +
    '">' +
    (failed.length
      ? isHomestay
        ? 'Dừng lại, chưa ký được'
        : 'Dừng lại, chưa nhận cọc được'
      : isHomestay
        ? 'Đủ điều kiện đi tiếp'
        : 'Được nhận cọc') +
    '</b>' +
    a
      .map(function (x) {
        return (
          '<div class="row" style="gap:8px;align-items:flex-start;font-size:14px;line-height:1.4"><span style="flex:none">' +
          (x.ok ? PASS_ICON : FAIL_ICON) +
          '</span><span><b>' +
          escapeHtml(x.text) +
          '</b>' +
          (x.hint ? '<br>' + escapeHtml(x.hint) : '') +
          '</span></div>'
        );
      })
      .join('') +
    (needsPlanningAnswer(book.findHome(draft.homeId))
      ? '<button class="btn w" data-act="planningClear">Tôi đã hỏi, không vướng quy hoạch</button>'
      : '') +
    (belowFloor
      ? isWaitingForPrice(c.id, draft.homeId, belowFloor.priceToApprove)
        ? '<div class="sub"><b>Đã gửi, chờ chủ công ty duyệt.</b></div>'
        : '<button class="btn w" data-act="askPrice">Chủ nhà đồng ý, gửi chủ công ty duyệt</button>'
      : '') +
    (!failed.length && !isHomestay ? '<div class="sub">Nhớ: dùng mẫu cọc công ty, tiền cọc vào đúng nơi.</div>' : '') +
    '</div>'
  );
}

document.addEventListener('input', function (e) {
  var k = document.getElementById('deposit-checks');
  if (e.target.id !== 'offer-input' || !k || !state.log) return;
  state.log.offer = e.target.value;
  var customer = book.findCustomer(state.log.id);
  if (customer) k.innerHTML = depositCheckBox(customer, state.log);
});

/* When to call again: three quick choices, or any day and hour. */
var CALLBACK_CHOICES = [
  [1, 'Ngày mai'],
  [3, '3 ngày nữa'],
  [7, '1 tuần nữa'],
];
function callbackMoment(days) {
  var day = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + days);
  return book.visits.dayText(day) + 'T09:00';
}
function callbackBlock(draft, customer) {
  var isNeeded = draft.miss || missingCallDate(customer, { ...draft, callbackAt: '' });
  return (
    '<div id="callback-block" class="lbl">Hẹn gọi lại' +
    (isNeeded ? ' (bắt buộc)' : ' (nếu có)') +
    '</div><div class="pills" role="group">' +
    CALLBACK_CHOICES.map(function (choice) {
      var moment = callbackMoment(choice[0]),
        isOn = draft.callbackAt === moment;
      return (
        '<button data-callback="' + moment + '" aria-pressed="' + isOn + '" class="' + (isOn ? 'on' : '') + '">' + choice[1] + '</button>'
      );
    }).join('') +
    '</div><input id="callback-input" type="datetime-local" class="inp" aria-label="Chọn ngày và giờ gọi lại" value="' +
    escapeHtml(draft.callbackAt || '') +
    '" style="height:48px">'
  );
}

function careLogSheet() {
  var draft = state.log,
    c = CUSTOMERS.filter(function (x) {
      return x.id === draft.id;
    })[0];
  var o = '<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Ghi lần chăm"><div class="grab"></div>';
  o +=
    '<div class="row" style="justify-content:space-between"><b style="font-size:18px">Ghi lần chăm</b><button data-act="close" style="min-height:44px;padding:0 6px;font-weight:600;color:#5E6573">Huỷ</button></div>';
  var picker =
    '<div class="pills">' +
    CUSTOMERS.filter(function (x) {
      return x.carer === CURRENT_AGENT;
    })
      .map(function (x) {
        return '<button data-pick="' + x.id + '" class="' + (x.id === draft.id ? 'on' : '') + '">' + escapeHtml(x.name) + '</button>';
      })
      .join('') +
    '</div>';
  if (!c) return o + '<div class="lbl">Ghi cho khách nào?</div>' + picker + '</div></div>';
  o +=
    '<div class="card" style="padding:10px 14px;border:2px solid #C9A54A"><span class="sub">Đang ghi cho</span><b style="display:block;font-size:18px">' +
    escapeHtml(c.name) +
    '</b></div>' +
    (draft.showMore ? '<div class="lbl">Đổi khách khác?</div>' + picker : '');
  o +=
    '<div class="lbl">Liên lạc qua</div><div class="seg">' +
    ['Gọi', 'Zalo', 'Gặp']
      .map(function (k) {
        return (
          '<button data-channel="' +
          k +
          '" class="' +
          (draft.channel === k ? 'on' : '') +
          '" style="display:inline-flex;align-items:center;justify-content:center;gap:6px"><span style="display:inline-flex;background:#fff;border-radius:8px;padding:3px">' +
          channelIcon(k, 18) +
          '</span>' +
          k +
          '</button>'
        );
      })
      .join('') +
    '</div>';
  o +=
    '<button data-act="miss" class="btn ' +
    (draft.miss ? 'y' : 'w') +
    '" style="min-height:46px">' +
    channelIcon('Gọi', 18) +
    (draft.miss ? ' Khách không nghe máy ✓' : ' Khách không nghe máy') +
    '</button>';
  var callback = callbackBlock(draft, c);
  if (draft.miss) {
    o +=
      callback +
      '<div class="sub" style="text-align:center">Sổ ghi: gọi, khách không nghe máy. Khách vẫn tính là chưa gọi được. Tới giờ hẹn, sổ nhắc bạn.</div><button class="btn y" data-act="save">Lưu vào sổ</button></div></div>';
    return o;
  }
  var more = '';
  more += draft.showGuess
    ? '<div class="lbl">Bạn đoán khách sẽ nói gì?</div><input id="guess" placeholder="Ví dụ: Khách sẽ chê giá" style="height:44px;border-radius:12px;border:1px solid var(--line);padding:0 12px;background:#fff" value="' +
      escapeHtml(draft.guess) +
      '">'
    : '<button data-act="guess" style="align-self:flex-start;padding:0;min-height:44px;font-size:14px;text-align:left;font-weight:700;color:#8A6D1F">Đoán trước khách sẽ nói gì (không bắt buộc)</button>';
  o +=
    '<div class="row" style="justify-content:space-between"><div class="lbl">Một câu khách nói</div><button data-act="mic" aria-pressed="' +
    isListening() +
    '" class="' +
    (isListening() ? 'listening' : '') +
    '" style="min-height:44px;padding:0 12px;border-radius:999px;background:#fff;border:1px solid var(--line);font-size:13px;font-weight:700;display:flex;align-items:center;gap:6px"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg><span>' +
    (isListening() ? 'Đang nghe. Bấm để dừng' : 'Nói, khỏi gõ') +
    '</span></button></div><div class="lb">Khi nói, Google hoặc Apple đổi giọng ra chữ. Đừng đọc tên và số điện thoại khách.</div><textarea id="said" placeholder="Ghi đúng câu khách nói. Ví dụ: Vợ anh muốn xem căn thật trước">' +
    escapeHtml(draft.said) +
    '</textarea>';
  more +=
    '<div class="lbl">Khách vui hay lo?</div><div id="moods" class="row" style="gap:12px">' +
    [1, 2, 3]
      .map(function (m) {
        return (
          '<button data-mood="' +
          m +
          '" class="face ' +
          (draft.mood === m ? 'on' : '') +
          '" aria-label="' +
          MOODS[m] +
          '">' +
          moodFace(m, 26) +
          '</button><span class="sub" style="margin-left:-6px">' +
          MOODS[m] +
          '</span>'
        );
      })
      .join('') +
    '</div>';
  var avail =
    stageOf(c) < 5
      ? c.line === 'MB'
        ? ['appointment', 'viewed', 'deposit', 'loan', 'signed']
        : ['appointment', 'viewed', 'deposit', 'signed']
      : ['handover', 'referral'];
  o +=
    '<div class="lbl">Kết quả: có gì mới?</div><div class="pills">' +
    avail
      .map(function (s) {
        return (
          '<button data-signal="' +
          s +
          '" class="' +
          (draft.signals.indexOf(s) >= 0 ? 'on' : '') +
          '">' +
          book.signalName(c, s) +
          '</button>'
        );
      })
      .join('') +
    '</div>';
  var asksTwoQuestions = /^Hỏi 2 câu/.test(nextTask(c).text),
    questions = '';
  if (!c.loan && stageOf(c) < 5)
    questions +=
      '<div class="row" style="gap:8px"><input id="when" placeholder="' +
      (c.line === 'HS' ? 'Khi nào giao nhà?' : 'Cần nhà khi nào?') +
      '" style="flex:1;height:44px;border-radius:12px;border:1px solid var(--line);padding:0 12px;min-width:0" value="' +
      escapeHtml(draft.when) +
      '"><input id="loan" placeholder="' +
      (c.line === 'MB' ? 'Có cần vay không?' : c.line === 'HS' ? 'Muốn giá mấy một đêm?' : 'Trả được bao nhiêu?') +
      '" style="flex:1;height:44px;border-radius:12px;border:1px solid var(--line);padding:0 12px;min-width:0" value="' +
      escapeHtml(draft.loan) +
      '"></div>';
  if (asksTwoQuestions) o += questions;
  else more += questions;
  var isClosing = draft.signals.indexOf('deposit') >= 0 || draft.signals.indexOf('signed') >= 0,
    isHomestay = c.line === 'HS';
  if (draft.signals.indexOf('appointment') >= 0 || draft.signals.indexOf('viewed') >= 0 || isClosing) {
    var HOMES_AT_FIRST = 5;
    // The homes that suit this customer stand first, in the same order as on the customer's page.
    var suited = (homesFor(c)?.homes ?? []).map(({ home }) => home.id);
    var placeOf = (home) => (suited.includes(home.id) ? suited.indexOf(home.id) : suited.length);
    var cs = book.HOMES.filter(function (x) {
      return (
        x.line === c.line &&
        (x.id === draft.homeId ||
          (x.step >= 2 &&
            x.step < 4 &&
            (!isHomestay || !book.customersOfHome(x.id).length) &&
            // Who owns the homestay of another agent is not in this part of the book, so it is not offered as free.
            (!isHomestay || !book.scope.isOwnOnly || x.agent === CURRENT_AGENT)))
      );
    }).sort(function (a, b) {
      return (
        (b.id === draft.homeId) - (a.id === draft.homeId) ||
        !!book.depositHolder(a.id, c.id) - !!book.depositHolder(b.id, c.id) ||
        placeOf(a) - placeOf(b) ||
        (b.agent === CURRENT_AGENT) - (a.agent === CURRENT_AGENT)
      );
    });
    var hiddenHomes = draft.showAllHomes ? 0 : cs.length - HOMES_AT_FIRST;
    if (hiddenHomes > 0) cs = cs.slice(0, HOMES_AT_FIRST);
    o +=
      '<div class="lbl">' +
      (isHomestay ? 'Nhà nào của chủ nhà?' : 'Căn nào?') +
      '</div><div class="pills">' +
      cs
        .map(function (x) {
          return (
            '<button data-log-home="' +
            x.id +
            '" class="' +
            (draft.homeId === x.id ? 'on' : '') +
            '">' +
            escapeHtml(x.name) +
            ' (' +
            x.id +
            ')' +
            (!isHomestay && book.depositHolder(x.id, c.id)
              ? ' · <span style="color:' + (draft.homeId === x.id ? 'inherit' : '#B42318') + '">đã có người cọc</span>'
              : '') +
            '</button>'
          );
        })
        .join('') +
      (hiddenHomes > 0 ? '<button data-act="allHomes">Xem thêm ' + hiddenHomes + ' căn</button>' : '') +
      '</div><button class="btn w" data-act="addHomeFromLog">' +
      icon('plus', 18) +
      'Căn mới, ghi ngay tại nhà</button>' +
      (isHomestay
        ? ''
        : '<label class="lbl" for="offer-input">Khách trả giá (nếu có)</label><input id="offer-input" class="inp" placeholder="' +
          (c.line === 'CT' ? 'Ví dụ: chị trả 8 triệu' : 'Ví dụ: anh trả 3,3 tỷ') +
          '" value="' +
          escapeHtml(draft.offer || '') +
          '">') +
      (isClosing ? '<div id="deposit-checks">' + depositCheckBox(c, draft) + '</div>' : '');
  }
  // A home for sale or for rent has one place for the price: "Khách trả giá" above, checked against the floor price.
  if (!c.price && isClosing && isHomestay)
    o +=
      '<label class="lbl" for="price-input">Tiền khách trả một kỳ ở (triệu)</label><input id="price-input" class="inp" placeholder="Ví dụ: 8 triệu" value="' +
      escapeHtml(draft.price || '') +
      '">';
  if (draft.signals.indexOf('viewed') >= 0 && !isHomestay) {
    more +=
      '<div class="lbl">Khách thấy đi xem dễ không?</div><div class="seg">' +
      [1, 2, 3, 4, 5]
        .map(function (n) {
          return '<button data-ease="' + n + '" class="' + (draft.ces === n ? 'on' : '') + '">' + n + '</button>';
        })
        .join('') +
      '</div><div class="row sub" style="justify-content:space-between;margin-top:-6px"><span>Rất khó</span><span>Rất dễ</span></div>';
  }
  o += callback;
  o += draft.showMore
    ? more
    : '<button data-act="logMore" class="link-button" aria-expanded="false">Ghi thêm: khách vui hay lo, đoán trước, đổi khách</button>';
  o +=
    '<div class="sub" style="text-align:center">Lần chăm này ghi tên <b>' +
    escapeHtml(c.carer) +
    '</b>, có ngày giờ.</div><button class="btn y" data-act="save">Lưu vào sổ</button></div></div>';
  return o;
}
export { careLogSheet };
