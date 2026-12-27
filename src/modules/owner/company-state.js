import { book, THIS_MONTH } from './format.js';
import { doneTasks } from './state.js';

/* More than one late customer in three means the care is slow. Assumed, the company has not named a limit yet. */
const SLOW_CARE_SHARE = 1 / 3;
const DEPOSIT_STAGE = 4;

/* The closer to signing and the longer without a call, the more there is to lose. */
const compareRisk = (a, b) => book.stageOf(b) - book.stageOf(a) || book.quietDays(b) - book.quietDays(a);

const activeCustomers = (lineId) => book.CUSTOMERS.filter((customer) => book.isActive(customer) && (!lineId || customer.line === lineId));

const lateCustomers = (lineId) => activeCustomers(lineId).filter(book.isOverdue).sort(compareRisk);

const onTimeCustomers = (lineId) => activeCustomers(lineId).filter((customer) => !book.isOverdue(customer));

/* Money is already on the table and nobody calls. The most expensive home first. */
const lateDeposits = () =>
  lateCustomers()
    .filter((customer) => book.stageOf(customer) === DEPOSIT_STAGE)
    .sort((a, b) => b.price - a.price || compareRisk(a, b));

const isReminded = (customer) => !!doneTasks[customer.id] && !book.needsNewAgent(customer);

/* Someone who left cannot be reminded: those customers need a new agent first. */
const customersToRemind = (lineId) => lateCustomers(lineId).filter((customer) => !book.needsNewAgent(customer) && !isReminded(customer));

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
  activeCustomers,
  compareRisk,
  customersToRemind,
  describeCompany,
  findCompanyState,
  isReminded,
  lateCustomers,
  lateDeposits,
  onTimeCustomers,
};
