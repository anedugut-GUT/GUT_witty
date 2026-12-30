import { TODAY } from './clock.js';
import { commissionSplit } from './commission.js';
import { findHome } from './homes.js';
import { findUnanswered, isFromCustomer } from './messages.js';
import { PHONE_VIEWS, BUSINESS_LINES, CUSTOMERS, STAFF_BY_NAME } from './records.js';
import { SIGNAL_STAGE } from './steps.js';

/* Everything about a customer is worked out from the care history. Nothing is stored twice. */
function daysBetween(a, b) {
  return Math.round((b - a) / 864e5);
}

function hasSignal(c, s) {
  return c.hist.some(function (h) {
    return h.signals.indexOf(s) >= 0;
  });
}

/* A call the customer did not pick up is work done, but nobody talked. It never counts as getting in touch. */
function isReached(h) {
  return h.channel !== 'Tự động' && h.channel !== 'Bàn giao' && !h.miss;
}

function stageOf(c) {
  var st = 0;
  c.hist.forEach(function (h) {
    if (isReached(h)) st = Math.max(st, 1);
    h.signals.forEach(function (s) {
      if (SIGNAL_STAGE[s] != null) st = Math.max(st, SIGNAL_STAGE[s]);
    });
  });
  return st;
}

function lastContact(c) {
  var l = null;
  c.hist.forEach(function (h) {
    if (isReached(h)) l = h.date;
  });
  return l;
}

function warmth(c) {
  var st = stageOf(c),
    isHomestay = c.line === 'HS';
  var isRental = c.line === 'CT';
  if (st >= 6) return [isHomestay ? 'Đã nhận quản lý' : isRental ? 'Đang ở' : 'Đã nhận nhà', 'done'];
  if (st === 5) return [isHomestay ? 'Đã ký' : isRental ? 'Đã ký hợp đồng' : 'Đã ký công chứng', 'done'];
  if (st === 4) return [isHomestay ? 'Đã đồng ý' : isRental ? 'Đã giữ chỗ' : 'Đã cọc', 'hot'];
  var last = lastContact(c);
  if (!last) return ['Chưa gọi', 'cold'];
  var p =
    (hasSignal(c, 'loan') ? 1 : 0) +
    (hasSignal(c, 'appointment') ? 1 : 0) +
    (hasSignal(c, 'viewed') ? 1 : 0) +
    (hasSignal(c, 'deposit') ? 2 : 0);
  if (daysBetween(last, TODAY) > 60) return ['Im lâu', 'cold'];
  if (daysBetween(last, TODAY) > callbackLimit(c)) return [daysBetween(last, TODAY) + ' ngày chưa gọi', 'cold'];
  return p >= 2
    ? [isHomestay ? 'Sắp ký' : c.line === 'CT' ? 'Sắp thuê' : 'Sắp mua', 'hot']
    : p === 1
      ? ['Quan tâm', 'warm']
      : ['Mới quen', 'cold'];
}

/* A message in the talk is a question to answer, not a sign of what holds the customer back. */
function lastSaid(c) {
  for (var i = c.hist.length - 1; i >= 0; i--) if (c.hist[i].said && !isFromCustomer(c.hist[i])) return c.hist[i];
  return null;
}

/* What is holding the customer back: forgotten by us, not ready yet, or stuck on something */
var STUCK_WORDS = /(tiền|vay|không đủ|chưa đủ|vợ chưa|chồng chưa|không biết|xa quá|bận|giấy tờ|pháp lý)/i,
  NOT_READY_WORDS = /(năm sau|chưa vội|tìm hiểu|chưa cần|để xem|tham khảo|chưa có nhu cầu)/i;

function blockerOf(c) {
  var st = stageOf(c);
  if (st >= 4) return null;
  var last = lastContact(c);
  if (!last) {
    var h = daysBetween(c.hist[0].date, TODAY) * 24;
    return h >= 24 ? { kind: 'forgotten', text: 'Chưa ai gọi lại', detail: 'Quá ' + h + ' giờ chưa ai gọi' } : null;
  }
  if (daysBetween(last, TODAY) > callbackLimit(c))
    return { kind: 'forgotten', text: 'Chưa ai gọi lại', detail: 'Im ' + daysBetween(last, TODAY) + ' ngày, chưa ai hỏi lại' };
  var lastQuote = lastSaid(c);
  if (!lastQuote) return null;
  if (NOT_READY_WORDS.test(lastQuote.said)) return { kind: 'notReady', text: 'Chưa muốn', detail: '“' + lastQuote.said + '”' };
  if (lastQuote.mood === 1 || (STUCK_WORDS.test(lastQuote.said) && lastQuote.mood !== 3))
    return { kind: 'stuck', text: 'Đang kẹt', detail: '“' + lastQuote.said + '”' };
  return null;
}

