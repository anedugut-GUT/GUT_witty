import { TODAY } from './clock.js';
import { customersOf, isActive, daysBetween, lineOf, signalDate, isOverdue, stageOf } from './customers.js';
import { STAFF_BY_NAME, STAFF } from './records.js';

/* Potential score: five habits over 90 days, open to everyone */
var NINETY_DAYS_AGO = new Date(TODAY - 90 * 864e5);

function potentialSigns(name) {
  var a = customersOf(name),
    recent = a.filter(function (c) {
      return c.hist[0].date >= NINETY_DAYS_AGO;
    }),
    active = a.filter(isActive),
    fillName = a.filter(function (c) {
      return stageOf(c) >= 1;
    });
  var percent = function (x, y) {
    return y ? Math.round((100 * x) / y) : 0;
  };
  var calledInADay = percent(
      recent.filter(function (c) {
        var l = c.hist.filter(function (h) {
          return h.channel !== 'Tự động' && h.channel !== 'Bàn giao';
        })[0];
        return l && daysBetween(c.hist[0].date, l.date) <= 1;
      }).length,
      recent.length,
    ),
    onTime = percent(
      active.filter(function (c) {
        return !isOverdue(c);
      }).length,
      active.length,
    ),
    askedBoth = percent(
      fillName.filter(function (c) {
        return c.when && c.loan;
      }).length,
      fillName.length,
    );
  var viewed = a.filter(function (c) {
      return signalDate(c, 'viewed') >= NINETY_DAYS_AGO;
    }).length,
    deposits = a.filter(function (c) {
      return signalDate(c, 'deposit') >= NINETY_DAYS_AGO;
    }).length;
  return [
    {
      text: 'Gọi khách mới trong 1 ngày',
      value: calledInADay + '%',
      goal: '80%',
      ok: calledInADay >= 80,
      tip: 'Mở sổ lúc 8 giờ sáng, gọi khách mới trước.',
    },
    {
      text: 'Không để khách quá hạn gọi lại',
      value: onTime + '%',
      goal: '70%',
      ok: onTime >= 70,
      tip: 'Gọi lại các khách đang im, mỗi ngày 3 người.',
    },
    {
      text: 'Hỏi đủ: cần nhà khi nào, ngân sách',
      value: askedBoth + '%',
      goal: '60%',
      ok: askedBoth >= 60,
      tip: 'Hỏi 2 câu này ngay trong cuộc gọi đầu.',
    },
    {
      text: 'Dẫn khách đi xem nhà',
      value: viewed + ' khách',
      goal: '3 khách',
      ok: viewed >= 3,
      tip: 'Chọn 2 khách đã liên hệ, hẹn xem cuối tuần.',
    },
    {
      text: 'Có khách đặt cọc',
      value: deposits + ' khách',
      goal: '1 khách',
      ok: deposits >= 1,
      tip: 'Nhờ chủ công ty đi cùng buổi xem tới.',
    },
  ];
}

function potentialScore(name) {
  return potentialSigns(name).filter(function (x) {
    return x.ok;
  }).length;
}

var LEVELS = [
  { kind: 'high', text: 'Tiềm năng cao', tone: 'inf' },
  { kind: 'good', text: 'Có tiềm năng', tone: 'inf' },
  { kind: 'coaching', text: 'Cần kèm thêm', tone: 'warn' },
  { kind: 'help', text: 'Cần giúp', tone: 'sos' },
  { kind: 'new', text: 'Mới vào', tone: 'warn' },
];

function levelOf(name) {
  var d = potentialScore(name);
  if (STAFF_BY_NAME[name] && daysWorked(STAFF_BY_NAME[name]) < 90) return LEVELS[4];
  return LEVELS[d >= 4 ? 0 : d === 3 ? 1 : d === 2 ? 2 : 3];
}

function daysWorked(p) {
  return daysBetween(p.joinedOn, p.leftOn || TODAY);
}

/* Main business line of a person: where they have the most customers */
function mainLine(name) {
  var m = {};
  customersOf(name).forEach(function (c) {
    if (c.line) m[c.line] = (m[c.line] || 0) + 1;
  });
  var k = Object.keys(m).sort(function (a, b) {
    return m[b] - m[a];
  })[0];
  return lineOf(k || (STAFF_BY_NAME[name] || {}).line);
}

function activeStaff() {
  return STAFF.filter(function (p) {
    return !p.leftOn;
  });
}
export { LEVELS, mainLine, activeStaff, potentialScore, levelOf, daysWorked, potentialSigns };
