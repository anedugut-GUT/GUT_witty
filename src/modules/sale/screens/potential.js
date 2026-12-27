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
var SHORT_SIGNS = [
  ['clock', 'Gọi khách mới nhanh'],
  ['calendar', 'Gọi lại đúng hẹn'],
  ['ask', 'Hỏi đủ 2 câu'],
  ['home', 'Dẫn khách đi xem'],
  ['key', 'Có khách cọc'],
];

/* A ring that fills one fifth for each sign. */
function scoreRing(score) {
  var length = 2 * Math.PI * 42,
    filled = (length * score) / 5;
  return (
    '<svg class="score-ring" viewBox="0 0 100 100" role="img" aria-label="' +
    score +
    ' trên 5 việc đã đạt"><circle cx="50" cy="50" r="42" class="ring-back"/><circle cx="50" cy="50" r="42" class="ring-fill" stroke-dasharray="' +
    filled.toFixed(1) +
    ' ' +
    length.toFixed(1) +
    '" transform="rotate(-90 50 50)"/><text x="50" y="58" text-anchor="middle">' +
    score +
    '/5</text></svg>'
  );
}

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
    '<div class="hero potential-hero"><div class="who">Tiềm năng của bạn</div><div class="potential-top">' +
    scoreRing(score) +
    '<div><h1>' +
    level.text +
    '</h1><p>' +
    (score === 5 ? 'Đủ cả 5 việc!' : 'Còn ' + (5 - score) + ' việc nữa là đủ') +
    '</p></div></div></div>';
  if (missing)
    o +=
      '<div class="advice next-step"><span class="next-icon">' +
      icon(SHORT_SIGNS[signs.indexOf(missing)][0], 26) +
      '</span><span class="t">Làm việc này để đạt ' +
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
            '"><span class="avatar">' +
            escapeHtml(c.name.split(' ').slice(-1)[0].charAt(0)) +
            '</span><b class="close-name">' +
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
    '<b class="sign-title">5 việc của sale giỏi</b><div class="sign-grid">' +
    signs
      .map(function (sign, i) {
        return (
          '<div class="sign-tile' +
          (sign.ok ? ' ok' : '') +
          '"><span class="sign-icon">' +
          icon((SHORT_SIGNS[i] || ['star'])[0], 26) +
          (sign.ok ? '<i>' + icon('check', 14) + '</i>' : '') +
          '</span><span>' +
          (SHORT_SIGNS[i] ? SHORT_SIGNS[i][1] : sign.text) +
          '</span></div>'
        );
      })
      .join('') +
    '</div>';
  return o;
}
export { potentialScreen };