function contactCount(c) {
  return c.hist.filter(isReached).length;
}

/* True when a person of the company got in touch after the last press on the link. */
function hasContactAfterPress(c) {
  const lastPress = c.hist.findLastIndex((h) => /^(Khách|Chủ nhà) tự bấm: /.test(h.note || ''));
  return c.hist.slice(lastPress + 1).some(isReached);
}

/* What the customer or the home owner did on their own link, when it needs an answer. A call that is already promised comes first. */
function taskAfterPress(c) {
  if (c.offerState === 'Chờ chủ nhà')
    return { text: 'Hỏi chủ nhà về mức khách trả', why: 'Khách vừa trả giá trên màn của họ', urgent: true };
  if (hasContactAfterPress(c)) return null;
  if (c.viewingState === 'Chủ nhà bận')
    return { text: 'Xem khách đã chọn giờ khác chưa', why: 'Chủ nhà vừa báo bận giờ đã hẹn', urgent: true };
  if (c.opinion === 'Muốn lấy căn này') return { text: 'Chốt giá với khách', why: 'Khách bấm là muốn lấy căn này', urgent: true };
  return null;
}

/* The customer asked on their own screen to be left alone. The server writes this into the channel they agreed to. */
var NO_CONTACT = 'Không liên hệ';
function wantsNoContact(c) {
  return !!c.consent && c.consent.channel === NO_CONTACT;
}
function askedToDelete(c) {
  return c.hist.some(function (h) {
    return /tự bấm: xin xóa thông tin/.test(h.note || '');
  });
}

function nextTask(c) {
  if (askedToDelete(c)) return { text: 'Báo chủ công ty: khách xin xóa thông tin', why: 'Khách tự bấm trên màn của họ', urgent: true };
  if (wantsNoContact(c)) return { text: 'Đừng gọi, đừng nhắn', why: 'Khách xin ngừng liên hệ. Chờ khách tự bấm' };
  const unanswered = findUnanswered(c, isReached);
  if (unanswered) return { text: 'Nhắn lại khách', why: `Khách vừa hỏi: “${unanswered}”`, urgent: true };
  if (c.callbackAt && stageOf(c) < 5) {
    var lastEntry = c.hist[c.hist.length - 1] || {};
    return {
      text: 'Gọi lại lúc ' + formatCallback(c.callbackAt),
      why: lastEntry.miss ? 'Lần trước khách không nghe máy' : 'Đã hẹn với khách',
      urgent: true,
    };
  }
  var st = stageOf(c),
    last = lastContact(c);
  if (!last) {
    var h = daysBetween(c.hist[0].date, TODAY) * 24;
    return { text: 'Gọi lần đầu ngay', why: h >= 24 ? 'Đã ' + h + ' giờ chưa ai gọi' : 'Gọi trong 24 giờ', urgent: h >= 24 };
  }
  if (st === 4 && quietDays(c) > callbackLimit(c))
    return {
      text: 'Gọi ngay: ' + (c.line === 'HS' ? 'chủ nhà đã đồng ý' : 'khách đã cọc') + ', ' + quietDays(c) + ' ngày chưa gọi',
      why: 'Quá ' + (quietDays(c) - callbackLimit(c)) + ' ngày so với hẹn gọi lại',
      urgent: true,
      afterDeposit: true,
    };
  var pressed = st < 4 && taskAfterPress(c);
  if (pressed) return pressed;
  if (c.line === 'HS' && st === 6) return { text: 'Hỏi thăm chủ nhà', why: 'Công ty đang quản lý nhà' };
  if (c.line === 'HS' && st === 5) return { text: 'Hỏi chủ công ty việc làm mỗi tháng', why: 'Đã ký. Việc sau khi ký chưa chốt' };
  if (c.line === 'HS' && st === 4) return { text: 'Nhắc giấy tờ và ngày ký', why: 'Chủ nhà đã đồng ý' };
  if (st >= 7) return { text: 'Cảm ơn khách đã giới thiệu', why: 'Giữ quan hệ lâu dài' };
  if (st === 6) return { text: 'Hỏi thăm, xin giới thiệu', why: 'Khách đã ở ổn' };
  if (st === 5) return { text: 'Hẹn ngày nhận nhà', why: 'Đã ký' };
  if (st === 4) return { text: 'Nhắc giấy tờ và ngày ký', why: 'Đã cọc' };
  if (daysBetween(last, TODAY) > callbackLimit(c))
    return { text: 'Nhắn hỏi thăm, khoan chào bán', why: 'Khách im lặng ' + daysBetween(last, TODAY) + ' ngày', urgent: true };
  var v = blockerOf(c);
  if (v && v.kind === 'notReady')
    return {
      text: contactCount(c) >= 5 ? 'Chuyển sang hỏi thăm mỗi tháng' : 'Gửi thông tin nhẹ, đừng ép',
      why: 'Khách chưa vội: ' + v.detail,
    };
  if (v && v.kind === 'stuck') {
    var tx = /tiền|vay|đủ/i.test(v.detail)
      ? c.line === 'CT'
        ? 'Tìm căn vừa túi tiền khách'
        : 'Nối khách với tư vấn vay ngân hàng'
      : /vợ|chồng/i.test(v.detail)
        ? 'Hẹn cả hai vợ chồng cùng xem'
        : /biết|xa/i.test(v.detail)
          ? 'Gửi video, ảnh căn thật'
          : 'Gỡ đúng chỗ khó của khách';
    return { text: tx, why: 'Khách vướng: ' + v.detail };
  }
  if (c.line === 'HS')
    return !c.when || !c.loan
      ? { text: 'Hỏi 2 câu: khi nào giao nhà, muốn giá mấy một đêm', why: 'Hỏi trước khi đi khảo sát' }
      : !hasSignal(c, 'appointment')
        ? { text: 'Hẹn khảo sát nhà', why: 'Đã biết chủ nhà muốn gì' }
        : { text: 'Gửi chủ nhà điều kiện quản lý', why: 'Sau lần khảo sát' };
  if (!c.when || !c.loan)
    return {
      text: c.line === 'MB' ? 'Hỏi 2 câu: cần nhà khi nào, có cần vay không' : 'Hỏi 2 câu: cần nhà khi nào, trả được bao nhiêu',
      why: 'Hỏi trước khi dẫn đi xem',
    };
  if (!hasSignal(c, 'appointment')) return { text: 'Hẹn đi xem nhà', why: 'Đã biết nhu cầu' };
  return { text: 'Hẹn xem lần hai', why: 'Sau lần xem đầu' };
}

