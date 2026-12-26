import { CTY } from '../frame.js';

/* Thang đo và luật hoa hồng: chủ công ty và sale nhìn cùng một bảng */
var TICH =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f766e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-label="Đạt" role="img"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  CHUA =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B42318" stroke-width="2.6" stroke-linecap="round" aria-label="Chưa đạt" role="img"><circle cx="12" cy="12" r="8"/></svg>';

function thangDo(ten, goiY) {
  var a = CTY.thang(ten),
    d = CTY.diem(ten),
    m = CTY.muc(ten),
    n = CTY.ngayLam(CTY.MA[ten]);
  return (
    '<div class="td"><div class="tdh"><div><b class="so">' +
    d +
    '/5</b><span>dấu hiệu tốt trong 90 ngày</span></div><span class="mz ' +
    m.z +
    '">' +
    m.t +
    '</span></div>' +
    a
      .map(function (x) {
        return (
          '<div class="tdr">' +
          (x.ok ? TICH : CHUA) +
          '<div><span class="x">' +
          x.t +
          '</span>' +
          (goiY && !x.ok ? '<small>' + x.x + '</small>' : '') +
          '</div><div class="v"><b>' +
          x.v +
          '</b><small>cần ' +
          x.m +
          '</small></div></div>'
        );
      })
      .join('') +
    '<p>' +
    (n < 90 ? 'Ngày thứ ' + n + '. Đủ 90 ngày thì xếp mức.' : 'Từ 4 dấu hiệu là tiềm năng cao, 3 là có tiềm năng.') +
    ' Mức chuẩn là ví dụ, công ty tự chỉnh.</p></div>'
  );
}
export { CHUA, TICH, thangDo };
