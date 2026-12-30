/* What the company owner asked to see every morning: which homes are visited, which contracts are signed, who needs training. */
import { inbox } from '../../shared/frame.js';
import { readDeal } from '../../shared/book/after-deposit.js';
import { book } from './format.js';
import { coachingOn } from './reminders.js';

const { visits } = book;
const nextDay = (days) => new Date(book.TODAY.getFullYear(), book.TODAY.getMonth(), book.TODAY.getDate() + days);
export const TOMORROW = nextDay(1);
const today = visits.dayText(book.TODAY);
const tomorrow = visits.dayText(TOMORROW);
const SIGNING_DAYS = 7;

/** Viewings of today and tomorrow, the earliest first. */
export const comingVisits = () =>
  book.CUSTOMERS.filter((customer) => visits.hasViewing(customer) && [today, tomorrow].includes(customer.viewingAt.slice(0, 10)))
    .map((customer) => ({ customer, isToday: customer.viewingAt.startsWith(today), time: customer.viewingAt.slice(11).replace(/^0/, '') }))
    .sort((one, other) => one.customer.viewingAt.localeCompare(other.customer.viewingAt));

/** Contracts with a day in the coming week, and those whose day went by without a signature. Then who paid a deposit and has no day yet. */
export function contracts() {
  const last = visits.dayText(nextDay(SIGNING_DAYS));
  return book.CUSTOMERS.filter((customer) => book.stageOf(customer) === 4)
    .map((customer) => ({ customer, day: readDeal(customer).find(({ id }) => id === 'contract')?.day ?? '' }))
    .filter(({ day }) => !day || day <= last)
    .map((contract) => ({ ...contract, isToday: contract.day === today, isMissed: Boolean(contract.day) && contract.day < today }))
    .sort((one, other) => (one.day || '9').localeCompare(other.day || '9'));
}

/** Only the owner can answer these. */
export const waitingForOwner = () => ({
  papers: book.HOMES.filter((home) => home.step === 1),
  requests: inbox.lead.filter((request) => !request.done && (request.requested || request.transfer || request.priceFor)),
});

/** Who the owner sees today, and who needs help without a day yet. */
export function training() {
  const planned = coachingOn(book.TODAY);
  const later = coachingOn(TOMORROW);
  const isPlanned = (name) => [...planned, ...later].some((talk) => talk.name === name);
  return { planned, needHelp: book.activeStaff().filter(({ name }) => book.levelOf(name).kind === 'help' && !isPlanned(name)) };
}