/* Smaller comes first. A customer who already put down money and waits for a call is never below anyone else. */
function priority(c) {
  var n = nextTask(c),
    warmthLevel = warmth(c)[1];
  if (n.afterDeposit) return -10 - quietDays(c) / 100;
  return (n.urgent ? 0 : 10) + (warmthLevel === 'hot' ? 0 : warmthLevel === 'warm' ? 3 : warmthLevel === 'done' ? 20 : 6);
}

/* Questions the screens ask the book */
function findCustomer(id) {
  return CUSTOMERS.filter(function (c) {
    return c.id === id;
  })[0];
}

function lineOf(id) {
  return (
    BUSINESS_LINES.filter(function (d) {
      return d.id === id;
    })[0] || { id: '', name: 'Chưa chọn mảng', description: '' }
  );
}

function isActive(c) {
  return stageOf(c) < 5;
}

/* A new agent is counted from the day they received the customer, not blamed for the agent before */
function handedOverOn(c) {
  var d = null;
  c.hist.forEach(function (h) {
    if (h.channel === 'Bàn giao') d = h.date;
  });
  return d;
}

function justReceived(c) {
  var g = handedOverOn(c),
    l = lastContact(c);
  return !!g && isActive(c) && (!l || g > l || (+g === +l && c.hist[c.hist.length - 1].channel === 'Bàn giao'));
}

function quietDays(c) {
  var l = lastContact(c) || c.hist[0].date,
    g = handedOverOn(c);
  return daysBetween(g && g > l ? g : l, TODAY);
}

function isOverdue(c) {
  return isActive(c) && !wantsNoContact(c) && (lastContact(c) || handedOverOn(c) ? quietDays(c) > callbackLimit(c) : quietDays(c) >= 1);
}

function needsNewAgent(c) {
  return isActive(c) && !!(STAFF_BY_NAME[c.carer] && STAFF_BY_NAME[c.carer].leftOn);
}

function signalDate(c, s) {
  for (var i = 0; i < c.hist.length; i++) if (c.hist[i].signals.indexOf(s) >= 0) return c.hist[i].date;
  return null;
}

