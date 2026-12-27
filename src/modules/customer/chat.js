/* The talk between a customer and their agent. The words were made safe for HTML in link.js. */
import { escapeHtml } from '../../shared/escape-html.js';
import { icon } from './icons.js';
import { formatDate } from './moments.js';

const MESSAGE_LENGTH = 500;
const SEEN = 'chat-seen';

/** All messages, with the day above the first one of that day. */
export function messageList(view) {
  const { messages = [], agent } = view;
  if (!messages.length) return `<p class="empty-chat">Cần gì cứ hỏi. ${agent || 'Sale'} đọc và trả lời ở đây.</p>`;
  return messages
    .map(({ from, day, text }, index) => {
      const isNewDay = day !== messages[index - 1]?.day;
      const isMine = from === 'customer';
      return `${isNewDay ? `<p class="chat-day">${day === view.today ? 'Hôm nay' : formatDate(day)}</p>` : ''}<p class="bubble ${isMine ? 'mine' : ''}"><span class="unseen">${isMine ? 'Bạn' : agent || 'Sale'}: </span>${text}</p>`;
    })
    .join('');
}

export function chatPage(state, view) {
  const { agent, requests, home } = view;
  const composer = requests?.stopContact
    ? '<p>Bạn đang nhờ công ty đừng gọi và nhắn. Mở liên hệ lại ở mục "Đừng gọi cho tôi" thì sale mới trả lời được.</p>'
    : `<label class="unseen" for="message">Tin nhắn</label><input id="message" maxlength="${MESSAGE_LENGTH}" autocomplete="off" enterkeyhint="send" placeholder="Nhắn ${agent || 'sale'}" value="${escapeHtml(state.message)}"><button type="button" class="main-button" id="send-message" data-send-message>Gửi</button>`;
  return `<div class="chat"><header class="chat-top"><button type="button" class="round" id="close-chat" data-chat="close" aria-label="Quay lại căn nhà">${icon('back', 22)}</button><div><h1>${agent || 'Sale của bạn'}</h1><p>${home ? home.name : 'Lo cho bạn từ đầu tới cuối'}</p></div></header>
  <div id="messages" role="log" aria-label="Tin nhắn" tabindex="0">${messageList(view)}</div><div class="composer">${composer}</div></div>`;
}

/* Which answer was already read stays on this phone. Only a day and two lengths are kept, no words. */
const markOf = ({ messages = [] }) => {
  const last = messages.at(-1);
  return last?.from === 'agent' ? `${last.day} ${messages.length} ${last.text.length}` : '';
};
function readSeen() {
  try {
    return localStorage.getItem(SEEN);
  } catch {
    return null;
  }
}
const hasNewAnswer = (view) => Boolean(markOf(view)) && markOf(view) !== readSeen();
export function rememberSeen(view) {
  try {
    if (markOf(view)) localStorage.setItem(SEEN, markOf(view));
  } catch {
    // Not kept. The answer then shows as new once more.
  }
}
export const chatButton = (view) => {
  const name = view.agent || 'sale';
  return `<button type="button" class="second-button chat-button ${hasNewAnswer(view) ? 'has-answer' : ''}" id="open-chat" data-chat="open">${icon('message', 22)}${hasNewAnswer(view) ? `${view.agent || 'Sale'} đã trả lời` : `Nhắn ${name}`}</button>`;
};
