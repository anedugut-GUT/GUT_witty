import { escapeHtml, formatDay, icon } from '../format.js';
import { book, CURRENT_AGENT, currentCustomer, stageOf, state } from '../state.js';

const { stopped } = book;

/* The agent says why this customer does not go on. The company owner looks at it afterwards. */
export const stopSheet = () =>
  `<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Thôi chăm"><div class="grab"></div><div class="row" style="justify-content:space-between"><b style="font-size:20px">Vì sao thôi chăm?</b><button data-act="close" style="min-height:48px;padding:0 6px;font-weight:600;color:#5E6573">Huỷ</button></div>
  <div class="pills" role="group" aria-label="Lý do">${stopped.STOP_REASONS.map(
    (reason) =>
      `<button data-stop-reason="${reason}" aria-pressed="${state.stop.reason === reason}" class="${state.stop.reason === reason ? 'on' : ''}">${reason}</button>`,
  ).join('')}</div>
  <div class="sub">Khách ra khỏi danh sách gọi của bạn. Chủ công ty xem lại, đồng ý hoặc giao người khác. Khách tự liên lạc lại thì ghi một lần chăm là khách trở về.</div>
  <button class="btn y" data-act="confirmStop">Thôi chăm ${escapeHtml(currentCustomer().name)}</button></div></div>`;

/** On the page of a customer who still can be stopped. */
export const stopButton = (customer) =>
  customer.carer === CURRENT_AGENT && stageOf(customer) < 4 && stopped.careStateOf(customer) === 'active'
    ? '<button class="link-button" data-act="stopCare">Thôi chăm khách này</button>'
    : '';

/** Instead of the call button. */
export function stoppedCard(customer) {
  const entry = stopped.stopEntryOf(customer);
  const isClosed = stopped.careStateOf(customer) === 'closed';
  return `<div class="visit-card"><b>Đã thôi chăm${entry ? `: ${escapeHtml(entry.note)}` : ''}</b><p>${entry ? `${formatDay(entry.date)}. ` : ''}${isClosed ? 'Chủ công ty đã đồng ý.' : 'Chủ công ty đang xem lại.'} Khách liên lạc lại thì ghi lại là chăm tiếp.</p></div><button class="btn w" data-act="log">${icon('plus', 18)}Khách liên lạc lại, ghi ngay</button>`;
}
