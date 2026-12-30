/* Two short sheets: what to add, and what the company owner wrote. */
import { escapeHtml, icon } from '../format.js';
import { countUnread, messagesToMe } from '../head.js';

const sheet = (title, content) =>
  `<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="${title}"><div class="sheet-top"><b>${title}</b><button class="sheet-close" data-act="close" aria-label="Đóng">${icon('close')}</button></div>${content}</div></div>`;

const CHOICES = [
  ['log', 'pen', 'Ghi lần chăm', 'Vừa gọi, nhắn hoặc gặp khách'],
  ['add', 'people', 'Thêm khách mới', 'Dán tin nhắn hoặc gõ số điện thoại'],
  ['addHome', 'home', 'Ghi căn nhà', 'Khi đi xem nhà tại chỗ'],
];

export const plusSheet = () =>
  sheet(
    'Thêm vào sổ',
    `<div class="card plain-rows">${CHOICES.map(
      ([action, picture, name, about]) =>
        `<button class="plain-row" data-act="${action}"><span class="row-picture">${icon(picture, 20)}</span><span class="row-text"><b>${name}</b><small>${about}</small></span>${icon('next', 18)}</button>`,
    ).join('')}</div>`,
  );

export function inboxSheet() {
  const messages = messagesToMe();
  return sheet(
    'Tin từ chủ công ty',
    messages.length
      ? `<div class="card plain-rows">${messages
          .map(
            ({ text, seen }) =>
              `<div class="plain-row"><span class="row-text">${escapeHtml(text)}</span>${seen ? '' : '<span class="chip hot">Mới</span>'}</div>`,
          )
          .join('')}</div>${countUnread() ? '<div class="sheet-foot"><button class="btn y" data-act="seen">Tôi đã đọc</button></div>' : ''}`
      : '<div class="card empty">Chưa có tin nào.</div>',
  );
}
