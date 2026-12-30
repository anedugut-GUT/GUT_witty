/* Sends a person the link to their own screens. */
import { escapeHtml } from './format.js';
import { linkTarget } from './links.js';
import { state, stageOf } from './state.js';

function linkCard(row, who, about) {
  if (state.link?.id !== row.id)
    return `<div class="card visit-card"><p>${about} Không cần đăng nhập, dùng trong 30 ngày.</p>
    <button class="btn y" data-link="make">Tạo link cho ${who}</button><button class="btn w" data-link="close">Khóa link đã gửi</button></div>`;
  return `<div class="card visit-card"><b>Tin gửi ${who}</b><p class="link-text">${escapeHtml(state.link.text)}</p><button class="btn y" data-link="send">Gửi qua Zalo hoặc chép tin</button><p>Ai có link này cũng xem được. Chỉ gửi đúng người.</p></div>`;
}

/** The folded row on the page of a customer, or null when this person has no screens of their own. */
export const customerLinkRow = (customer) =>
  linkTarget(customer, false) && {
    id: 'link',
    picture: 'link',
    title: 'Màn riêng của khách',
    content: linkCard(
      customer,
      'khách',
      stageOf(customer) >= 4
        ? 'Khách xem đang tới bước nào, báo hỏng, giữ biên bản.'
        : customer.homeId
          ? 'Khách tự xem giá, giấy tờ, tự đổi lịch.'
          : 'Khách thấy căn hợp mức giá và tự chọn.',
    ),
  };

/** The same row on the page of a home. */
export const homeLinkRow = (home) =>
  linkTarget(home, true) && {
    id: 'link',
    picture: 'link',
    title: 'Màn riêng của chủ nhà',
    content: linkCard(
      home,
      'chủ nhà',
      home.line === 'HS'
        ? 'Chủ nhà xem báo cáo tháng, tự giữ ngày về ở.'
        : home.step >= 4
          ? 'Chủ nhà xem đang tới bước nào.'
          : 'Chủ nhà tự mở giờ, trả lời giá.',
    ),
  };
