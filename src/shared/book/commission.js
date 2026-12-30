import { TODAY } from './clock.js';
import { signalDate, stageOf } from './customers.js';
import {
  AGENT_SHARES,
  AGENT_SHARES_DECIDED,
  COMMISSION_RATES,
  COMMISSION_UNITS,
  COMMISSION_CONFIRMED,
  CUSTOMERS,
  MOVED_CUSTOMERS,
} from './records.js';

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

/* "…, sale nhận 50%" in that same line. Written since the company decides its own part; a line without it follows the share of today. */
function agentShareOf(c) {
  for (var i = 0; i < (c.hist || []).length; i++) {
    var note = c.hist[i].note || '';
    var found = note.indexOf(LOCKED_RATE_NOTE) === 0 && /, sale nhận (\d{1,3}(?:,\d{1,3})?)%$/.exec(note);
    if (found) return parseFloat(found[1].replace(',', '.'));
  }
  return AGENT_SHARES[c.line] != null ? AGENT_SHARES[c.line] : AGENT_SHARES.MB;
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
    note:
      LOCKED_RATE_NOTE +
      rateText(c.line, rateOf(c)) +
      (AGENT_SHARES_DECIDED[c.line] ? ', sale nhận ' + String(agentShareOf(c)).replace('.', ',') + '%' : ''),
  });
  return true;
}

/* Before the owner changes a rate, every customer of that line who already signed keeps the old one. */
function lockSignedRates(line) {
  return CUSTOMERS.filter(function (c) {
    return c.line === line && lockRate(c);
  }).length;
}

/* The whole fee the customer pays to the company. */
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
  if (open.length) return 'Công ty chưa chốt mức ' + open.map(commissionText).join(', ');
  return Object.keys(AGENT_SHARES).every(function (line) {
    return AGENT_SHARES_DECIDED[line];
  })
    ? 'Mức do chủ công ty chốt'
    : 'Phần chia giữa công ty và sale còn là đề xuất';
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
  return agentsPart(c) * (commissionSplit(c)[name] || 0);
}

/* The fee in two parts: what the agents share, and what stays in the company. */
function agentsPart(c) {
  return (baseCommission(c) * agentShareOf(c)) / 100;
}
function companyPart(c) {
  return baseCommission(c) - agentsPart(c);
}

/* What the homes signed since a day bring in: the fee, the part of the agents, and what the company keeps. */
function companyIncome(since) {
  return CUSTOMERS.filter(function (c) {
    var day = signalDate(c, 'signed');
    return c.price && day && day >= since;
  }).reduce(
    function (sum, c) {
      return {
        fee: sum.fee + baseCommission(c),
        agents: sum.agents + agentsPart(c),
        company: sum.company + companyPart(c),
        homes: sum.homes + 1,
      };
    },
    { fee: 0, agents: 0, company: 0, homes: 0 },
  );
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
  agentShareOf,
  agentsPart,
  companyPart,
  companyIncome,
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
