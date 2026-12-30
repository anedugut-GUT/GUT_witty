/* An agent who signed in has only half of each number in the book. The whole one is asked for at the moment of the call and forgotten right after:
   it is never put in the book, shown as text or written down. The server notes who asked. */
import { icon } from './format.js';
import { book, CURRENT_AGENT, state } from './state.js';
import { addToFeed, keepText, render, toast } from './view.js';

const FORGET_AFTER = 30_000;

/** iPhones and iPads. Newer iPads say they are a Mac, but a Mac has no touch screen. */
const isApplePhone = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** Safari on an iPhone may ignore a call that starts after waiting for an answer, and any browser may once the press is too long ago. */
const canDialNow = () => !isApplePhone() && navigator.userActivation?.isActive === true;

function dial(phone) {
  const dialler = document.createElement('a');
  dialler.href = `tel:${phone}`;
  dialler.click();
}

export async function dialCustomer(customer) {
  if (state.call?.id === customer.id) return render(); // already asked
  const call = { id: customer.id, phone: '' };
  state.call = call;
  render();
  const { phone, error } = await parent.askPhone(customer.id);
  // The agent went to somebody else, or the customer left, while the answer was on its way.
  if (state.call !== call) return;
  const isStillOpen = state.current === customer.id && book.findCustomer(customer.id);
  if (!phone || !isStillOpen) state.call = null;
  keepText();
  if (!isStillOpen) return render();
  if (!phone) return toast(error || 'Chưa lấy được số. Thử lại nhé.');
  addToFeed(`${CURRENT_AGENT} gọi ${customer.name}`, `Sale ${CURRENT_AGENT}`);
  if (canDialNow()) {
    state.call = null;
    dial(phone);
    return toast('Đang mở cuộc gọi. Gọi xong, bấm "Ghi lại".');
  }
  call.phone = phone;
  render();
  setTimeout(() => {
    if (state.call !== call) return;
    state.call = null;
    keepText();
    render();
  }, FORGET_AFTER);
}

/** The call button of one customer: to press, waiting for the number, or a link the phone dials at the second press. */
export function callButton(customer, look, text) {
  const picture = icon('phone', look.includes('big') ? 20 : 18);
  const call = state.call?.id === customer.id ? state.call : null;
  if (!call) return `<button class="btn ${look}" data-act="call">${picture}${text}</button>`;
  if (!call.phone) return `<button class="btn ${look}" disabled>${picture}Đang lấy số…</button>`;
  return `<a class="btn ${look.replace('w', 'y')}" data-act="dialled" href="tel:${call.phone.replace(/[^\d+]/g, '')}">${picture}Bấm để gọi</a>`;
}
