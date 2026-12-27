/* The agent sends a customer or a home owner the link to their own screens. */
import { book, CURRENT_AGENT, state } from './state.js';
import { render, toast } from './view.js';

const ROLE_OF_LINE = { MB: 'buyer', CT: 'renter' };

/** { role, id } of the link for a customer or a home, or null when there are no screens for them. */
export function linkTarget(row, isHome) {
  if (row.line === 'HS') return null;
  if (isHome) return row.agent === CURRENT_AGENT && row.step < 4 ? { role: 'homeOwner', id: row.id } : null;
  return row.carer === CURRENT_AGENT ? { role: ROLE_OF_LINE[row.line], id: row.id } : null;
}

export const linkMessage = (target, address) =>
  target.role === 'homeOwner'
    ? `Em gửi link nhà mình. Trong đó có giấy tờ đã kiểm, giờ khách hẹn xem và mức khách trả. Muốn mở hay đóng giờ thì bấm ngay trong link: ${address}`
    : `Em gửi link xem nhà. Trong đó có lịch hẹn, giá, giấy tờ đã kiểm và số tiền cần có. Muốn đổi giờ thì bấm ngay trong link: ${address}`;

const openTarget = () =>
  state.current ? linkTarget(book.findCustomer(state.current), false) : linkTarget(book.findHome(state.homeId), true);

/** Hands the message to Zalo or another app, or copies it. */
export async function pass(text, copied = 'Đã chép tin kèm link. Dán vào Zalo của khách') {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return 'Đã chuyển tin sang ứng dụng bạn chọn';
    } catch (error) {
      if (error.name === 'AbortError') return 'Chưa gửi. Bấm lại nếu muốn gửi';
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return copied;
  } catch {
    return ''; // shown on screen instead, to be copied by hand
  }
}

export async function pressLink(action) {
  const target = openTarget();
  if (!target) return;
  if (action === 'close') {
    if (!confirm('Khóa mọi link đã gửi cho người này? Họ sẽ không mở được nữa cho tới khi bạn gửi link mới.')) return;
    const problem = await parent.closeLinks(target);
    if (!problem) state.link = null;
    render();
    toast(problem || 'Đã khóa các link cũ');
    return;
  }
  // A phone only shares right after a press, so the link is made first and sent with a second press.
  if (action === 'make') {
    const { address, error } = await parent.makeLink(target);
    if (error) return void toast(error);
    state.link = { id: target.id, text: linkMessage(target, address) };
    render();
    return;
  }
  toast((await pass(state.link.text)) || 'Máy này không chép tự động được. Giữ vào tin để chép');
}
