import { expect, test } from 'vitest';
import { BARS, ENOUGH, measure, mendFirst } from '../src/modules/owner/measures.js';

const TODAY = new Date(2027, 0, 20);
const daysAgo = (days) => new Date(2027, 0, 20 - days);
const line = (channel, who, days, more) => ({ channel, who, date: daysAgo(days), signals: [], ...more });
const customer = (fields) => ({ carer: 'Minh', previousAgents: [], callbackAt: '', hist: [line('Tự động', 'Hệ thống', 5)], ...fields });
const bookOf = (customers, staff = [{ name: 'Minh' }, { name: 'Lan' }]) => ({
  TODAY,
  CUSTOMERS: customers,
  STAFF_BY_NAME: Object.fromEntries([...staff, { name: 'Tú', leftOn: daysAgo(9) }].map((person) => [person.name, person])),
  activeStaff: () => staff,
  isActive: () => true,
  wantsNoContact: (one) => Boolean(one.isStopped),
  askedToDelete: () => false,
});
const many = (count, make) => Array.from({ length: count }, (_, index) => make(index));
const resultOf = (book, id) => measure(book).find((one) => one.id === id);

test('customers who left their number themselves are counted against all new ones', () => {
  const own = customer({ hist: [line('Tự động', 'Hệ thống', 5, { note: 'Khách tự bấm: để lại số trên web. Cần mua nhà' })] });
  const customers = [...many(10, () => own), ...many(10, () => customer())];
  expect(resultOf(bookOf(customers), 'cameByThemselves')).toMatchObject({ percent: 50, count: 20, isEnough: true, isGood: true });
});

test('too few customers give no verdict, however good or bad the number looks', () => {
  const few = measure(bookOf(many(ENOUGH - 1, () => customer())));
  expect(few.filter(({ id }) => id !== 'stayed' && id !== 'agentsUsingIt').every(({ isEnough }) => !isEnough)).toBe(true);
  expect(mendFirst(few)).toBeUndefined();
});

test('called within a day: the next day counts, two days later does not, and who came today is not late yet', () => {
  const start = line('Tự động', 'Hệ thống', 5);
  const quick = customer({ hist: [start, line('Gọi', 'Minh', 4)] });
  const slow = customer({ hist: [start, line('Gọi', 'Minh', 3)] });
  const today = customer({ hist: [line('Tự động', 'Hệ thống', 0)] });
  const stopped = customer({ isStopped: true });
  const { percent, count } = resultOf(bookOf([...many(15, () => quick), ...many(5, () => slow), today, stopped]), 'calledInADay');
  expect([percent, count]).toEqual([75, 20]);
});

test('a customer stays only when somebody new really talked with them', () => {
  const moved = line('Bàn giao', 'Hệ thống', 3);
  const kept = customer({ previousAgents: ['Tú'], hist: [line('Gọi', 'Tú', 12), moved, line('Gọi', 'Minh', 2)] });
  const silent = customer({ previousAgents: ['Tú'], hist: [line('Gọi', 'Tú', 12), moved] });
  const waiting = customer({ carer: 'Tú', hist: [line('Gọi', 'Tú', 12)] });
  expect(resultOf(bookOf([kept, kept, kept, silent, waiting]), 'stayed')).toMatchObject({ percent: 60, count: 5, isGood: false });
});

test('one thing is named to mend first: the furthest below its bar', () => {
  const customers = many(20, () =>
    customer({ callbackAt: '2027-01-21T09:00', hist: [line('Tự động', 'Hệ thống', 5), line('Gọi', 'Minh', 5)] }),
  );
  expect(mendFirst(measure(bookOf(customers))).id).toBe('cameByThemselves');
  expect(BARS.cameByThemselves).toBe(30);
});
