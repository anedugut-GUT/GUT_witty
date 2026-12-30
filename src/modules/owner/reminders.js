/* Did the company owner remind the agent about this customer, and did it help? Read from the saved messages, so it is still true
   after the page was closed or on another phone. */
import { inbox } from '../../shared/frame.js';
import { book } from './format.js';

/** After this many days without a word a reminder did not help. Assumed, the company has not named a limit yet. */
export const REMINDER_WORKS_DAYS = 2;
/** So long nothing was written about a customer: about to be lost. Assumed too. */
export const SILENT_DAYS = 14;

const CALL_BACK = /^Chủ công ty nhắc: gọi lại /;
const COACHING = /^Chủ công ty hẹn bạn lúc (\d+:\d\d) ngày (\d\d)\/(\d\d)/;

const dayOf = (message) => {
  const [year, month, day] = String(message._day ?? '')
    .split('-')
    .map(Number);
  return day ? new Date(year, month - 1, day) : book.TODAY;
};
const isNamedIn = (text, name) => text.replace(CALL_BACK, '').split('. Gọi rồi')[0].split(', ').includes(name);

/** Days since the owner last asked the agent of today to call, or -1 when nothing was asked since the last talk. */
export function daysSinceReminder(customer) {
  const since = book.lastContact(customer);
  const days = inbox.sale
    .filter(({ to, text }) => to === customer.carer && CALL_BACK.test(text) && isNamedIn(text, customer.name))
    .map(dayOf)
    .filter((day) => !since || day >= since)
    .map((day) => book.daysBetween(day, book.TODAY));
  return days.length ? Math.min(...days) : -1;
}

/** Why the owner has to step in, in a few words. Empty: a reminder is enough for now. */
export function whySlipping(customer) {
  if (!book.isOverdue(customer) || book.needsNewAgent(customer)) return '';
  const reminded = daysSinceReminder(customer);
  if (reminded >= REMINDER_WORKS_DAYS) return `Nhắc ${reminded} ngày trước, ${customer.carer} vẫn chưa ghi`;
  const quiet = book.quietDays(customer);
  return quiet >= SILENT_DAYS ? `${quiet} ngày không ai ghi gì` : '';
}

/** The message that asks an agent to come. The day stands in it, so both sides see the same one. */
export const coachingMessage = (day) =>
  `Chủ công ty hẹn bạn lúc 9:00 ngày ${String(day.getDate()).padStart(2, '0')}/${String(day.getMonth() + 1).padStart(2, '0')}, 30 phút, cùng xem những khách đang kẹt.`;

/** Agents the owner sees on this day: [{ name, time }]. */
export const coachingOn = (day) =>
  inbox.sale.flatMap(({ to, text }) => {
    const [, time, date, month] = COACHING.exec(text) ?? [];
    return time && +date === day.getDate() && +month === day.getMonth() + 1 ? [{ name: to, time }] : [];
  });
