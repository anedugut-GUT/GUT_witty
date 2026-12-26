import { escapeHtml, formatDay } from '../format.js';
import { CURRENT_AGENT, state, lastContact } from '../state.js';

function addCustomerSheet() {
  var A = state.add,
    o =
      '<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Thêm khách mới"><div class="grab"></div><div class="row" style="justify-content:space-between"><b style="font-size:20px">Thêm khách mới</b><button data-act="close" style="min-height:44px;padding:0 6px;font-weight:600;color:#5E6573">Huỷ</button></div>';
  if (A.dup) {
    var d = A.dup,
      l = lastContact(d);
    o +=
      '<div class="card" style="padding:16px;display:flex;flex-direction:column;gap:6px;border:2px solid #B42318"><b style="font-size:18px">Số này đã có trong sổ</b><div style="font-size:15px;line-height:1.5">' +
      (d.carer === CURRENT_AGENT ? escapeHtml(d.name) + ', chính bạn' : escapeHtml(d.carer)) +
      ' đang chăm.' +
      (d.carer === CURRENT_AGENT ? '' : ' Tên khách được giấu.') +
      '<br>' +
      (l ? 'Lần gần nhất: ' + formatDay(l) : 'Chưa ai gọi khách này') +
      '</div></div>' +
      (d.carer === CURRENT_AGENT
        ? '<button class="btn y" data-open="' + d.id + '">Mở hồ sơ khách</button>'
        : d.requested
          ? '<div class="done-note">Đã báo chủ công ty</div>'
          : '<button class="btn y" data-act="requestCustomer">Xin nhận khách này</button>') +
      '<button class="btn w" data-act="again">Nhập số khác</button>';
  } else
    o +=
      '<label class="lbl" for="add-phone">Số điện thoại</label><input id="add-phone" class="inp" inputmode="tel" placeholder="10 số" value="' +
      escapeHtml(A.phone) +
      '"><label class="lbl" for="add-name">Tên khách</label><input id="add-name" class="inp" placeholder="Ví dụ: Chị Hương" value="' +
      escapeHtml(A.name) +
      '"><label class="lbl" for="add-line">Khách cần gì?</label><select id="add-line" class="inp">' +
      [
        ['MB', 'Mua nhà'],
        ['CT', 'Thuê nhà'],
        ['HS', 'Có nhà, nhờ quản lý homestay'],
      ]
        .map(function (x) {
          return '<option value="' + x[0] + '"' + (A.line === x[0] ? ' selected' : '') + '>' + x[1] + '</option>';
        })
        .join('') +
      '</select><div class="lbl">Khách đồng ý liên lạc qua</div><div class="seg">' +
      ['Gọi', 'Zalo', 'Gặp']
        .map(function (k) {
          return '<button data-consent="' + k + '" class="' + (A.consentChannel === k ? 'on' : '') + '">' + k + '</button>';
        })
        .join('') +
      '</div><button class="btn y" data-act="check">Kiểm tra và thêm</button><button data-act="demo" style="min-height:44px;font-size:14px;font-weight:600;color:#6B5110;text-decoration:underline">Thử một số đã có người chăm</button>';
  return o + '</div></div>';
}
export { addCustomerSheet };
