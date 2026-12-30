import { escapeHtml, formatDay } from '../format.js';
import { book, CUSTOMERS, CURRENT_AGENT, stageOf } from '../state.js';
import { commissionRules } from '../../../shared/widgets/commission-rules.js';

var ESTIMATE = '<span class="estimate">Tạm tính</span>';

/* Where the money of one customer stands: deposit, signed, money in at the company, paid to the agent. */
function moneySteps(c) {
  var at = book.moneyStepOf(c);
  return (
    '<ol class="money-steps" aria-label="Tiền hoa hồng đang ở bước nào">' +
    book.MONEY_STEPS.map(function (name, i) {
      return (
        '<li class="' +
        (i <= at ? 'done' : i === at + 1 ? 'next' : '') +
        '"' +
        (i === at ? ' aria-current="step"' : '') +
        '>' +
        name +
        '</li>'
      );
    }).join('') +
    '</ol>'
  );
}

/* "2 căn đã ký, 1 tháng homestay" */
function countWords(items) {
  var months = items.filter(function (x) {
    return x.month;
  }).length;
  return [items.length - months && items.length - months + ' căn đã ký', months && months + ' tháng homestay'].filter(Boolean).join(', ');
}

function commissionScreen() {
  var month = book.monthStart(0),
    signed = book.commissionList(CURRENT_AGENT, month),
    total = signed.reduce(function (x, y) {
      return x + y.amount;
    }, 0),
    upcoming = CUSTOMERS.filter(function (c) {
      return c.carer === CURRENT_AGENT && stageOf(c) < 5 && stageOf(c) >= 3 && c.price;
    }),
    upcomingTotal = upcoming.reduce(function (x, c) {
      return x + book.commissionOf(c, CURRENT_AGENT);
    }, 0);
  var o =
    '<div class="hero" style="padding-bottom:18px"><div class="who">Hoa hồng tạm tính · Tháng ' +
    (month.getMonth() + 1) +
    '</div><h1 style="font-size:34px">' +
    book.formatMoney(total) +
    '</h1><p>' +
    (signed.length ? countWords(signed) + '. Công ty nhận đủ tiền thì mới chia cho sale.' : 'Tháng này chưa có căn nào ký.') +
    '<br>' +
    escapeHtml(book.commissionNote()) +
    '</p></div>';
  if (signed.length)
    o +=
      '<div id="signed-homes" class="card" style="padding:6px 16px">' +
      signed
        .map(function (x, i) {
          return (
            '<div style="padding:12px 0;' +
            (i ? 'border-top:1px solid var(--line)' : '') +
            '"><div class="row"><div style="flex:1;min-width:0"><b>' +
            escapeHtml(x.customer.name) +
            '</b><div class="sub">' +
            (x.customer.homeId ? 'Căn ' + x.customer.homeId + ' · ' : '') +
            (x.month ? 'homestay, ' + book.running.monthWords(x.month) : book.formatPrice(x.customer) + ' · ký ' + formatDay(x.date)) +
            (x.share < 1 ? '<br>Phần của bạn: ' + Math.round(x.share * 100) + '%, chốt lúc ký' : '') +
            '</div></div><div style="text-align:right"><b style="font-size:16px;white-space:nowrap">' +
            book.formatMoney(x.amount) +
            '</b><br>' +
            ESTIMATE +
            '</div></div>' +
            (x.month ? '' : moneySteps(x.customer)) +
            '</div>'
          );
        })
        .join('') +
      '</div>';
  if (upcoming.length)
    o +=
      '<div id="upcoming" class="card" style="padding:12px 16px"><b style="font-size:16px">Có thể thêm ' +
      book.formatMoney(upcomingTotal) +
      ' nếu ' +
      upcoming.length +
      ' khách ký</b>' +
      upcoming
        .map(function (c) {
          return (
            '<div class="row upcoming-row"><span>' +
            escapeHtml(c.name) +
            ' · ' +
            book.stageName(c, stageOf(c)) +
            '</span><span>' +
            book.formatMoney(book.commissionOf(c, CURRENT_AGENT)) +
            '</span></div>'
          );
        })
        .join('') +
      '</div>';
  return o + '<b style="font-size:16px;margin-top:6px">Luật hoa hồng</b>' + commissionRules();
}
export { commissionScreen, moneySteps, ESTIMATE };
