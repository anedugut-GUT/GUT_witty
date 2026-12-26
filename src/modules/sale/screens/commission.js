import { escapeHtml, formatDay } from '../format.js';
import { book, CUSTOMERS, CURRENT_AGENT, STAGES, stageOf } from '../state.js';
import { commissionRules } from '../../../shared/widgets/commission-rules.js';

function commissionScreen() {
  var a = book.commissionList(CURRENT_AGENT, book.monthStart(0)),
    t = a.reduce(function (x, y) {
      return x + y.amount;
    }, 0),
    upcoming = CUSTOMERS.filter(function (c) {
      return c.carer === CURRENT_AGENT && stageOf(c) < 5 && stageOf(c) >= 3 && c.price;
    });
  var o =
    '<div class="hero" style="padding-bottom:18px"><div class="who">Hoa hồng tháng này</div><h1 style="font-size:34px">' +
    book.formatMoney(t) +
    '</h1><p>Từ ' +
    a.length +
    ' căn đã ký · ' +
    book.commissionNote() +
    '</p></div>';
  o +=
    '<div id="signed-homes" class="card" style="padding:6px 16px">' +
    (a
      .map(function (x, i) {
        return (
          '<div class="row" style="padding:12px 0;' +
          (i ? 'border-top:1px solid var(--line)' : '') +
          '"><div style="flex:1"><b>' +
          escapeHtml(x.customer.name) +
          '</b><div class="sub">' +
          (x.customer.homeId ? 'Căn ' + x.customer.homeId + ' · ' : '') +
          book.formatPrice(x.customer) +
          ' · ký ' +
          formatDay(x.date) +
          (x.share < 1
            ? '<br>Chia 50/50 với ' +
              Object.keys(book.commissionSplit(x.customer))
                .filter(function (n) {
                  return n !== CURRENT_AGENT;
                })
                .join(', ')
            : '') +
          '</div></div><b style="font-size:17px;white-space:nowrap">' +
          book.formatMoney(x.amount) +
          '</b></div>'
        );
      })
      .join('') || '<div class="sub" style="padding:12px 0">Chưa có căn nào ký tháng này.</div>') +
    '</div>';
  if (upcoming.length)
    o +=
      '<div class="card" style="padding:12px 16px"><b>Nếu các khách này ký</b>' +
      upcoming
        .map(function (c) {
          return (
            '<div class="row" style="padding:8px 0;justify-content:space-between"><span>' +
            escapeHtml(c.name) +
            ' <span class="sub">· ' +
            STAGES[stageOf(c)] +
            '</span></span><b>' +
            book.formatMoney(book.commissionOf(c, CURRENT_AGENT)) +
            '</b></div>'
          );
        })
        .join('') +
      '</div>';
  return o + '<b style="font-size:18px;margin-top:6px">Luật hoa hồng</b>' + commissionRules();
}
export { commissionScreen };
