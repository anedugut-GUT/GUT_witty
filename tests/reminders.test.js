import { expect, test, vi } from 'vitest';
import { sharedBook as book } from '../src/shared/book/index.js';

vi.mock('../src/modules/sale/state.js', async () => {
  const { sharedBook } = await import('../src/shared/book/index.js');
  return { book: sharedBook, CURRENT_AGENT: 'Lan', state: { reminder: '' }, TODAY: sharedBook.TODAY };
});
vi.mock('../src/modules/sale/view.js', () => ({ render: () => {}, toast: () => {} }));
vi.mock('../src/modules/sale/links.js', () => ({ pass: async () => 'Đã chép' }));
vi.mock('../src/modules/sale/format.js', () => ({ escapeHtml: (text) => String(text).replace(/</g, '&lt;'), icon: () => '' }));
const { comingViewings, pressReminder, reminderMessage, remindersCard } = await import('../src/modules/sale/reminders.js');

const day = (days) => book.visits.dayText(new Date(book.TODAY.getFullYear(), book.TODAY.getMonth(), book.TODAY.getDate() + days));
const home = { ...book.HOMES[0], meetingPlace: 'Đầu hẻm 12' };
const visitor = (fields) => ({
  id: 'X',
  name: 'Chị Quế',
  homeId: book.HOMES[0].id,
  hist: [],
  consent: { channel: 'Gọi' },
  viewingAt: `${day(1)}T09:30`,
  viewingState: 'Khách đã nhận',
  ...fields,
});

test('only viewings of today and tomorrow that are still ahead need a reminder', () => {
  const list = [
    visitor({ viewingAt: `${day(2)}T09:00` }),
    visitor({ viewingAt: `${day(1)}T23:30` }),
    visitor({ viewingAt: `${day(0)}T08:00` }),
    visitor({ viewingAt: `${day(0)}T15:00` }),
    visitor({ viewingState: 'Khách đã hủy' }),
  ];
  expect(comingViewings(list, `${day(0)}T10:00`).map((one) => one.viewingAt)).toEqual([`${day(0)}T15:00`, `${day(1)}T23:30`]);
});

test('the reminder says when, where and who, and asks for an answer when there is none yet', () => {
  const text = reminderMessage(visitor(), home, 'Lan');
  for (const part of ['Chào chị Quế', 'ngày mai', '9:30', 'đầu hẻm 12', 'em đón chị ở']) expect(text).toContain(part);
  expect(reminderMessage(visitor({ viewingState: '' }), home, 'Lan')).toContain('Tôi sẽ tới');
  expect(reminderMessage(visitor({ name: 'Quế Trần' }), home, 'Lan')).toContain('mình có lịch xem');
});

test('someone who asked for no messages gets no button', () => {
  expect(remindersCard([visitor()])).toContain('data-remind');
  expect(remindersCard([visitor({ consent: { channel: 'Không liên hệ' } })])).not.toContain('data-remind');
});

test('a sent reminder is written down once and is not counted as a talk', async () => {
  const customer = book.CUSTOMERS[0];
  Object.assign(customer, { viewingAt: `${day(1)}T09:30`, viewingState: 'Khách đã nhận', homeId: book.HOMES[0].id });
  const lines = customer.hist.length;
  await pressReminder(`send|${customer.id}`);
  await pressReminder(`send|${customer.id}`);
  expect(customer.hist.length).toBe(lines + 1);
  expect(customer.hist.at(-1).channel).toBe('Tự động');
  expect(remindersCard([customer])).toContain('Đã nhắc');
});
