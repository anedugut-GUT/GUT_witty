import { escapeHtml, formatDay } from '../format.js';
import { book, state, currentCustomer } from '../state.js';

function quickReplies(c) {
  var title = c.name.split(' ')[0].toLowerCase();
  return c.line === 'HS'
    ? [
        'Em gửi ' + title + ' cách công ty quản lý nhà ạ',
        'Cuối tuần ' + title + ' rảnh cho em khảo sát nhà không ạ?',
        'Em hỏi thăm ' + title + ', có gì em hỗ trợ ngay ạ',
      ]
    : [
        'Em gửi ' + title + ' video căn thật ạ',
        'Cuối tuần ' + title + ' rảnh đi xem nhà không ạ?',
        'Em hỏi thăm ' + title + ', có gì em hỗ trợ ngay ạ',
      ];
}

/* The messages themselves, drawn again when a new one arrives. */
function chatLines(c) {
  var o = '';
  var n = 0;
  book.messages.messagesOf(c).forEach(function (e) {
    n++;
    o +=
      '<div style="align-self:' +
      (e.isFromAgent ? 'flex-end' : 'flex-start') +
      ';max-width:80%;background:' +
      (e.isFromAgent ? '#1B2A4E' : '#fff') +
      ';color:' +
      (e.isFromAgent ? '#fff' : 'inherit') +
      ';border-radius:16px;padding:9px 12px;font-size:14px;line-height:1.4;overflow-wrap:anywhere">' +
      escapeHtml(e.text) +
      '<div style="font-size:13px;opacity:.6;margin-top:2px">' +
      formatDay(e.date) +
      '</div></div>';
  });
  if (!n) o += '<div class="sub" style="text-align:center;margin:20px 0">Chưa có tin nào. Chọn một câu mẫu để bắt đầu.</div>';
  return o;
}

function chatSheet() {
  var c = currentCustomer();
  var o =
    '<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Nhắn khách" style="height:88%"><div class="grab"></div><div class="row" style="justify-content:space-between"><b style="font-size:18px">' +
    escapeHtml(c.name) +
    '</b><button data-act="close" style="min-height:44px;padding:0 6px;font-weight:600;color:#5E6573">Đóng</button></div><div class="sub">Khách đọc và trả lời trên link riêng của họ. Chưa gửi link thì khách chưa thấy.</div><div id="chatbox" style="flex:1 1 auto;display:flex;flex-direction:column;gap:8px;overflow-y:auto;padding:4px 0">';
  o += chatLines(c);
  o +=
    '</div><div class="pills">' +
    quickReplies(c)
      .map(function (q, i) {
        return '<button data-quick-reply="' + i + '">' + escapeHtml(q) + '</button>';
      })
      .join('') +
    '</div><div class="row"><input id="chatin" maxlength="500" aria-label="Tin nhắn" placeholder="Nhắn cho khách…" value="' +
    escapeHtml(state.chatText || '') +
    '" style="flex:1;height:46px;border-radius:999px;border:1px solid var(--line);padding:0 16px;min-width:0;background:#fff"><button data-act="send" class="btn y" style="width:auto;padding:0 20px">Gửi</button></div></div></div>';
  return o;
}
export { quickReplies, chatLines, chatSheet };
