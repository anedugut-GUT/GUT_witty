import { expect, test, vi } from 'vitest';
import { sharedBook } from '../src/shared/book/index.js';

// Both files expect the page they run in. The search only needs the book and the way text is folded.
vi.hoisted(() => {
  globalThis.document = { addEventListener() {} };
  globalThis.window = { parent: {} };
});
vi.mock('../src/shared/frame.js', async () => ({ sharedBook: (await import('../src/shared/book/index.js')).sharedBook }));
vi.mock('../src/modules/sale/state.js', async () => ({ book: (await import('../src/shared/book/index.js')).sharedBook }));
const { findCustomers } = await import('../src/modules/sale/find-customers.js');
const find = (query) => findCustomers(sharedBook.CUSTOMERS, query).map((customer) => customer.name);

test('a customer is found without accents, in any word order, and by line', () => {
  expect(find('chi ngan')).toContain('Chị Ngân');
  expect(find('NGÂN thuê')).toEqual(find('thue ngan'));
  expect(find('ngan mua ban')).not.toContain('Chị Ngân');
});

test('a phone number is found the way people write it, whole or in part', () => {
  for (const query of ['0900000118', '0900 000 118', '0900.000.118', '000118']) expect(find(query), query).toContain('Chị Ngân');
});

test('a home leads to the customers who look at it, nothing typed shows all, nonsense shows none', () => {
  const customer = sharedBook.CUSTOMERS.find((one) => one.homeId);
  expect(find(customer.homeId)).toContain(customer.name);
  expect(find('  ')).toHaveLength(sharedBook.CUSTOMERS.length);
  expect(find('zzzz')).toEqual([]);
});
