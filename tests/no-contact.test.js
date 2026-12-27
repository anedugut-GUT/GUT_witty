import { expect, test } from 'vitest';
import { sharedBook as book } from '../src/shared/book/index.js';

test('a customer who asked to be left alone is never on the list of calls, and a wish to be deleted comes first', () => {
  const customer = book.CUSTOMERS.find(book.isOverdue);
  customer.consent.channel = 'Không liên hệ';
  expect(book.isOverdue(customer)).toBe(false);
  expect(book.nextTask(customer).text).toBe('Đừng gọi, đừng nhắn');
  customer.hist.push({
    date: book.TODAY,
    who: 'Hệ thống',
    channel: 'Tự động',
    said: '',
    mood: 0,
    signals: [],
    note: 'Khách tự bấm: xin xóa thông tin của mình',
  });
  expect(book.nextTask(customer)).toMatchObject({ text: 'Báo chủ công ty: khách xin xóa thông tin', urgent: true });
});
