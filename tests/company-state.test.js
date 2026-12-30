import { expect, test, vi } from 'vitest';
import { sharedBook as book } from '../src/shared/book/index.js';

const inbox = vi.hoisted(() => ({ sale: [], lead: [] }));
vi.mock('../src/shared/frame.js', async () => ({ sharedBook: (await import('../src/shared/book/index.js')).sharedBook, inbox }));
const { MOST_URGENT, customersToRemind, daysWithoutAgent, describeCompany, signedByLine, lateCustomers, lateDeposits, onTimeCustomers } =
  await import('../src/modules/owner/company-state.js');
const describe = (numbers) => describeCompany({ signed: 3, goal: 3, day: 15, daysInMonth: 30, late: 0, active: 30, ...numbers });

test('one sentence says whether the company is well', () => {
  expect(describe({ late: 20 })).toEqual({ words: 'Chốt tốt, chăm khách chậm', tone: 'warn' });
  expect(describe({ signed: 0, late: 20 })).toEqual({ words: 'Chốt chậm, chăm khách chậm', tone: 'sos' });
  expect(describe({})).toEqual({ words: 'Chốt tốt, chăm khách đều', tone: 'inf' });
  expect(describe({ signed: 0, day: 1 }).words).toBe('Chốt kịp mốc, chăm khách đều');
});

test('a customer who paid a deposit and waits for a call is found first', () => {
  expect(lateDeposits().map((customer) => customer.name)).toEqual(['Cô Mai']);
  expect(lateCustomers()[0].name).toBe('Cô Mai');
});

test('the lists of the lines hold exactly the customers the numbers count', () => {
  const lines = book.BUSINESS_LINES.map((line) => line.id);
  expect(lines.flatMap(lateCustomers)).toHaveLength(book.CUSTOMERS.filter(book.isOverdue).length);
  expect(lines.flatMap((line) => [...lateCustomers(line), ...onTimeCustomers(line)])).toHaveLength(
    book.CUSTOMERS.filter(book.isActive).length,
  );
});

test('nobody is reminded twice, and nobody who left is reminded', () => {
  const [first, ...others] = customersToRemind();
  inbox.sale.push({ to: first.carer, kind: 'reminder', text: `Chủ công ty nhắc: gọi lại ${first.name}. Gọi rồi thì ghi vào sổ nhé.` });
  expect(customersToRemind()).toEqual(others);
  expect(others.some(book.needsNewAgent)).toBe(false);
  inbox.sale.length = 0;
});

test('after the deposits, the longest silence comes first', () => {
  const quietDays = lateCustomers()
    .filter((customer) => book.stageOf(customer) !== 4)
    .map(book.quietDays);
  expect(quietDays).toEqual(quietDays.toSorted((a, b) => b - a));
  expect(customersToRemind('', MOST_URGENT).length).toBeLessThanOrEqual(MOST_URGENT);
});

test('a waiting customer counts the days since the agent left', () => {
  const customer = book.CUSTOMERS.find(book.needsNewAgent),
    { leftOn } = book.STAFF_BY_NAME[customer.carer];
  expect(daysWithoutAgent(customer.carer)).toBe(Math.round((book.TODAY - leftOn) / 864e5));
});

test('homes closed this month are split by line and still add up', () => {
  const count = signedByLine().reduce((total, { customers }) => total + customers.length, 0);
  expect(count).toBe(book.signedSince(book.PERIODS.month[1]).length);
});