function customersOf(name) {
  return CUSTOMERS.filter(function (c) {
    return c.carer === name;
  });
}

function signedSince(since, list) {
  return (list || CUSTOMERS).filter(function (c) {
    var d = signalDate(c, 'signed');
    return d && d >= since;
  });
}

function totalPrice(list) {
  return list.reduce(function (a, c) {
    return a + (c.price || 0);
  }, 0);
}

/* Days allowed before the next call, by stage */
var CALLBACK_DAYS = [1, 2, 3, 4, 5, 7];

function callbackLimit(c) {
  return CALLBACK_DAYS[Math.min(stageOf(c), 5)];
}

function maskPhone(s) {
  return s.slice(0, 4) + ' *** ' + s.slice(-3);
}

function viewPhone(c, who) {
  PHONE_VIEWS.unshift({ date: TODAY, who: who, customerId: c.id, text: 'Xem số để gọi' });
  return c.phone;
}

/* Safety checks: stop on paper problems, one deposit per home, never below the floor price */
function isMortgageClear(x) {
  return x.line !== 'MB' || /^(Không|Đã giải chấp)$/.test(x.mortgage || '');
}

function depositHolder(id, exceptId) {
  return (
    CUSTOMERS.filter(function (c) {
      return c.homeId === id && c.id !== exceptId && stageOf(c) >= 4;
    })[0] || null
  );
}

/* Reads a typed price in the unit of the floor price: billions for sales, millions a month for rentals. 0 = not readable */
function parsePrice(t, line) {
  var s = String(t || '')
      .toLowerCase()
      .replace(/(\d)[.,](\d{3})[.,](\d{3})(?:[.,](\d{3}))?/g, '$1$2$3$4')
      .replace(/(\d)[.,](\d{3})(?=\D|$)(?!\s*t[yỷ])/g, '$1$2'),
    m;
  if ((m = /(\d+(?:[.,]\d+)?)\s*t[yỷ]\s*(\d+)?/.exec(s))) {
    var a = parseFloat(m[1].replace(',', '.')) + (m[2] ? +m[2] / Math.pow(10, m[2].length) : 0);
    return line === 'MB' ? a : a * 1000;
  }
  if ((m = /(\d+(?:[.,]\d+)?)\s*(?:tri[eệ]u|tr)\s*(\d+)?/.exec(s))) {
    var b = parseFloat(m[1].replace(',', '.')) + (m[2] ? +m[2] / Math.pow(10, m[2].length) : 0);
    return line === 'MB' ? b / 1000 : b;
  }
  if ((m = /(\d+(?:[.,]\d+)?)/.exec(s))) {
    var v = parseFloat(m[1].replace(',', '.'));
    if (line === 'MB') return v >= 1e6 ? v / 1e9 : v >= 100 ? v / 1000 : v;
    return v >= 1e5 ? v / 1e6 : v >= 1000 ? v / 1000 : v;
  }
  return 0;
}

/* The owner of the company said yes to a price below the floor. It is one line in the history of the home, so it is saved with the home
   and needs no new cell. It counts for this customer only, at that price or higher. */
function approvePrice(home, customerId, price) {
  home.history.push({ date: TODAY, who: 'Chủ công ty', text: 'Duyệt giá ' + String(price).replace('.', ',') + ' cho ' + customerId });
}

function isPriceApproved(home, customerId, price) {
  return (home.history || []).some(function (line) {
    var approved = line.who === 'Chủ công ty' && /^Duyệt giá ([\d,]+) cho (\S+)$/.exec(line.text);
    return Boolean(approved) && approved[2] === customerId && price + 1e-9 >= parseFloat(approved[1].replace(',', '.'));
  });
}

