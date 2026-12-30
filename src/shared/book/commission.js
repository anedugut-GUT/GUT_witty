import { TODAY } from './clock.js';
import { readReports, reportWords } from './after-deposit.js';
import { signalDate, stageOf } from './customers.js';
import {
  AGENT_SHARES,
  AGENT_SHARES_DECIDED,
  COMMISSION_RATES,
  COMMISSION_UNITS,
  COMMISSION_CONFIRMED,
  CUSTOMERS,
  HOMES,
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

/* The reports of the homestay of this customer, the newest first. Nobody pays a price for a homestay:
   the fee is a part of what guests paid, so it comes in month by month. */
function homestayOf(c) {
  return (
    c.line === 'HS' &&
    HOMES.find(function (x) {
      return x.id === c.homeId;
    })
  );
}
function reportsOf(c) {
  var home = homestayOf(c);
  return home ? readReports(home) : [];
}

/* Who ran the homestay that month: whoever wrote its report first, so a later correction moves no money. The part of the agents goes to them (PROPOSED by the team).
   With the split of the signature, an agent who left would be paid every month for the work of the one who took over. */
function agentOfMonth(home, report, carer) {
  var start = reportWords(report).split(': ')[0] + ': ';
  var line = (home.history || []).find(function (entry) {
    return String(entry.text).indexOf(start) === 0;
  });
  return line ? line.who : carer;
}

/* The whole fee the customer pays to the company. For a homestay: of its newest month, or a guess from the price before the first report. */
function baseCommission(c) {
  var newest = reportsOf(c)[0],
    g = newest ? newest.income / 1000 : c.price || 0,
    rate = rateOf(c);
  return c.line === 'CT' ? g * rate : (g * rate) / 100;
}

/* The fee of each month since a day: { customer, month, date, agent, fee, agents, company }. */
function homestayMonths(since, until) {
  var months = [];
  CUSTOMERS.concat(MOVED_CUSTOMERS).forEach(function (c) {
    if (c.line !== 'HS' || stageOf(c) < 5) return;
    reportsOf(c).forEach(function (report) {
      var date = new Date(+report.month.slice(0, 4), +report.month.slice(5) - 1, 1);
      if (date < since || (until && date >= until)) return;
      var fee = ((report.income / 1000) * rateOf(c)) / 100,
        agents = (fee * agentShareOf(c)) / 100;
      months.push({
        customer: c,
        month: report.month,
        date: date,
        agent: agentOfMonth(homestayOf(c), report, c.carer),
        fee: fee,
        agents: agents,
        company: fee - agents,
      });
    });
  });
  return months;
}

/* A homestay the company runs is paid month by month, so one amount for the customer would say nothing. */
function isPaidMonthly(c) {
  return c.line === 'HS' && stageOf(c) >= 5;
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

/* What the company earned since a day: homes signed, and months of homestays it runs. The fee, the part of the agents, what the company keeps. */
function companyIncome(since) {
  var months = homestayMonths(since),
    sum = function (part) {
      return months.reduce(function (total, month) {
        return total + month[part];
      }, 0);
    };
  return CUSTOMERS.filter(function (c) {
    var day = signalDate(c, 'signed');
    return c.line !== 'HS' && c.price && day && day >= since;
  }).reduce(
    function (sum, c) {
      return {
        fee: sum.fee + baseCommission(c),
        agents: sum.agents + agentsPart(c),
        company: sum.company + companyPart(c),
        homes: sum.homes + 1,
        months: sum.months,
      };
    },
    { fee: sum('fee'), agents: sum('agents'), company: sum('company'), homes: 0, months: months.length },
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
      return c.line !== 'HS' && d && d >= since && (!until || d < until) && commissionSplit(c)[name];
    })
    .map(function (c) {
      return { customer: c, share: commissionSplit(c)[name], amount: commissionOf(c, name), date: signalDate(c, 'signed') };
    })
    .concat(
      homestayMonths(since, until)
        .filter(function (month) {
          return month.agent === name;
        })
        .map(function (month) {
          return { customer: month.customer, share: 1, amount: month.agents, date: month.date, month: month.month };
        }),
    )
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
  homestayMonths,
  isPaidMonthly,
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
