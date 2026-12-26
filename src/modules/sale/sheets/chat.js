import { esc, fmt } from '../format.js';
import { S, curC } from '../state.js';

function QR(c) {
  var pr = c.name.split(' ')[0].toLowerCase();
  return c.da === 'HS'
    ? [
        'Em gửi ' + pr + ' cách công ty quản lý nhà ạ',
        'Cuối tuần ' + pr + ' rảnh cho em khảo sát nhà không ạ?',
        'Em hỏi thăm ' + pr + ', có gì em hỗ trợ ngay ạ',
      ]
    : [
        'Em gửi ' + pr + ' video căn thật ạ',
        'Cuối tuần ' + pr + ' rảnh đi xem nhà không ạ?',
        'Em hỏi thăm ' + pr + ', có gì em hỗ trợ ngay ạ',
      ];
}

function sChat() {
  var c = curC();
  var o =
    '<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Nhắn khách" style="height:88%"><div class="grab"></div><div class="row" style="justify-content:space-between"><b style="font-size:18px">' +
    esc(c.name) +
    '</b><button data-act="close" style="min-height:44px;padding:0 6px;font-weight:600;color:#5E6573">Đóng</button></div><div class="sub">Tin nhắn tự ghi vào sổ. Bản mẫu: khách trả lời tự động.</div><div id="chatbox" style="flex:1 1 auto;display:flex;flex-direction:column;gap:8px;overflow-y:auto;padding:4px 0">';
  var n = 0;
  c.hist.forEach(function (e) {
    if (e.said || e.sale) {
      n++;
      o +=
        '<div style="align-self:' +
        (e.sale ? 'flex-end' : 'flex-start') +
        ';max-width:80%;background:' +
        (e.sale ? '#1B2A4E' : '#fff') +
        ';color:' +
        (e.sale ? '#fff' : 'inherit') +
        ';border-radius:16px;padding:9px 12px;font-size:14px;line-height:1.4">' +
        esc(e.sale || e.said) +
        '<div style="font-size:13px;opacity:.6;margin-top:2px">' +
        fmt(e.d) +
        '</div></div>';
    }
  });
  if (!n) o += '<div class="sub" style="text-align:center;margin:20px 0">Chưa có tin nào. Chọn một câu mẫu để bắt đầu.</div>';
  o +=
    '</div><div class="pills">' +
    QR(c)
      .map(function (q, i) {
        return '<button data-qr="' + i + '">' + esc(q) + '</button>';
      })
      .join('') +
    '</div><div class="row"><input id="chatin" aria-label="Tin nhắn" placeholder="Nhắn cho khách…" value="' +
    esc(S.chatText || '') +
    '" style="flex:1;height:46px;border-radius:999px;border:1px solid var(--line);padding:0 16px;min-width:0;background:#fff"><button data-act="send" class="btn y" style="width:auto;padding:0 20px">Gửi</button></div></div></div>';
  return o;
}
export { QR, sChat };
