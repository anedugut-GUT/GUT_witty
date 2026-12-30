import { expect, test, vi } from 'vitest';

vi.mock('../src/modules/sale/state.js', async () => {
  const { sharedBook } = await import('../src/shared/book/index.js');
  const { nextTask, stageOf, warmth, lastContact, daysBetween, blockerOf, TODAY } = sharedBook;
  return { book: sharedBook, CURRENT_AGENT: 'Minh', TODAY, nextTask, stageOf, warmth, lastContact, daysBetween, blockerOf };
});
const { sharedBook: book } = await import('../src/shared/book/index.js');
const today = await import('../src/modules/sale/today.js');

const customerOf = (fields) => ({
  id: 'KH-29',
  name: 'Chị Lan',
  line: 'MB',
  carer: 'Minh',
  previousAgents: [],
  phone: '',
  consent: { channel: 'Gọi' },
  price: 0,
  story: '',
  when: '',
  loan: '',
  hist: [],
  ...fields,
});
const entry = (channel, who, more) => ({ date: book.TODAY, who, channel, said: '', mood: 0, signals: [], note: '', ...more });

test('a new customer and one just handed over stand on top of today, before anybody else', () => {
  const added = customerOf({ id: 'new', hist: [entry('Tự động', 'Hệ thống')] });
  const long = new Date(book.TODAY - 40 * 864e5);
  const silent = customerOf({ id: 'silent', hist: [entry('Gọi', 'Minh', { date: long, said: 'Ừ' })] });
  const received = customerOf({
    id: 'received',
    callbackAt: '2099-01-01T09:00',
    hist: [entry('Gọi', 'Lan', { date: long }), entry('Bàn giao', 'Hệ thống')],
  });
  const order = today.todayPlan([silent, added, received]).waiting.map(({ id }) => id);
  expect(order.slice(0, 2).sort()).toEqual(['new', 'received']);
  expect(order[2]).toBe('silent');
  expect(today.shortLabel(received)[0]).toBe('Mới nhận, đọc rồi gọi');
});

test('once the new agent wrote something, the promised day counts again', () => {
  const cared = customerOf({
    callbackAt: '2099-01-01T09:00',
    hist: [entry('Bàn giao', 'Hệ thống'), entry('Gọi', 'Minh', { said: 'Chào em' })],
  });
  expect(today.needsToday(cared)).toBe(false);
  expect(today.shortLabel(cared)[0]).not.toContain('Mới nhận');
});
