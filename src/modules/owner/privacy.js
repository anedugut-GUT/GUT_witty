/* What a customer asked about their own data, on the owner's screen: call again, or delete everything. Only the company owner decides it. */
import { book, escapeHtml, formatDay } from './format.js';
import { goBack, render, toast } from './view.js';

const DELETE_WORDS = /tự bấm: xin xóa thông tin|^Khách yêu cầu: Xóa dữ liệu/;
export const DAYS_TO_DELETE = 20; // the law gives this many days from the request

const requestOf = (customer) => customer.hist.findLast((entry) => DELETE_WORDS.test(entry.note || ''));

/** Customers who asked to be deleted, the oldest request first. */
export const deleteRequests = () =>
  book.CUSTOMERS.filter(requestOf)
    .map((customer) => ({ customer, askedOn: requestOf(customer).date }))
    .map((request) => ({ ...request, daysLeft: DAYS_TO_DELETE - Math.floor((book.TODAY - request.askedOn) / 864e5) }))
    .sort((one, other) => one.daysLeft - other.daysLeft);

const deadline = (daysLeft) => (daysLeft < 0 ? `Trễ ${-daysLeft} ngày` : `Còn ${daysLeft} ngày`);
let sureAbout = ''; // the customer whose "delete" was pressed once

export function privacyCard(customer) {
  const request = deleteRequests().find((other) => other.customer === customer);
  const isStopped = book.wantsNoContact(customer);
  const isSure = sureAbout === customer.id;
  const parts = [];
  if (request)
    parts.push(
      `<b>Khách xin xóa thông tin ngày ${formatDay(request.askedOn)}</b><span class="lb">${deadline(request.daysLeft)} để làm xong theo luật.</span>`,
    );
  if (isStopped && !request)
    parts.push(
      '<b>Khách xin đừng gọi, đừng nhắn</b><span class="lb">Chỉ mở lại khi khách tự nói đồng ý.</span><button class="go ghost" data-privacy="reopen">Khách đồng ý, mở lại liên hệ</button>',
    );
  if (isSure)
    parts.push(
      `<b>Xóa hẳn ${escapeHtml(customer.name)}?</b><span class="lb">Xóa khỏi sổ, khỏi bản sao mỗi đêm, và khóa link đã gửi. Không lấy lại được. Bản dự phòng của nhà cung cấp máy chủ tự hết trong 30 ngày.</span><button class="go danger" data-privacy="delete">Xóa hẳn</button><button class="go ghost" data-privacy="keep">Thôi, giữ lại</button>`,
    );
  else {
    if (request) parts.push('<button class="go ghost" data-privacy="mistake">Khách bấm nhầm, giữ thông tin</button>');
    parts.push('<button class="go ghost danger-text" data-privacy="ask">Xóa thông tin khách này</button>');
  }
  return `<div class="cd privacy-card" data-privacy-of="${customer.id}">${parts.join('')}</div>`;
}

const ownerLine = (note) => ({ date: book.TODAY, who: 'Chủ công ty', channel: 'Tự động', said: '', mood: 0, signals: [], note });

export async function pressPrivacy(button) {
  const customer = book.findCustomer(button.closest('[data-privacy-of]').dataset.privacyOf);
  const action = button.dataset.privacy;
  if (!customer) return;
  if (action === 'reopen') {
    customer.consent = { channel: 'Gọi', date: book.TODAY };
    customer.hist.push(ownerLine('Chủ công ty mở lại liên hệ, khách đã nói đồng ý'));
    toast('Đã mở lại. Sale gọi được rồi');
  } else if (action === 'mistake') {
    // Taking the request away is the undo of that line. The server writes who did it.
    customer.hist = customer.hist.filter((entry) => !DELETE_WORDS.test(entry.note || ''));
    toast('Đã gỡ lời xin xóa');
  } else if (action === 'ask' || action === 'keep') sureAbout = action === 'ask' ? customer.id : '';
  else {
    button.disabled = true;
    const { error, homesToCheck = [], customersToCheck = [], messagesToCheck = 0 } = await parent.deleteCustomer(customer.id);
    if (error) {
      button.disabled = false;
      return toast(error);
    }
    sureAbout = '';
    goBack();
    // A program cannot know whether "Chị An" in somebody else's words is the same person, so the owner reads those places.
    const places = [
      homesToCheck.length && `căn ${homesToCheck.join(', ')}`,
      customersToCheck.length && `hồ sơ ${customersToCheck.join(', ')}`,
      messagesToCheck && `${messagesToCheck} lời nhắn`,
    ].filter(Boolean);
    return toast(places.length ? `Đã xóa hồ sơ. Còn nhắc tên này ở: ${places.join('; ')}. Mở ra sửa giúp` : 'Đã xóa hẳn khách này');
  }
  render(`customer:${customer.id}`);
}
