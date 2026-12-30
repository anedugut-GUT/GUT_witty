import { escapeHtml, icon } from '../format.js';
import { CUSTOMERS, colleagues, state } from '../state.js';

/* Ask to hand a customer to another agent */
function handoverSheet() {
  var c = CUSTOMERS.filter(function (x) {
    return x.id === state.current;
  })[0];
  var said = c.hist
    .filter(function (e) {
      return e.said;
    })
    .slice(-3);
  var o =
    '<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Bàn giao khách"><div class="sheet-top"><b>Xin chuyển ' +
    escapeHtml(c.name) +
    '</b><button class="sheet-close" data-act="close" aria-label="Đóng">' +
    icon('close') +
    '</button></div>';
  o +=
    '<div class="sub">' +
    'Chủ công ty đồng ý thì khách mới được chuyển. Người nhận sẽ đọc:</div><div class="card" style="padding:12px 16px"><ul style="margin:0;padding-left:18px;line-height:1.6;font-size:14px">' +
    (said.length
      ? said
          .map(function (e) {
            return '<li>“' + escapeHtml(e.said) + '”</li>';
          })
          .join('')
      : '<li>Chưa ai ghi lời khách. Người nhận gọi hỏi lại từ đầu.</li>') +
    '</ul></div>';
  o +=
    '<div class="lbl">Đề nghị giao cho</div><div class="pills" role="group">' +
    colleagues(c.carer)
      .map(function (n, i) {
        return '<button data-to="' + n + '" class="' + (state.to === n || (!state.to && i === 0) ? 'on' : '') + '">' + n + '</button>';
      })
      .join('') +
    '</div>';
  o +=
    '<div class="sub">Khi khách ký: bạn một nửa, người nhận một nửa hoa hồng.</div><button class="btn y" data-act="confirmHandover">Gửi chủ công ty duyệt</button></div></div>';
  return o;
}
export { handoverSheet };
