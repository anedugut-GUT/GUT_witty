import { expect, test, vi } from 'vitest';

vi.mock('../src/modules/sale/state.js', async () => {
  const { sharedBook } = await import('../src/shared/book/index.js');
  const { nextTask, stageOf, warmth, lastContact, daysBetween, blockerOf, TODAY } = sharedBook;
  return { book: sharedBook, CURRENT_AGENT: 'Minh', TODAY, nextTask, stageOf, warmth, lastContact, daysBetween, blockerOf };
});
const { sharedBook: book } = await import('../src/shared/book/index.js');
const { GROUPS, groupOf } = await import('../src/modules/sale/groups.js');
const { reasonOf } = await import('../src/modules/sale/reason.js');
const { startSave, undoSave } = await import('../src/modules/sale/undo.js');
const { suggestedCall, callMoment } = await import('../src/modules/sale/next-call.js');

const entry = (more) => ({ date: book.TODAY, who: 'Minh', channel: 'Gọi', said: '', mood: 0, signals: [], note: '', ...more });
const customerOf = (fields) => ({
  id: 'KH-TEST',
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
const draft = { signals: [], miss: false, callbackAt: '' };

test('every customer of the book stands in exactly one group, and has a reason in words', () => {
  const keys = GROUPS.map(([key]) => key);
  for (const customer of book.CUSTOMERS) {
    expect(keys).toContain(groupOf(customer));
    expect(reasonOf(customer)[0]).toBeTruthy();
  }
});

test('the group follows what happened', () => {
  const talk = entry({ said: 'Chào em' });
  expect(groupOf(customerOf({ hist: [entry({ who: 'Hệ thống', channel: 'Tự động' })] }))).toBe('new');
  expect(groupOf(customerOf({ hist: [talk] }))).toBe('lead');
  expect(groupOf(customerOf({ hist: [talk, entry({ said: 'Cọc', signals: ['deposit'] })] }))).toBe('deal');
});

test('a talk starts with a day for the next call: tomorrow after a missed call, else in three days, none once there is a deposit', () => {
  const customer = customerOf({ hist: [entry({ said: 'Chào em' })] });
  expect(suggestedCall(customer, { ...draft, miss: true })).toBe(callMoment(1));
  expect(suggestedCall(customer, draft)).toBe(callMoment(3));
  expect(suggestedCall(customer, { ...draft, signals: ['deposit'] })).toBe('');
});

test('undo takes back the last talk only, once, and keeps what somebody else changed since', () => {
  const customer = customerOf({ hist: [entry({ said: 'Lần trước' })], callbackAt: '', when: '' });
  book.CUSTOMERS.push(customer);
  const feed = [{ text: 'cũ' }];
  const save = () => {
    const end = startSave(customer, '', feed);
    customer.hist.push(entry({ said: 'Ghi nhầm' }));
    customer.callbackAt = '2099-01-01T09:00';
    customer.when = '3 tháng';
    feed.unshift({ text: 'mới' });
    end();
  };
  save();
  customer.when = 'Trước Tết';
  expect(undoSave()).toBe(true);
  expect(customer.hist.map(({ said }) => said)).toEqual(['Lần trước']);
  expect(customer.callbackAt).toBe('');
  expect(customer.when).toBe('Trước Tết');
  expect(feed).toEqual([{ text: 'cũ' }]);
  expect(undoSave()).toBe(false);
  book.CUSTOMERS.pop();
});
