import { TODAY } from './clock.js';
import { commissionSplit } from './commission.js';
import { findHome } from './homes.js';
import { findUnanswered, isFromCustomer } from './messages.js';
import { isMortgageClear, openPapers } from './papers.js';
import { PHONE_VIEWS, BUSINESS_LINES, CUSTOMERS, MOVED_CUSTOMERS, SCOPE, STAFF_BY_NAME } from './records.js';
import { SIGNAL_STAGE } from './steps.js';
import { careStateOf, isTalkChannel, stopEntryOf } from './stopped.js';
import { formatPriceNumber, isAtLeast, readPrice, readSavedPrice } from '../price.js';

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
  return isTalkChannel(h.channel) && !h.miss;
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
  if (careStateOf(c) !== 'active') return ['Đã thôi chăm', 'cold'];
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
  if (careStateOf(c) !== 'active') return { text: 'Đã thôi chăm', why: (stopEntryOf(c) || {}).note || 'Chủ công ty đã đồng ý' };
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
  if (c.line === 'HS' && st === 5) return { text: 'Sửa soạn nhà, đăng trang đặt phòng', why: 'Đã ký giao quản lý' };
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
  return stageOf(c) < 5 && careStateOf(c) === 'active';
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

/* Also after signing: the papers, the keys and a homestay still need somebody. */
function needsNewAgent(c) {
  return !!(STAFF_BY_NAME[c.carer] && STAFF_BY_NAME[c.carer].leftOn) && careStateOf(c) !== 'closed';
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
function depositHolder(id, exceptId) {
  return (
    CUSTOMERS.concat(MOVED_CUSTOMERS).filter(function (c) {
      return c.homeId === id && c.id !== exceptId && stageOf(c) >= 4;
    })[0] || null
  );
}

/* The owner of the company said yes to a price below the floor. It is one line in the history of the home, so it is saved with the home
   and needs no new cell. It counts for this customer only, at that price or higher. */
function approvePrice(home, customerId, price) {
  home.history.push({ date: TODAY, who: 'Chủ công ty', text: 'Duyệt giá ' + formatPriceNumber(price) + ' cho ' + customerId });
}

function isPriceApproved(home, customerId, price) {
  return (home.history || []).some(function (line) {
    var approved = line.who === 'Chủ công ty' && /^Duyệt giá ([\d,]+) cho (\S+)$/.exec(line.text);
    return Boolean(approved) && approved[2] === customerId && isAtLeast(price, +approved[1].replace(',', '.'), home.line);
  });
}

/* What a home is offered at, in the unit of the floor price. */
function askingPriceOf(home) {
  return readSavedPrice(home.line === 'MB' ? home.ownerPrice : home.rent, home.line) || (home.price || 0) * (home.line === 'MB' ? 1 : 1000);
}

/* The price of a deposit when the agent typed none. A price the home owner said yes to comes before the asking price.
   0 while an offer still waits for an answer: then nobody knows the price yet. */
function settledPrice(c, home) {
  if (c.homeId === home.id) {
    if (c.agreedPrice) return c.agreedPrice;
    if (c.offerState === 'Chủ nhà đồng ý') return readSavedPrice(c.offerPrice, home.line);
    if (c.offerState === 'Chờ chủ nhà' || c.offerState === 'Chủ nhà trả giá khác') return 0;
  }
  return askingPriceOf(home);
}

/* One price against the floor of one home, for one customer. Every screen that takes a price asks here.
   priceToApprove: only the owner of the company can let this price through. */
function checkPrice(c, home, price) {
  var unit = home.line === 'MB' ? ' tỷ' : ' triệu/tháng',
    askingPrice = askingPriceOf(home),
    floorPrice = readSavedPrice(home.floorPrice, home.line) || askingPrice,
    priceText = formatPriceNumber(price || 0) + unit,
    floorText = formatPriceNumber(floorPrice) + unit;
  if (!price || (askingPrice && price > askingPrice * 3))
    return {
      kind: 'priceText',
      ok: false,
      text: 'Chưa đọc được giá khách trả',
      hint: 'Ghi số, ví dụ ' + (home.line === 'MB' ? '3,3 tỷ' : '8 triệu') + '.',
    };
  if (!(floorPrice > 0)) return { kind: 'floorPrice', ok: false, text: 'Căn chưa ghi giá sàn', hint: 'Hỏi chủ nhà giá thấp nhất.' };
  if (isAtLeast(price, floorPrice, home.line))
    return { ok: true, text: 'Giá ' + priceText + ', không dưới giá sàn ' + floorText, value: price };
  if (isPriceApproved(home, c.id, price))
    return { ok: true, text: 'Giá ' + priceText + ' dưới giá sàn, chủ công ty đã duyệt', value: price, isApproved: true };
  return {
    kind: 'floorPrice',
    ok: false,
    text: 'Giá ' + priceText + ' thấp hơn giá sàn ' + floorText,
    hint: (home.agent || 'Sale phụ trách căn') + ' gọi chủ nhà hỏi trước, rồi gửi chủ công ty duyệt.',
    priceToApprove: price,
    priceText: priceText,
    floorText: 'Giá sàn ' + floorText + '.',
  };
}

/* The customer reads "Chưa nên đặt cọc" while a paper is open, so the agent is stopped by the same papers. */
function checkPapers(home) {
  var open = openPapers(home),
    problems = open.filter(function (paper) {
      return paper.isProblem;
    }),
    names = (problems.length ? problems : open)
      .map(function (paper) {
        return paper.name.toLowerCase();
      })
      .join(', ');
  if (!open.length) return null;
  return {
    kind: 'papers',
    ok: false,
    text: problems.length ? 'Căn đang vướng ' + names : 'Còn chờ giấy: ' + names,
    hint:
      'Khách cũng đang đọc là chưa nên đặt cọc. ' +
      (problems.length ? 'Gỡ xong mới nhận cọc.' : 'Có kết quả thì ' + (home.agent || 'sale phụ trách căn') + ' ghi vào căn nhà.'),
  };
}

/* The three checks before a deposit. offer = what the customer pays, as typed by the agent */
function depositChecks(c, id, offer) {
  var x = findHome(id);
  if (!x.id) return [{ ok: false, text: 'Chọn căn trước', hint: 'Chưa biết khách chọn căn nào.' }];
  var isHomestay = x.line === 'HS',
    g = depositHolder(id, c.id),
    o = [],
    freeText = isHomestay
      ? 'Nhà này đã có chủ khác trong sổ'
      : // The deposits of other agents are not in this part of the book. The server knows them all, and refuses a second one.
        SCOPE.isOwnOnly
        ? 'Bạn chưa thấy ai cọc. Bấm lưu thì sổ kiểm lại'
        : 'Căn chưa có ai cọc';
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
        : (!isHomestay && checkPapers(x)) || { ok: true, text: 'Giấy tờ đã kiểm' },
  );
  if (!isHomestay) {
    var offerText = String(offer || '').trim(),
      price = offerText ? readPrice(offerText, x.line) : settledPrice(c, x);
    o.push(
      price || offerText || !askingPriceOf(x)
        ? checkPrice(c, x, price)
        : {
            kind: 'priceText',
            ok: false,
            text: 'Khách và chủ nhà chưa chốt giá',
            hint: 'Ghi giá hai bên đã đồng ý vào ô "Khách trả giá".',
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
  if (c.homeId) {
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
      '. Lịch sử giữ nguyên. ' +
      (stageOf(c) >= 5
        ? c.line === 'HS'
          ? 'Hoa hồng tính theo tháng, ai ghi báo cáo tháng nào hưởng tháng đó.'
          : 'Hoa hồng giữ như lúc ký.'
        : 'Bán được thì người bán nhận một nửa phần của sale, các sale trước nhận nửa còn lại.'),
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
  checkPrice,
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
  findCustomer,
  totalPrice,
  contactCount,
  justReceived,
  blockerOf,
  viewPhone,
};
