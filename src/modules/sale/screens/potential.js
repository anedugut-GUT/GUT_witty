import { escapeHtml, icon } from '../format.js';
import { book, CUSTOMERS, CURRENT_AGENT, stageOf } from '../state.js';

/* Customers who are close to a deal: they went to see a home, or put down money. Those with money down come first. */
function closeToDeal() {
  return CUSTOMERS.filter(function (c) {
    return c.carer === CURRENT_AGENT && stageOf(c) >= 3 && stageOf(c) < 5;
  }).sort(function (a, b) {
    return stageOf(b) - stageOf(a) || book.commissionOf(b, CURRENT_AGENT) - book.commissionOf(a, CURRENT_AGENT);
  });
}

/* Each sign in a few words, so it reads at a glance. Same order as the book's five signs. */
var SHORT_SIGNS = ['Gọi khách mới nhanh', 'Gọi lại đúng hẹn', 'Hỏi đủ 2 câu', 'Dẫn khách đi xem', 'Có khách cọc'];

/* My potential: one thing to do, the customers close to a deal, and five ticks. No percentages, no explanations. */
function potentialScreen() {
  var score = book.potentialScore(CURRENT_AGENT),
    level = book.levelOf(CURRENT_AGENT),
    signs = book.potentialSigns(CURRENT_AGENT),
    missing = signs.filter(function (x) {
      return !x.ok;
    })[0],
    close = closeToDeal(),
    money = close.reduce(function (sum, c) {
      return sum + (c.price ? book.commissionOf(c, CURRENT_AGENT) : 0);
    }, 0);
  var o =
    '<div class="hero potential-hero"><div class="who">Tiềm năng của bạn</div><h1>' +
    level.text +
    '</h1><div class="potential-dots" aria-hidden="true">' +
    [0, 1, 2, 3, 4]
      .map(function (i) {
        return '<i class="' + (i < score ? 'on' : '') + '"></i>';
      })
      .join('') +
    '</div><p>' +
    score +
    '/5 việc đã đạt</p></div>';
  if (missing)
    o +=
      '<div class="advice"><span class="t">Làm việc này để đạt ' +
      (score + 1) +
      '/5</span><span class="m">' +
      missing.tip +
      '</span><button class="btn y" data-tab="customers">Đi gọi khách</button></div>';
  if (close.length)
    o +=
      '<div class="card close-deals"><div class="row" style="justify-content:space-between"><b>Sắp chốt</b>' +
      (money && close.length > 1 ? '<span class="close-money">' + icon('coin', 18) + book.formatMoney(money) + '</span>' : '') +
      '</div>' +
      close
        .map(function (c) {
          return (
            '<button class="close-row" data-open="' +
            c.id +
            '"><b class="close-name">' +
            escapeHtml(c.name) +
            '</b>' +
            (c.price ? '<span class="close-value">' + book.formatMoney(book.commissionOf(c, CURRENT_AGENT)) + '</span>' : '') +
            icon('arrow', 18) +
            '</button>'
          );
        })
        .join('') +
      '</div>';
  o +=
    '<div class="sign-grid">' +
    signs
      .map(function (sign, i) {
        return (
          '<div class="sign-tile' +
          (sign.ok ? ' ok' : '') +
          '">' +
          (sign.ok ? icon('check', 22) : icon('circle', 22)) +
          '<span>' +
          (SHORT_SIGNS[i] || sign.text) +
          '</span></div>'
        );
      })
      .join('') +
    '</div>';
  return o;
}
export { potentialScreen };
