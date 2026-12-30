import { escapeHtml, formatDay, icon } from '../format.js';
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

function chatSheet() {
  var c = currentCustomer();
  var o =
    '<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Nhắn khách"><div class="sheet-top"><b>Nhắn ' +
    escapeHtml(c.name) +
    '</b><button class="sheet-close" data-act="close" aria-label="Đóng">' +
    icon('close') +
    '</button></div><div id="chatbox">';
  var n = 0;
  book.messages.messagesOf(c).forEach(function (e) {
    n++;
    o +=
      '<div class="message' + (e.isFromAgent ? ' mine' : '') + '">' + escapeHtml(e.text) + '<small>' + formatDay(e.date) + '</small></div>';
  });
  if (!n) o += '<div class="sub" style="text-align:center;margin:20px 0">Chưa có tin nào. Bấm “Dùng tin mẫu” để bắt đầu.</div>';
  o +=
    '</div><div class="row chat-head"><label class="lbl" for="chatin">Tin nhắn</label><button class="link-button" data-act="chatExamples" aria-expanded="' +
    Boolean(state.isExamplesOpen) +
    '">' +
    (state.isExamplesOpen ? 'Đóng tin mẫu' : 'Dùng tin mẫu') +
    '</button></div>' +
    (state.isExamplesOpen
      ? '<div class="pills">' +
        quickReplies(c)
          .map(function (q, i) {
            return '<button data-quick-reply="' + i + '">' + escapeHtml(q) + '</button>';
          })
          .join('') +
        '</div>'
      : '') +
    '<textarea id="chatin" maxlength="500" placeholder="Nhắn cho khách">' +
    escapeHtml(state.chatText || '') +
    '</textarea><div class="sub">Gửi trong app thì khách đọc trên link riêng. Muốn nhắn qua Zalo thì chép rồi dán.</div><div class="sheet-foot two"><button data-act="copyChat" class="btn w">Chép sang Zalo</button><button data-act="send" class="btn y">Gửi trong app</button></div></div></div>';
  return o;
}
export { quickReplies, chatSheet };
