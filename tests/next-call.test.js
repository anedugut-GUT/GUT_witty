import { expect, test, vi } from 'vitest';

vi.mock('../src/modules/sale/state.js', async () => {
  const { sharedBook } = await import('../src/shared/book/index.js');
  return { book: sharedBook, stageOf: sharedBook.stageOf };
});
const { calendarLink, hasCallAhead, missingCallDate } = await import('../src/modules/sale/next-call.js');

const now = new Date(2026, 11, 28, 10, 0);
const person = (fields) => ({
  id: 'X',
  name: 'Anh Tuấn',
  phone: '0900000148',
  line: 'MB',
  hist: [],
  consent: { channel: 'Gọi' },
  ...fields,
});
const draft = (fields) => ({ signals: [], callbackAt: '', ...fields });

test('a talk needs a day for the next call, and the time must be ahead', () => {
  expect(missingCallDate(person(), draft(), now)).toContain('Chọn ngày');
  expect(missingCallDate(person(), draft({ callbackAt: '2026-12-28T09:00' }), now)).toContain('đã qua');
  expect(missingCallDate(person(), draft({ callbackAt: '2026-12-29T09:00' }), now)).toBe('');
});

test('no day is asked when something else says what comes next, or when nobody may call', () => {
  const deposit = [{ date: now, signals: ['deposit'], channel: 'Gặp' }];
  expect(missingCallDate(person({ hist: deposit }), draft(), now)).toBe('');
  expect(missingCallDate(person(), draft({ signals: ['deposit'] }), now)).toBe('');
  expect(missingCallDate(person({ viewingAt: '2026-12-30T09:00' }), draft(), now)).toBe('');
  expect(missingCallDate(person({ viewingAt: '2026-12-27T09:00' }), draft(), now)).toContain('Chọn ngày');
  expect(missingCallDate(person({ consent: { channel: 'Không liên hệ' } }), draft(), now)).toBe('');
});

test('the calendar gets the name and the time in Vietnam, never the phone number', () => {
  const link = new URL(calendarLink(person({ callbackAt: '2026-12-31T23:50' })));
  expect(link.searchParams.get('text')).toBe('Gọi Anh Tuấn');
  expect(link.searchParams.get('dates')).toBe('20261231T235000/20270101T000500');
  expect(link.searchParams.get('ctz')).toBe('Asia/Ho_Chi_Minh');
  expect(link.href).not.toContain('0900000148');
});

test('the calendar button goes away once the time has passed', () => {
  expect(hasCallAhead(person({ callbackAt: '2026-12-28T11:00' }), now)).toBe(true);
  expect(hasCallAhead(person({ callbackAt: '2026-12-28T09:00' }), now)).toBe(false);
  expect(hasCallAhead(person(), now)).toBe(false);
});
