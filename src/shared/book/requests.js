/* What a customer or home owner asked about their own data from their link. The server writes these exact words into the history.
   A request stays open until someone of the company says it is dealt with, however many days that takes. */
import { TODAY } from './clock.js';

const CORRECT = 'xin sửa thông tin của mình';
const DELETE = 'xin xóa thông tin của mình';
const STOP = 'xin ngừng gọi và nhắn tin';
const ALLOW = 'cho công ty liên hệ lại';
const HANDLED = 'Đã xử lý yêu cầu: ';
const NO_CONTACT = 'Không liên hệ'; // the server writes this into the channel the customer agreed to

const customerLines = (customer) =>
  customer.hist.map((entry) => ({
    date: entry.date,
    text: entry.note ?? '',
    isContact: entry.channel !== 'Tự động' && entry.channel !== 'Bàn giao',
  }));
const homeLines = (home) => (home.history ?? []).map(({ date, text }) => ({ date, text }));

/** { words: day of the request }, for the requests nobody dealt with yet. A call after "correct my data" counts as dealing with it. */
function findOpen(lines, who) {
  const open = new Map();
  for (const { date, text, isContact } of lines) {
    if (isContact) open.delete(CORRECT);
    for (const words of [CORRECT, DELETE]) {
      if (text === `${who} tự bấm: ${words}`) open.set(words, date);
      if (text === HANDLED + words) open.delete(words);
    }
  }
  return open;
}

const openOfCustomer = (customer) => findOpen(customerLines(customer), 'Khách');
const openOfHome = (home) => findOpen(homeLines(home), 'Chủ nhà');

export const wantsNoContact = (customer) => customer.consent?.channel === NO_CONTACT;
export const wantsDeletion = (customer) => openOfCustomer(customer).has(DELETE);
export const wantsCorrection = (customer) => openOfCustomer(customer).has(CORRECT);
export const hasOpenRequest = (customer) => openOfCustomer(customer).size > 0;

/** The home owner of this home asked to be left alone, and did not take it back. */
export const homeOwnerWantsNoContact = (home) =>
  homeLines(home)
    .findLast(({ text }) => text === `Chủ nhà tự bấm: ${STOP}` || text === `Chủ nhà tự bấm: ${ALLOW}`)
    ?.text.endsWith(STOP) ?? false;

/** What the home owner still waits for, in the words of the button they pressed. */
export const openRequestsOfHome = (home) => [...openOfHome(home).keys()];

/** Every open request, the oldest first. target: "customer:KH-0148" or "home:MB-01", as the owner's screens name them. */
export const listOpenRequests = (customers, homes) =>
  [
    ...customers.flatMap((row) => [...openOfCustomer(row)].map(([words, date]) => ({ target: `customer:${row.id}`, row, words, date }))),
    ...homes.flatMap((row) => [...openOfHome(row)].map(([words, date]) => ({ target: `home:${row.id}`, row, words, date, isHome: true }))),
  ].sort((a, b) => a.date - b.date);

/** Someone of the company dealt with it. The request itself stays in the history. */
export function markHandled(row, words, who) {
  const text = HANDLED + words;
  if (row.hist) row.hist.push({ date: TODAY, who, channel: 'Tự động', said: '', mood: 0, signals: [], note: text });
  else row.history.push({ date: TODAY, who, text });
}

export const requests = {
  hasOpenRequest,
  homeOwnerWantsNoContact,
  listOpenRequests,
  markHandled,
  openRequestsOfHome,
};
