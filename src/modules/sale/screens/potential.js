import { escapeHtml, icon } from '../format.js';
import { book, CUSTOMERS, CURRENT_AGENT, stageOf } from '../state.js';
import { shortLabel } from '../today.js';

/* Customers who are close to a deal: they went to see a home, or put down money. Those with money down come first. */
function closeToDeal() {
  return CUSTOMERS.filter(function (c) {
    return c.carer === CURRENT_AGENT && stageOf(c) >= 3 && stageOf(c) < 5;
  }).sort(function (a, b) {
    return stageOf(b) - stageOf(a) || book.commissionOf(b, CURRENT_AGENT) - book.commissionOf(a, CURRENT_AGENT);
  });
}

/* "33%" of "70%", "3 khách" of "1 khách": how full the bar is, never past the end. */
function shareOf(sign) {
  var value = parseFloat(sign.value),
    goal = parseFloat(sign.goal);
  return goal ? Math.min(100, Math.round((value / goal) * 100)) : 0;
}

/* My potential: the customers who can close soon, then the five signs of a good agent, each as a bar. */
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
    '<div class="hero potential-hero"><div class="hl"><span class="who">Tiềm năng của bạn</span><span class="level ' +
    level.tone +
    '">' +
    level.text +
    '</span></div><div class="potential-score"><b>' +
    score +
    '</b><span>/5 dấu hiệu</span></div><div class="potential-dots" aria-hidden="true">' +
    [0, 1, 2, 3, 4]
      .map(function (i) {
        return '<i class="' + (i < score ? 'on' : '') + '"></i>';
      })
      .join('') +
    '</div><p>' +
    (score === 5 ? 'Bạn đạt đủ 5 dấu hiệu. Giữ nhịp này nhé!' : 'Còn ' + (5 - score) + ' dấu hiệu nữa là đủ 5.') +
    '</p></div>';
  if (close.length)
    o +=
      '<div class="card close-deals"><div class="row" style="justify-content:space-between"><b>' +
      close.length +
      ' khách sắp chốt</b>' +
      (money ? '<span class="close-money">' + icon('coin', 18) + book.formatMoney(money) + '</span>' : '') +
      '</div>' +
      close
        .map(function (c) {
          var label = shortLabel(c);
          return (
            '<button class="close-row" data-open="' +
            c.id +
            '"><span class="close-name"><b>' +
            escapeHtml(c.name) +
            '</b><span class="chip ' +
            label[1] +
            '">' +
            escapeHtml(label[0]) +
            '</span></span>' +
            (c.price ? '<span class="close-value">' + book.formatMoney(book.commissionOf(c, CURRENT_AGENT)) + '</span>' : '') +
            icon('arrow', 18) +
            '</button>'
          );
        })
        .join('') +
      '<div class="sub">Hoa hồng tạm tính nếu khách ký. Công ty nhận đủ tiền thì mới chia.</div></div>';
  if (missing)
    o +=
      '<div class="advice"><span class="t">Làm điều này để thêm 1 dấu hiệu</span><span class="m">' +
      missing.tip +
      '</span><button class="btn y" data-tab="customers">Mở danh sách khách</button></div>';
  o +=
    '<div class="card sign-list"><b>5 dấu hiệu của sale giỏi</b>' +
    signs
      .map(function (sign) {
        return (
          '<div class="sign-row' +
          (sign.ok ? ' ok' : '') +
          '"><div class="row" style="justify-content:space-between;align-items:flex-start"><span>' +
          (sign.ok ? icon('check', 16) : '') +
          sign.text +
          '</span><b>' +
          sign.value +
          '<small> / ' +
          sign.goal +
          '</small></b></div><div class="sign-bar"><i style="width:' +
          shareOf(sign) +
          '%"></i></div></div>'
        );
      })
      .join('') +
    '<div class="sub">Tính trong 90 ngày. Chủ công ty cũng xem bảng này.</div></div>';
  return o;
}
export { potentialScreen };
