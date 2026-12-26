import { expect, test } from 'vitest';
import { CTY } from '../src/shared/book/index.js';

const care = (customer, fields) =>
  customer.hist.push({ d: CTY.TODAY, who: customer.carer, k: 'Gọi', said: '', mood: 0, sig: [], ...fields });

test('the sample book has 50 customers and every one belongs to a known agent', () => {
  expect(CTY.KH).toHaveLength(50);
  for (const customer of CTY.KH) expect(CTY.MA[customer.carer], customer.id).toBeTruthy();
});

test('commission is split in half when a customer changed agents before signing', () => {
  const customer = CTY.KH.find((c) => c.carer === 'Minh' && CTY.stageOf(c) < 5 && !c.truoc.length);
  expect(CTY.chia(customer)).toEqual({ Minh: 1 });
  CTY.giao(customer, 'Lan');
  expect(CTY.chia(customer)).toEqual({ Lan: 0.5, Minh: 0.5 });
});

test('customers of agents who left are waiting for a new agent, and leave the list once handed over', () => {
  const waiting = CTY.KH.filter(CTY.choNhan);
  expect(waiting.length).toBeGreaterThan(0);
  CTY.giao(waiting[0], 'Lan');
  expect(CTY.choNhan(waiting[0])).toBe(false);
});

test('a promised call back becomes the next task', () => {
  const customer = CTY.KH.find((c) => CTY.stageOf(c) < 5);
  care(customer, { miss: true });
  customer.cb = '2026-12-27T09:30';
  expect(CTY.next(customer)).toMatchObject({ t: 'Gọi lại lúc 09:30 ngày 27/12', urgent: true });
});
