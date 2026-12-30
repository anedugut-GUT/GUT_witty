import { expect, test } from 'vitest';
import { sharedBook } from '../src/shared/book/index.js';
import { readDeal } from '../src/shared/book/after-deposit.js';
import { likelyMeant, readNumber } from '../src/shared/widgets/number-input.js';

const book = sharedBook;
const daysAgo = (days) => new Date(book.TODAY.getFullYear(), book.TODAY.getMonth(), book.TODAY.getDate() - days);
const entry = (fields) => ({ who: 'Minh', channel: 'Gọi', said: '', mood: 0, signals: [], ...fields });
const customer = (hist, fields = {}) => ({
  id: 'KH-T1',
  line: 'MB',
  price: 3,
  carer: 'Minh',
  previousAgents: [],
  when: 'Ngay',
  loan: 'Không vay',
  hist,
  ...fields,
});

test('money under a million is written in dong, so half of a small share is never doubled', () => {
  expect(book.formatMoney(0.00005)).toBe('50.000 đồng');
  expect(book.formatMoney(0.02625)).toBe('26,25 triệu');
  expect(book.formatMoney(0.045)).toBe('45 triệu');
  expect(book.formatMoney(3.6)).toBe('3,6 tỷ');
  expect(book.formatMoney(0)).toBe('0 đồng');
});

test('a call nobody picked up does not count as talking to the customer', () => {
  const quiet = customer([entry({ date: daysAgo(20), said: 'Cuối tuần chị mới rảnh.' })], { line: 'CT', price: 0.007 });
  expect(book.isOverdue(quiet)).toBe(true);
  quiet.hist.push(entry({ date: book.TODAY, miss: true, note: 'Không nghe máy' }));
  expect(book.isOverdue(quiet)).toBe(true);
  expect(book.lastContact(quiet)).toEqual(daysAgo(20));
  expect(book.warmth(quiet)[0]).toBe('20 ngày chưa gọi');
  const neverReached = customer([
    entry({ date: daysAgo(3), channel: 'Tự động', who: 'Hệ thống' }),
    entry({ date: book.TODAY, miss: true }),
  ]);
  expect(book.stageOf(neverReached)).toBe(0);
});

test('a customer who put down a deposit and waits for a call comes before everyone else', () => {
  const deposit = customer([entry({ date: daysAgo(12), said: 'Cọc luôn cho chắc.', signals: ['viewed', 'deposit'] })]);
  const task = book.nextTask(deposit);
  expect(task).toMatchObject({ text: 'Gọi ngay: khách đã cọc, 12 ngày chưa gọi', urgent: true, afterDeposit: true });
  const urgentLead = customer([entry({ date: daysAgo(30), channel: 'Tự động', who: 'Hệ thống' })]);
  expect(book.priority(deposit)).toBeLessThan(book.priority(urgentLead));
});

test('a customer marked as signed shows the contract step as done, on the day of signing', () => {
  const signed = customer([
    entry({ date: new Date(2026, 11, 21), signals: ['deposit'] }),
    entry({ date: new Date(2026, 11, 22), signals: ['signed'] }),
  ]);
  expect(readDeal(signed)[0]).toMatchObject({ id: 'contract', state: 'done', day: '2026-12-22' });
});

test('a customer who moved is shared half and half, one who never moved goes to the agent alone', () => {
  expect(book.commissionSplit(customer([], {}))).toEqual({ Minh: 1 });
  expect(book.commissionSplit(customer([], { previousAgents: ['Tú'] }))).toEqual({ Minh: 0.5, Tú: 0.5 });
  expect(book.commissionSplit(customer([], { previousAgents: ['Tú', 'An', 'Tú'] }))).toEqual({ Minh: 0.5, Tú: 0.25, An: 0.25 });
  expect(book.commissionSplit(customer([], { finalSplit: { Minh: 0.5, Tú: 0.5 } }))).toEqual({ Minh: 0.5, Tú: 0.5 });
});

test('a home already signed keeps its rate when the owner changes the rate', () => {
  const rates = book.COMMISSION_RATES;
  const before = rates.MB;
  const signed = customer([entry({ date: daysAgo(2), signals: ['deposit', 'signed'] })], { price: 4 });
  book.CUSTOMERS.push(signed);
  try {
    expect(book.commissionOf(signed, 'Minh')).toBeCloseTo((4 * before) / 100 / 2);
    book.lockSignedRates('MB');
    rates.MB = 1;
    expect(book.commissionOf(signed, 'Minh')).toBeCloseTo((4 * before) / 100 / 2);
    expect(book.lockRate(signed)).toBe(false);
    expect(book.commissionOf(customer([], { price: 4 }), 'Minh')).toBeCloseTo(0.02);
  } finally {
    rates.MB = before;
    book.CUSTOMERS.splice(book.CUSTOMERS.indexOf(signed), 1);
  }
});

test('the calculator reads dots as thousands and asks back when the number is far too big', () => {
  expect(readNumber('3,5')).toBe(3.5);
  expect(readNumber('3.5')).toBe(3.5);
  expect(readNumber('3.500.000.000')).toBe(3500000000);
  expect(likelyMeant(3500000000, 'tỷ')).toBe(3.5);
  expect(likelyMeant(3500, 'tỷ')).toBe(3.5);
  expect(likelyMeant(3.5, 'tỷ')).toBe(0);
  expect(likelyMeant(5000000, 'triệu')).toBe(5);
  expect(likelyMeant(10, 'triệu')).toBe(0);
});

test('the company keeps its part of the fee, and the agents share the rest', () => {
  const sold = customer([], { price: 4, previousAgents: ['Tú'] });
  const fee = book.baseCommission(sold);
  expect(fee).toBeCloseTo(0.06);
  expect(book.companyPart(sold)).toBeCloseTo(0.03);
  expect(book.commissionOf(sold, 'Minh')).toBeCloseTo(0.015);
  expect(book.companyPart(sold) + book.commissionOf(sold, 'Minh') + book.commissionOf(sold, 'Tú')).toBeCloseTo(fee);
});

test('a share the owner decided is written down at signing and stands when she changes it later', () => {
  const { MB } = book.AGENT_SHARES;
  const signed = customer([entry({ date: daysAgo(2), signals: ['deposit', 'signed'] })], { price: 4 });
  book.CUSTOMERS.push(signed);
  try {
    book.AGENT_SHARES_DECIDED.MB = true;
    book.AGENT_SHARES.MB = 60;
    book.lockRate(signed);
    expect(signed.hist.at(-1).note).toBe('Mức hoa hồng khi ký: 1,5% giá bán, sale nhận 60%');
    book.AGENT_SHARES.MB = 40;
    expect(book.agentShareOf(signed)).toBe(60);
    expect(book.agentShareOf(customer([], { price: 4 }))).toBe(40);
  } finally {
    book.AGENT_SHARES.MB = MB;
    delete book.AGENT_SHARES_DECIDED.MB;
    book.CUSTOMERS.splice(book.CUSTOMERS.indexOf(signed), 1);
  }
});
