import { icon } from '../format.js';
import { TEXT_SIZES, currentSetting } from '../../../shared/display-settings.js';
import { state } from '../state.js';

/* How the book works, and the welcome sheet */
function helpSheet() {
  var st = [
    ['Khách vào sổ', 'Sổ tự thêm khách mới.'],
    ['Bạn gọi, rồi ghi', 'Bấm nút xanh.'],
    ['Sổ nhắc việc', 'Hôm nay gọi ai, làm gì.'],
    ['Khách ở lại công ty', 'Bạn nghỉ, người sau chăm tiếp.'],
  ];
  var o =
    '<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Sổ này hoạt động thế nào"><div class="grab"></div><b style="font-size:18px">Sổ này hoạt động thế nào</b>';
  st.forEach(function (x, i) {
    o +=
      '<div class="card row" style="padding:12px 14px;align-items:flex-start"><div style="flex:0 0 30px;height:30px;border-radius:50%;background:#C9A54A;display:flex;align-items:center;justify-content:center;font-weight:800">' +
      (i + 1) +
      '</div><div><b>' +
      x[0] +
      '</b><div style="font-size:14px;line-height:1.5;color:#2C3A5E;margin-top:2px">' +
      x[1] +
      '</div></div></div>';
  });
  o +=
    '<div class="card" style="padding:12px 14px"><b>Cỡ chữ</b><div class="pills" role="group" aria-label="Cỡ chữ" style="margin-top:8px">' +
    Object.entries(TEXT_SIZES)
      .map(function (size) {
        var isOn = currentSetting('textSize') === size[0];
        return (
          '<button data-text-size="' +
          size[0] +
          '" aria-pressed="' +
          isOn +
          '" class="' +
          (isOn ? 'on' : '') +
          '">' +
          size[1][0] +
          '</button>'
        );
      })
      .join('') +
    '</div></div>';
  o +=
    '<div class="sub">Sổ chỉ lưu khi khách đồng ý.</div><button class="btn y" data-act="tour">Chỉ tôi cách dùng</button><button class="btn w" data-act="close">Đã hiểu</button></div></div>';
  return o;
}

/* The first look at the book: three short screens about what the agent gets out of it. */
var WELCOME = [
  { picture: 'phone', title: 'Không quên khách nào', text: 'Mở sổ là biết hôm nay gọi ai trước.' },
  { picture: 'star', title: 'Biết khách nào sắp chốt', text: 'Khách cần gọi gấp nằm trên cùng, có nhãn màu.' },
  { picture: 'coin', title: 'Thấy hoa hồng của bạn', text: 'Khách ký là sổ tính ngay tiền tạm tính cho bạn.' },
];

function welcomeSheet() {
  var at = state.welcomeStep || 0,
    page = WELCOME[at],
    isLast = at === WELCOME.length - 1;
  return (
    '<div class="sheet-bg"><div class="sheet welcome" role="dialog" aria-label="Chào bạn"><div class="row" style="justify-content:flex-end"><button data-act="go" class="welcome-skip">Bỏ qua</button></div>' +
    '<div class="welcome-picture">' +
    icon(page.picture, 56) +
    '</div><b class="welcome-title">' +
    page.title +
    '</b><p class="welcome-text">' +
    page.text +
    '</p><div class="welcome-dots" aria-label="Màn ' +
    (at + 1) +
    ' trên ' +
    WELCOME.length +
    '">' +
    WELCOME.map(function (_, i) {
      return '<i class="' + (i === at ? 'on' : '') + '"></i>';
    }).join('') +
    '</div>' +
    (isLast
      ? '<button class="btn y" data-act="go">Bắt đầu</button><button class="btn w" data-act="tour">Chỉ tôi cách dùng (5 bước)</button>'
      : '<button class="btn y" data-act="welcomeNext">Tiếp</button>') +
    '</div></div>'
  );
}
export { helpSheet, welcomeSheet };
