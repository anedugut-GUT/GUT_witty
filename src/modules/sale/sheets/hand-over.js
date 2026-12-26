import { esc } from '../format.js';
import { KH, S } from '../state.js';

/* ======= Tấm: Bàn giao ======= */
function sHand() {
  var c = KH.filter(function (x) {
    return x.id === S.cur;
  })[0];
  var said = c.hist
    .filter(function (e) {
      return e.said;
    })
    .slice(-3);
  var o =
    '<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Bàn giao khách"><div class="grab"></div><b style="font-size:18px">Xin chuyển ' +
    esc(c.name) +
    '</b>';
  o +=
    '<div class="sub">' +
    'Chủ công ty đồng ý thì khách mới được chuyển. Người nhận sẽ đọc:</div><div class="card" style="padding:12px 16px"><ul style="margin:0;padding-left:18px;line-height:1.6;font-size:14px">' +
    (said.length
      ? said
          .map(function (e) {
            return '<li>“' + esc(e.said) + '”</li>';
          })
          .join('')
      : '<li>Chưa ai ghi lời khách. Người nhận gọi hỏi lại từ đầu.</li>') +
    '</ul></div>';
  o +=
    '<div class="lbl">Đề nghị giao cho</div><div class="seg">' +
    ['Lan', 'Phát', 'Minh']
      .filter(function (n) {
        return n !== c.carer;
      })
      .map(function (n, i) {
        return '<button data-to="' + n + '" class="' + (S.to === n || (!S.to && i === 0) ? 'on' : '') + '">' + n + '</button>';
      })
      .join('') +
    '</div>';
  o +=
    '<div class="sub">Khi khách ký: bạn một nửa, người nhận một nửa hoa hồng.</div><button class="btn y" data-act="dohand">Gửi chủ công ty duyệt</button></div></div>';
  return o;
}
export { sHand };
