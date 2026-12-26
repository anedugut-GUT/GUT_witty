import { signalDate } from './customers.js';
import { COMMISSION_RATES, COMMISSION_UNITS, COMMISSION_CONFIRMED, CUSTOMERS } from './records.js';

function baseCommission(c) {
  var g = c.price || 0,
    m = c.line;
  return m === 'CT' ? g * COMMISSION_RATES.CT : (g * (COMMISSION_RATES[m] != null ? COMMISSION_RATES[m] : COMMISSION_RATES.MB)) / 100;
}

function commissionText(m) {
  return String(COMMISSION_RATES[m]).replace('.', ',') + COMMISSION_UNITS[m];
}

function commissionNote() {
  return COMMISSION_CONFIRMED.MB && COMMISSION_CONFIRMED.CT && COMMISSION_CONFIRMED.HS ? 'mức chủ công ty điền' : 'có mức thử, chưa chốt';
}

function commissionSplit(c) {
  if (c.finalSplit) return c.finalSplit;
  var o = {},
    t = (c.previousAgents || []).filter(function (x, i, a) {
      return x !== c.carer && a.indexOf(x) === i;
    });
  if (!t.length) {
    o[c.carer] = 1;
    return o;
  }
  o[c.carer] = 0.5;
  t.forEach(function (x) {
    o[x] = 0.5 / t.length;
  });
  return o;
}

function commissionOf(c, name) {
  return baseCommission(c) * (commissionSplit(c)[name] || 0);
}

function commissionList(name, since, until) {
  return CUSTOMERS.filter(function (c) {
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

function formatMoney(billions) {
  if (!billions) return '0 đồng';
  return billions >= 1
    ? billions.toLocaleString('vi-VN', { maximumFractionDigits: 3 }) + ' tỷ'
    : (billions * 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' triệu';
}
export { commissionSplit, commissionOf, baseCommission, commissionNote, commissionText, commissionList, formatMoney };
