import { escapeHtml } from '../format.js';
import { book, CUSTOMERS, CURRENT_AGENT, nextTask } from '../state.js';
import { potentialCard } from '../../../shared/widgets/potential.js';

/* My potential score */
function potentialScreen() {
  var d = book.potentialScore(CURRENT_AGENT),
    missing = book.potentialSigns(CURRENT_AGENT).filter(function (x) {
      return !x.ok;
    })[0],
    // A customer who put down money and waits for a call matters more than any score, so it comes before the praise.
    waiting = CUSTOMERS.filter(function (c) {
      return c.carer === CURRENT_AGENT && nextTask(c).afterDeposit;
    });
  return (
    '<div class="hero" style="padding-bottom:18px"><h1>' +
    (waiting.length
      ? waiting.length + ' khách đã cọc đang chờ bạn gọi'
      : d === 5
        ? 'Bạn đạt đủ 5 dấu hiệu!'
        : 'Còn ' + (5 - d) + ' dấu hiệu nữa là đủ 5') +
    '</h1><p>' +
    (waiting.length ? 'Bạn đạt ' + d + ' trên 5 dấu hiệu. ' : '') +
    'Chủ công ty cũng xem đúng bảng này.</p></div>' +
    waiting
      .map(function (c) {
        return (
          '<button class="advice" data-open="' +
          c.id +
          '" style="text-align:left;width:100%"><span class="t">Gọi trước</span><span class="m">' +
          escapeHtml(c.name) +
          ': ' +
          escapeHtml(nextTask(c).text.replace(/^Gọi ngay: /, '')) +
          '</span></button>'
        );
      })
      .join('') +
    (missing
      ? '<div class="advice"><span class="t">Làm điều này trước</span><span class="m">' +
        missing.tip +
        '</span><button class="btn y" data-tab="customers">Mở danh sách khách</button></div>'
      : '') +
    potentialCard(CURRENT_AGENT, true) +
    '<div class="card" style="padding:14px 16px;font-size:15px;line-height:1.5"><b style="font-size:16px">Khi nào biết khách sắp chốt?</b><br>Khách có đủ 4 dấu hiệu: nói được khi nào cần nhà, biết ngân sách, đã đi xem, đã đặt cọc. Mở từng khách để xem đã có mấy dấu hiệu.</div>'
  );
}
export { potentialScreen };
