/* What a customer or home owner asked about their own data from their link. The server writes these exact words into the history.
   A request stays open until someone of the company says it is dealt with, however many days that takes. */
import { TODAY } from './clock.js';

const CORRECT = 'xin sửa thông tin của mình';
const DELETE = 'xin xóa thông tin của mình';
const STOP = 'xin ngừng gọi và nhắn tin';
const ALLOW = 'cho công ty liên hệ lại';
const HANDLED = 'Đã xử lý yêu cầu: ';
const NO_CONTACT = 'Không liên hệ'; // the server writes this into the channel the customer agreed to

const twoDigits = (number) => String(number).padStart(2, '0');
const dayName = (date) => `${twoDigits(date.getDate())}/${twoDigits(date.getMonth() + 1)}/${date.getFullYear()}`;

const customerLines = (customer) => customer.hist.map((entry) => ({ date: entry.date, text: entry.note ?? '' }));
const homeLines = (home) => (home.history ?? []).map(({ date, text }) => ({ date, text }));

/** { words: day of the request }, for the requests nobody dealt with yet. The line that closes one names its day,
    so a newer request that the owner had not seen yet stays open. */
function findOpen(lines, who) {
  const open = new Map();
  for (const { date, text } of lines) {
    for (const words of [CORRECT, DELETE]) {
      if (text === `${who} tự bấm: ${words}`) open.set(words, date);
      if (open.has(words) && text.startsWith(`${HANDLED}${words}, gửi `) && text.endsWith(dayName(open.get(words)))) open.delete(words);
    }
  }
  return open;
}

const openOfCustomer = (customer) => findOpen(customerLines(customer), 'Khách');
const openOfHome = (home) => findOpen(homeLines(home), 'Chủ nhà');

export const wantsNoContact = (customer) => customer.consent?.channel === NO_CONTACT;
export const wantsDeletion = (customer) => openOfCustomer(customer).has(DELETE);
/** Someone has to ask what is wrong. Once the customer was reached the agent is done; the owner still marks it as dealt with. */
export const wantsCorrection = (customer) => {
  if (!openOfCustomer(customer).has(CORRECT)) return false;
  const asked = customer.hist.findLastIndex(({ note }) => note === `Khách tự bấm: ${CORRECT}`);
  return !customer.hist.slice(asked + 1).some(({ channel, miss }) => channel !== 'Tự động' && channel !== 'Bàn giao' && !miss);
};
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
    ...customers.flatMap((row) =>
      [...openOfCustomer(row)].map(([words, date]) => ({ target: `customer:${row.id}`, row, words, date, day: dayName(date) })),
    ),
    ...homes.flatMap((row) =>
      [...openOfHome(row)].map(([words, date]) => ({ target: `home:${row.id}`, row, words, date, day: dayName(date), isHome: true })),
    ),
  ].sort((a, b) => a.date - b.date);

/** Someone of the company dealt with it. The request itself stays in the history. */
export function markHandled(row, words, who, day) {
  const text = `${HANDLED}${words}, gửi ${day}`;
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
