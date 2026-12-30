import { book, THIS_MONTH } from './format.js';
import { REMINDER_WORKS_DAYS, daysSinceReminder, whySlipping } from './reminders.js';

/* More than one late customer in three means the care is slow. Assumed, the company has not named a limit yet. */
const SLOW_CARE_SHARE = 1 / 3;
const DEPOSIT_STAGE = 4;

/* A long list is never read to the end, so the owner starts with this many. */
const MOST_URGENT = 5;

/* A deposit is money already on the table. After that, the longer the silence the more there is to lose. */
const compareRisk = (a, b) =>
  (book.stageOf(b) === DEPOSIT_STAGE) - (book.stageOf(a) === DEPOSIT_STAGE) ||
  book.quietDays(b) - book.quietDays(a) ||
  book.stageOf(b) - book.stageOf(a);

/* Days a customer or a home has waited for the owner to choose a new agent. */
const daysWithoutAgent = (name) => book.daysBetween(book.STAFF_BY_NAME[name].leftOn, book.TODAY);

const activeCustomers = (lineId) => book.CUSTOMERS.filter((customer) => book.isActive(customer) && (!lineId || customer.line === lineId));

const lateCustomers = (lineId) => activeCustomers(lineId).filter(book.isOverdue).sort(compareRisk);

const onTimeCustomers = (lineId) => activeCustomers(lineId).filter((customer) => !book.isOverdue(customer));

/* Money is already on the table and nobody calls. The most expensive home first. */
const lateDeposits = () =>
  lateCustomers()
    .filter((customer) => book.stageOf(customer) === DEPOSIT_STAGE)
    .sort((a, b) => b.price - a.price || compareRisk(a, b));

/* A reminder of today or yesterday. An older one without an answer did not help, so the customer comes back. */
const isReminded = (customer) => {
  const days = daysSinceReminder(customer);
  return days >= 0 && days < REMINDER_WORKS_DAYS && !book.needsNewAgent(customer);
};

/* An agent wants to stop. Who got furthest comes first: somebody who already saw a home is worth a call before the yes. */
const stoppedCustomers = () =>
  book.CUSTOMERS.filter((customer) => book.stopped.careStateOf(customer) === 'stopped').sort(
    (a, b) => book.stageOf(b) - book.stageOf(a) || book.stopped.stopEntryOf(b).date - book.stopped.stopEntryOf(a).date,
  );

/* Reminding is no longer enough: the owner gives them to somebody else. */
const slippingCustomers = () => lateCustomers().filter(whySlipping);

/* Someone who left cannot be reminded: those customers need a new agent first. */
const customersToRemind = (lineId, limit) =>
  lateCustomers(lineId)
    .slice(0, limit)
    .filter((customer) => !book.needsNewAgent(customer) && !isReminded(customer));

/* A sold home and a rented one bring very different money, so they are never only one number. */
const signedByLine = () =>
  book.BUSINESS_LINES.map((line) => ({
    line,
    customers: book.signedSince(THIS_MONTH).filter((customer) => customer.line === line.id),
  })).filter(({ customers }) => customers.length);

/* The month is judged by the day: no blame on the 1st for homes that are not due yet. */
const describeCompany = ({ signed, goal, day, daysInMonth, late, active }) => {
  const isBehind = signed < Math.floor((goal * day) / daysInMonth),
    isCareSlow = late > active * SLOW_CARE_SHARE;
  const sales = signed >= goal ? 'Chốt tốt' : isBehind ? 'Chốt chậm' : 'Chốt kịp mốc',
    care = isCareSlow ? 'chăm khách chậm' : late ? 'còn khách trễ hẹn' : 'chăm khách đều';
  return { words: `${sales}, ${care}`, tone: isBehind && isCareSlow ? 'sos' : isBehind || late ? 'warn' : 'inf' };
};

const findCompanyState = () => {
  const today = book.TODAY,
    numbers = {
      signed: book.signedSince(THIS_MONTH).length,
      goal: book.PERIODS.month[2],
      day: today.getDate(),
      daysInMonth: new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate(),
      late: lateCustomers().length,
      active: activeCustomers().length,
    };
  return { ...numbers, ...describeCompany(numbers) };
};
export {
  MOST_URGENT,
  daysWithoutAgent,
  signedByLine,
  activeCustomers,
  compareRisk,
  customersToRemind,
  describeCompany,
  findCompanyState,
  isReminded,
  lateCustomers,
  lateDeposits,
  onTimeCustomers,
  slippingCustomers,
  stoppedCustomers,
};