/* The three checks before a deposit. offer = what the customer pays, as typed by the agent */
function depositChecks(c, id, offer) {
  var x = findHome(id);
  if (!x.id) return [{ ok: false, text: 'Chọn căn trước', hint: 'Chưa biết khách chọn căn nào.' }];
  var isHomestay = x.line === 'HS',
    g = depositHolder(id, c.id),
    o = [],
    freeText = isHomestay ? 'Nhà này đã có chủ khác trong sổ' : 'Căn chưa có ai cọc';
  o.push(
    g
      ? { kind: 'held', ok: false, text: isHomestay ? freeText : 'Căn này đã có khách khác cọc', hint: 'Chọn căn khác cho khách.' }
      : { ok: true, text: isHomestay ? 'Nhà chưa giao cho ai khác' : freeText },
  );
  o.push(
    !isMortgageClear(x)
      ? {
          kind: 'mortgage',
          ok: false,
          text: x.mortgage === 'Đang thế chấp' ? 'Căn đang thế chấp ngân hàng' : 'Chưa rõ căn có thế chấp không',
          hint: 'Dừng lại, không nhận cọc.',
        }
      : x.step < 2
        ? { kind: 'papers', ok: false, text: 'Giấy tờ chưa kiểm xong', hint: 'Chờ chủ công ty xem bản gốc.' }
        : { ok: true, text: 'Giấy tờ đã kiểm' },
  );
  if (!isHomestay) {
    var unit = x.line === 'MB' ? ' tỷ' : ' triệu/tháng',
      offerText = String(offer || '').trim(),
      askingPrice = (x.line === 'MB' ? +x.ownerPrice : +x.rent) || (x.price || 0) * (x.line === 'MB' ? 1 : 1000),
      v = offerText ? parsePrice(offerText, x.line) : (c.homeId === id && c.agreedPrice) || askingPrice,
      floorPrice = parseFloat(String(x.floorPrice || '').replace(',', '.')) || askingPrice,
      f = function (n) {
        return String(Math.round(n * 1000) / 1000).replace('.', ',') + unit;
      };
    if (!v || (askingPrice && v > askingPrice * 3))
      o.push({
        kind: 'priceText',
        ok: false,
        text: 'Chưa đọc được giá khách trả',
        hint: 'Ghi số, ví dụ ' + (x.line === 'MB' ? '3,3 tỷ' : '8 triệu') + '.',
      });
    else if (!(floorPrice > 0)) o.push({ kind: 'floorPrice', ok: false, text: 'Căn chưa ghi giá sàn', hint: 'Hỏi chủ nhà giá thấp nhất.' });
    else
      o.push(
        v + 1e-9 >= floorPrice
          ? { ok: true, text: 'Giá ' + f(v) + ', không dưới giá sàn ' + f(floorPrice), value: v }
          : isPriceApproved(x, c.id, v)
            ? { ok: true, text: 'Giá ' + f(v) + ' dưới giá sàn, chủ công ty đã duyệt', value: v }
            : {
                kind: 'floorPrice',
                ok: false,
                text: 'Giá ' + f(v) + ' thấp hơn giá sàn ' + f(floorPrice),
                hint: (x.agent || 'Sale phụ trách căn') + ' gọi chủ nhà hỏi trước, rồi gửi chủ công ty duyệt.',
                priceToApprove: v,
                priceText: f(v),
              },
      );
  }
  return o;
}

function handOver(c, to) {
  if (c.carer === to) return;
  if (stageOf(c) >= 5 && !c.finalSplit) c.finalSplit = commissionSplit(c);
  var from = c.carer;
  c.previousAgents = (c.previousAgents || [])
    .filter(function (x) {
      return x !== to;
    })
    .concat(from);
  c.carer = to;
  if (c.homeId && stageOf(c) < 5) {
    var home = findHome(c.homeId);
    if (home.agent === from) {
      home.agent = to;
      home.history.push({ date: TODAY, who: 'Hệ thống', text: from + ' chuyển căn cho ' + to });
    }
  }
  c.hist.push({
    date: TODAY,
    who: 'Hệ thống',
    channel: 'Bàn giao',
    said: '',
    mood: 0,
    signals: [],
    note:
      from +
      ' giao lại cho ' +
      to +
      '. Lịch sử giữ nguyên. Bán được thì người bán nhận một nửa phần của sale, các sale trước nhận nửa còn lại.',
  });
}

function formatCallback(v) {
  var m = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(v || '');
  return m ? m[4] + ':' + m[5] + ' ngày ' + m[3] + '/' + m[2] : '';
}
export {
  CALLBACK_DAYS,
  needsNewAgent,
  depositChecks,
  approvePrice,
  customersOf,
  isActive,
  daysBetween,
  parsePrice,
  lineOf,
  handOver,
  depositHolder,
  callbackLimit,
  hasSignal,
  warmth,
  quietDays,
  signedSince,
  lastSaid,
  lastContact,
  nextTask,
  signalDate,
  priority,
  isOverdue,
  wantsNoContact,
  askedToDelete,
  maskPhone,
  stageOf,
  isMortgageClear,
  findCustomer,
  totalPrice,
  contactCount,
  justReceived,
  blockerOf,
  viewPhone,
};
