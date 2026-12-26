import { book, CURRENT_AGENT } from '../state.js';
import { potentialCard } from '../../../shared/widgets/potential.js';

/* My potential score */
function potentialScreen() {
  var d = book.potentialScore(CURRENT_AGENT),
    missing = book.potentialSigns(CURRENT_AGENT).filter(function (x) {
      return !x.ok;
    })[0];
  return (
    '<div class="hero" style="padding-bottom:18px"><h1>' +
    (d === 5 ? 'Bạn đạt đủ 5 dấu hiệu!' : 'Còn ' + (5 - d) + ' dấu hiệu nữa là đủ 5') +
    '</h1><p>Chủ công ty cũng xem đúng bảng này.</p></div>' +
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
