/* Sends a person the link to their own screens. */
import { escapeHtml } from './format.js';
import { state } from './state.js';

export function linkPart(row, target, who, about) {
  if (!target) return '';
  if (state.link?.id !== row.id)
    return `<div class="link-part"><b>Màn riêng của ${who}</b><p>${about} Không cần đăng nhập, dùng trong 30 ngày.</p>
    <button class="btn y" data-link="make">Tạo link cho ${who}</button><button class="btn w" data-link="close">Khóa link đã gửi</button></div>`;
  return `<div class="link-part"><b>Tin gửi ${who}</b><p class="link-text">${escapeHtml(state.link.text)}</p><button class="btn y" data-link="send">Gửi qua Zalo hoặc chép tin</button><p>Ai có link này cũng xem được. Chỉ gửi đúng người.</p></div>`;
}
