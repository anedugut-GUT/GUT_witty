import { esc, fmt } from '../format.js';
import { ME, S, lastTouch } from '../state.js';

function sAdd() {
  var A = S.add,
    o =
      '<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Thêm khách mới"><div class="grab"></div><div class="row" style="justify-content:space-between"><b style="font-size:20px">Thêm khách mới</b><button data-act="close" style="min-height:44px;padding:0 6px;font-weight:600;color:#5E6573">Huỷ</button></div>';
  if (A.dup) {
    var d = A.dup,
      l = lastTouch(d);
    o +=
      '<div class="card" style="padding:16px;display:flex;flex-direction:column;gap:6px;border:2px solid #B42318"><b style="font-size:18px">Số này đã có trong sổ</b><div style="font-size:15px;line-height:1.5">' +
      (d.carer === ME ? esc(d.name) + ', chính bạn' : esc(d.carer)) +
      ' đang chăm.' +
      (d.carer === ME ? '' : ' Tên khách được giấu.') +
      '<br>' +
      (l ? 'Lần gần nhất: ' + fmt(l) : 'Chưa ai gọi khách này') +
      '</div></div>' +
      (d.carer === ME
        ? '<button class="btn y" data-open="' + d.id + '">Mở hồ sơ khách</button>'
        : d.xin
          ? '<div class="xong">Đã báo chủ công ty</div>'
          : '<button class="btn y" data-act="xin">Xin nhận khách này</button>') +
      '<button class="btn w" data-act="again">Nhập số khác</button>';
  } else
    o +=
      '<label class="lbl" for="aphone">Số điện thoại</label><input id="aphone" class="inp" inputmode="tel" placeholder="10 số" value="' +
      esc(A.phone) +
      '"><label class="lbl" for="aname">Tên khách</label><input id="aname" class="inp" placeholder="Ví dụ: Chị Hương" value="' +
      esc(A.name) +
      '"><label class="lbl" for="ada">Khách cần gì?</label><select id="ada" class="inp">' +
      [
        ['MB', 'Mua nhà'],
        ['CT', 'Thuê nhà'],
        ['HS', 'Có nhà, nhờ quản lý homestay'],
      ]
        .map(function (x) {
          return '<option value="' + x[0] + '"' + (A.da === x[0] ? ' selected' : '') + '>' + x[1] + '</option>';
        })
        .join('') +
      '</select><div class="lbl">Khách đồng ý liên lạc qua</div><div class="seg">' +
      ['Gọi', 'Zalo', 'Gặp']
        .map(function (k) {
          return '<button data-ady="' + k + '" class="' + (A.dy === k ? 'on' : '') + '">' + k + '</button>';
        })
        .join('') +
      '</div><button class="btn y" data-act="check">Kiểm tra và thêm</button><button data-act="demo" style="min-height:44px;font-size:14px;font-weight:600;color:#6B5110;text-decoration:underline">Thử một số đã có người chăm</button>';
  return o + '</div></div>';
}
export { sAdd };
