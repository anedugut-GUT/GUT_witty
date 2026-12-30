import { expect, test } from 'vitest';
import { sharedBook } from '../src/shared/book/index.js';

const care = (customer, fields) =>
  customer.hist.push({ date: sharedBook.TODAY, who: customer.carer, channel: 'Gọi', said: '', mood: 0, signals: [], ...fields });

test('the sample book has 50 customers and every one belongs to a known agent', () => {
  expect(sharedBook.CUSTOMERS).toHaveLength(50);
  for (const customer of sharedBook.CUSTOMERS) expect(sharedBook.STAFF_BY_NAME[customer.carer], customer.id).toBeTruthy();
});

test('after a hand-over before signing, the new agent and the earlier one share half and half', () => {
  const customer = sharedBook.CUSTOMERS.find((c) => c.carer === 'Minh' && sharedBook.stageOf(c) < 5 && !c.previousAgents.length);
  expect(sharedBook.commissionSplit(customer)).toEqual({ Minh: 1 });
  sharedBook.handOver(customer, 'Lan');
  expect(sharedBook.commissionSplit(customer)).toEqual({ Lan: 0.5, Minh: 0.5 });
});

test('customers of agents who left are waiting for a new agent, and leave the list once handed over', () => {
  const waiting = sharedBook.CUSTOMERS.filter(sharedBook.needsNewAgent);
  expect(waiting.length).toBeGreaterThan(0);
  sharedBook.handOver(waiting[0], 'Lan');
  expect(sharedBook.needsNewAgent(waiting[0])).toBe(false);
});

test('a promised call back becomes the next task', () => {
  const customer = sharedBook.CUSTOMERS.find((c) => sharedBook.stageOf(c) < 5);
  care(customer, { miss: true });
  customer.callbackAt = '2026-12-27T09:30';
  expect(sharedBook.nextTask(customer)).toMatchObject({ text: 'Gọi lại lúc 09:30 ngày 27/12', urgent: true });
});

test('a renter walks the steps of renting, not those of buying', () => {
  const renter = { line: 'CT' };
  expect([4, 5, 6].map((step) => sharedBook.stageName(renter, step))).toEqual(['Đã giữ chỗ', 'Đã ký hợp đồng thuê', 'Đã dọn vào ở']);
  expect(sharedBook.signalName(renter, 'deposit')).toBe('Giữ chỗ (cọc giữ nhà)');
  expect(sharedBook.signalName(renter, 'appointment')).toBe('Hẹn xem');
  expect(sharedBook.stageName({ line: 'MB' }, 5)).toBe('Đã ký');
  expect(sharedBook.stageName({ line: 'HS' }, 6)).toBe('Nhận quản lý');
});
