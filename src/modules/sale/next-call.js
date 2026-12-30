/* Every talk ends with a day for the next call, so nobody is forgotten. The phone's own calendar rings at that time, also when the book is closed. */
import { book, stageOf } from './state.js';

const CALL_MINUTES = 15;
const twoDigits = (number) => String(number).padStart(2, '0');
const minuteText = (date) => `${book.visits.dayText(date)}T${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;

/** Why this talk cannot be saved without a new day, or an empty text. From the deposit on, the steps of the deal say what comes next. */
export function missingCallDate(customer, draft, now = new Date()) {
  const isDeal = stageOf(customer) >= 4 || draft.signals.includes('deposit') || draft.signals.includes('signed');
  const hasViewing = book.visits.hasViewing(customer) && customer.viewingAt > minuteText(now);
  if (isDeal || hasViewing || book.wantsNoContact(customer) || book.askedToDelete(customer)) return '';
  if (!draft.callbackAt) return 'Chọn ngày gọi lại để không quên khách.';
  return draft.callbackAt <= minuteText(now) ? 'Giờ gọi lại đã qua. Chọn giờ khác.' : '';
}

/** Nine in the morning, some days from now. */
export const callMoment = (days, from = book.TODAY) =>
  `${book.visits.dayText(new Date(from.getFullYear(), from.getMonth(), from.getDate() + days))}T09:00`;

/** The day a talk starts with, so the agent only changes it when it does not suit: tomorrow after a missed call, else in three days.
    Empty when no day is needed. */
export function suggestedCall(customer, draft) {
  if (draft.miss) return callMoment(1);
  return missingCallDate(customer, { ...draft, callbackAt: '' }) ? callMoment(3) : '';
}

/** Opens Google Calendar with the call filled in. No phone number goes in: a calendar is often shared or shown on a locked screen. */
export function calendarLink(customer) {
  const start = customer.callbackAt;
  const end = new Date(new Date(start).getTime() + CALL_MINUTES * 60_000);
  const compact = (moment) => `${moment.replace(/[-:]/g, '')}00`;
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Gọi ${customer.name}`,
    dates: `${compact(start)}/${compact(minuteText(end))}`,
    ctz: 'Asia/Ho_Chi_Minh',
    details: 'Mở Sổ khách chung để xem lần trước khách nói gì.',
  });
  return `https://calendar.google.com/calendar/render?${query}`;
}

/** True while the promised call is still ahead. */
export const hasCallAhead = (customer, now = new Date()) =>
  Boolean(customer.callbackAt) && stageOf(customer) < 5 && customer.callbackAt > minuteText(now);
