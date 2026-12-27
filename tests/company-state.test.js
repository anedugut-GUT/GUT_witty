import { expect, test, vi } from 'vitest';
import { sharedBook as book } from '../src/shared/book/index.js';

vi.mock('../src/shared/frame.js', async () => ({ sharedBook: (await import('../src/shared/book/index.js')).sharedBook }));
const { customersToRemind, describeCompany, lateCustomers, lateDeposits, onTimeCustomers } =
  await import('../src/modules/owner/company-state.js');
const { doneTasks } = await import('../src/modules/owner/state.js');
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
  doneTasks[first.id] = 1;
  expect(customersToRemind()).toEqual(others);
  expect(others.some(book.needsNewAgent)).toBe(false);
  delete doneTasks[first.id];
});
