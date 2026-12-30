import { expect, test } from 'vitest';
import { sharedBook as book } from '../src/shared/book/index.js';
import { priceRequestText, readAskedPrice } from '../src/shared/price-request.js';

const home = book.findHome('MB-01');
const customer = { id: 'KH-T9', name: 'Anh Tuấn', line: 'MB', hist: [] };
const priceCheck = (person, offer) => book.depositChecks(person, home.id, offer).at(-1);

test('a price below the floor waits for the owner of the company, for that customer and that price only', () => {
  expect(priceCheck(customer, '3 tỷ')).toMatchObject({ ok: false, priceToApprove: 3, priceText: '3 tỷ' });
  book.approvePrice(home, customer.id, 3);
  expect(priceCheck(customer, '3 tỷ')).toMatchObject({ ok: true, value: 3 });
  expect(priceCheck(customer, '2,9 tỷ').ok).toBe(false);
  expect(priceCheck({ ...customer, id: 'KH-T8' }, '3 tỷ').ok).toBe(false);
  home.history.pop();
});

test('an agent cannot approve a price by writing the same words', () => {
  home.history.push({ date: book.TODAY, who: 'Minh', text: 'Duyệt giá 3 cho KH-T9' });
  expect(priceCheck(customer, '3 tỷ').ok).toBe(false);
  home.history.pop();
});

test('the asked price is read back from the saved words', () => {
  const text = priceRequestText('Minh', home, customer, { priceText: '3,05 tỷ', floorText: 'Giá sàn 3,3 tỷ.' });
  expect(readAskedPrice(text)).toBe(3.05);
  expect(readAskedPrice('Minh xin chuyển khách.')).toBe(0);
});
