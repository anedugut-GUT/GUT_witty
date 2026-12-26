import { C, ME } from '../state.js';
import { thangDo } from '../../../shared/widgets/potential.js';

/* ======= Màn: Tiềm năng của tôi và Hoa hồng ======= */
function vTN() {
  var d = C.diem(ME),
    th = C.thang(ME).filter(function (x) {
      return !x.ok;
    })[0];
  return (
    '<div class="hero" style="padding-bottom:18px"><h1>' +
    (d === 5 ? 'Bạn đạt đủ 5 dấu hiệu!' : 'Còn ' + (5 - d) + ' dấu hiệu nữa là đủ 5') +
    '</h1><p>Chủ công ty cũng xem đúng bảng này.</p></div>' +
    (th
      ? '<div class="dan"><span class="t">Làm điều này trước</span><span class="m">' +
        th.x +
        '</span><button class="btn y" data-tab="list">Mở danh sách khách</button></div>'
      : '') +
    thangDo(ME, true) +
    '<div class="card" style="padding:14px 16px;font-size:15px;line-height:1.5"><b style="font-size:16px">Khi nào biết khách sắp chốt?</b><br>Khách có đủ 4 dấu hiệu: nói được khi nào cần nhà, biết ngân sách, đã đi xem, đã đặt cọc. Mở từng khách để xem đã có mấy dấu hiệu.</div>'
  );
}
export { vTN };
