import { TODAY } from './clock.js';
import { signalDate, stageOf } from './customers.js';
import { COMMISSION_RATES, COMMISSION_UNITS, COMMISSION_CONFIRMED, CUSTOMERS, MOVED_CUSTOMERS } from './records.js';

/* The rate a signed customer keeps. It is written once into the history, so a later change of the rate never changes money already earned. */
var LOCKED_RATE_NOTE = 'Mức hoa hồng khi ký: ';

function lockedRate(c) {
  for (var i = 0; i < (c.hist || []).length; i++) {
    var note = c.hist[i].note || '';
    if (note.indexOf(LOCKED_RATE_NOTE) === 0) {
      var rate = parseFloat(note.slice(LOCKED_RATE_NOTE.length).replace(',', '.'));
      if (rate >= 0) return rate;
    }
  }
  return null;
}

function rateOf(c) {
  var locked = lockedRate(c);
  if (locked != null) return locked;
  return COMMISSION_RATES[c.line] != null ? COMMISSION_RATES[c.line] : COMMISSION_RATES.MB;
}

function rateText(line, rate) {
  return String(rate).replace('.', ',') + COMMISSION_UNITS[line];
}

/* Writes today's rate into the history of a customer who signed, once. Returns true when something was written. */
function lockRate(c) {
  if (stageOf(c) < 5 || lockedRate(c) != null) return false;
  c.hist.push({
    date: TODAY,
    who: 'Hệ thống',
    channel: 'Tự động',
    said: '',
    mood: 0,
    signals: [],
    note: LOCKED_RATE_NOTE + rateText(c.line, rateOf(c)),
  });
  return true;
}

/* Before the owner changes a rate, every customer of that line who already signed keeps the old one. */
function lockSignedRates(line) {
  return CUSTOMERS.filter(function (c) {
    return c.line === line && lockRate(c);
  }).length;
}

function baseCommission(c) {
  var g = c.price || 0,
    rate = rateOf(c);
  return c.line === 'CT' ? g * rate : (g * rate) / 100;
}

function commissionText(m) {
  return rateText(m, COMMISSION_RATES[m]);
}

function commissionNote() {
  var open = ['MB', 'CT', 'HS'].filter(function (m) {
    return !COMMISSION_CONFIRMED[m];
  });
  return open.length ? 'Công ty chưa chốt mức ' + open.map(commissionText).join(', ') : 'Mức do chủ công ty chốt';
}

/* A customer who moved from one agent to another: the agent who cares for them when the home is sold takes half of the agents' share,
   and the earlier agents share the other half (meeting of 22/12, kept by the company owner in her mail of 28/12).
   A customer who never moved: the agent takes all of it. A split written at signing stays as it was. */
function commissionSplit(c) {
  if (c.finalSplit) return c.finalSplit;
  var split = {},
    earlierAgents = (c.previousAgents || []).filter(function (name, index, all) {
      return name !== c.carer && all.indexOf(name) === index;
    });
  if (!earlierAgents.length) {
    split[c.carer] = 1;
    return split;
  }
  split[c.carer] = 0.5;
  earlierAgents.forEach(function (name) {
    split[name] = 0.5 / earlierAgents.length;
  });
  return split;
}

function commissionOf(c, name) {
  return baseCommission(c) * (commissionSplit(c)[name] || 0);
}

/* Commission is paid only after the company sold the home and received all of the money.
   Until then every amount is an estimate ("tạm tính"). The book has no place yet to write that the money came in,
   so for now every amount on the screens is an estimate and the last two steps stay open. */
var MONEY_STEPS = ['Đã cọc', 'Đã ký', 'Công ty nhận đủ tiền', 'Đã chi cho sale'];

function moneyStepOf(c) {
  return stageOf(c) >= 5 ? 1 : stageOf(c) === 4 ? 0 : -1;
}

function commissionList(name, since, until) {
  return CUSTOMERS.concat(MOVED_CUSTOMERS)
    .filter(function (c) {
      var d = signalDate(c, 'signed');
      return d && d >= since && (!until || d < until) && commissionSplit(c)[name];
    })
    .map(function (c) {
      return { customer: c, share: commissionSplit(c)[name], amount: commissionOf(c, name), date: signalDate(c, 'signed') };
    })
    .sort(function (a, b) {
      return b.date - a.date;
    });
}

/* Money is kept in billions of dong. Under a million it is written in dong, so a small homestay share is never doubled by rounding. */
function formatMoney(billions) {
  if (!billions) return '0 đồng';
  if (billions >= 1) return billions.toLocaleString('vi-VN', { maximumFractionDigits: 3 }) + ' tỷ';
  var millions = billions * 1000;
  if (millions >= 1) return (Math.round(millions * 100) / 100).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' triệu';
  return (Math.round(billions * 1e6) * 1000).toLocaleString('vi-VN') + ' đồng';
}
export {
  commissionSplit,
  commissionOf,
  baseCommission,
  commissionNote,
  commissionText,
  commissionList,
  formatMoney,
  lockedRate,
  lockRate,
  lockSignedRates,
  MONEY_STEPS,
  moneyStepOf,
};
