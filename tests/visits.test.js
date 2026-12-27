import { expect, test } from 'vitest';
import { sharedBook } from '../src/shared/book/index.js';

const { visits, CUSTOMERS, HOMES } = sharedBook;
const inDays = (days, time) => `${visits.dayText(new Date(Date.now() + days * 864e5))}T${time}`;
const withHome = () => CUSTOMERS.find((c) => c.homeId && c.line === 'MB' && sharedBook.stageOf(c) === 3);
const pressed = (note, daysAgo = 0) => ({
  date: new Date(sharedBook.TODAY - daysAgo * 864e5),
  who: 'Hệ thống',
  channel: 'Tự động',
  said: '',
  mood: 0,
  signals: [],
  note,
});

test('open times of two people are both kept', () => {
  const home = { openTimes: '2099-01-02T09:00, 2099-01-03T09:00' };
  visits.changeOpenTimes(home, ['2099-01-01T08:00'], ['2099-01-03T09:00']);
  expect(home.openTimes).toBe('2099-01-01T08:00, 2099-01-02T09:00');
  expect(visits.comingTimesOf({ openTimes: '2020-01-01T09:00, 2099-01-01T09:00' })).toEqual(['2099-01-01T09:00']);
});

test('a viewing written down by the agent waits for the customer and is not a contact', () => {
  const customer = withHome();
  const contact = sharedBook.lastContact(customer);
  const calls = sharedBook.contactCount(customer);
  customer.viewingState = 'Khách đã nhận';
  visits.setViewing(customer, inDays(2, '09:30'), 'Lan');
  expect(customer.viewingState).toBe('');
  expect(sharedBook.lastContact(customer)).toBe(contact);
  expect(sharedBook.contactCount(customer)).toBe(calls);
  expect(visits.visitorAt({ id: customer.homeId }, customer.viewingAt)).toBe(customer);
});

test('moving to another home leaves the viewing, the opinion and the offer behind', () => {
  const customer = withHome();
  Object.assign(customer, { viewingAt: inDays(2, '10:00'), opinion: 'Cần nghĩ thêm', offerPrice: 3.2, offerState: 'Chờ chủ nhà' });
  visits.moveToHome(customer, customer.homeId);
  expect(customer.offerPrice).toBe(3.2);
  visits.moveToHome(customer, HOMES.find((home) => home.line === 'MB' && home.id !== customer.homeId).id);
  expect([customer.viewingAt, customer.opinion, customer.offerPrice, customer.offerState]).toEqual(['', '', '', '']);
});

test('presses of a customer are listed as theirs, newest first, for three days', () => {
  const customers = ['a', 'b', 'c'].map((id) => ({ id, hist: [] }));
  customers[0].hist.push(pressed('Khách tự bấm: nhận lịch xem', 2), pressed('Minh thêm vào sổ'));
  customers[1].hist.push(pressed('Khách tự bấm: trả 3,2 tỷ'));
  customers[2].hist.push(pressed('Khách tự bấm: hủy lịch xem', 5));
  expect(visits.recentPresses(customers).map(({ customer }) => customer.id)).toEqual(['b', 'a']);
  expect(visits.ownPress(customers[1].hist[0])).toBe('trả 3,2 tỷ');
  expect(visits.ownPress({ note: 'Gọi lại sau' })).toBe('');
});

test('an offer becomes the next task, and the answer of the home owner reaches the customer', () => {
  const customer = withHome();
  Object.assign(customer, { offerPrice: 3.2, offerState: 'Chờ chủ nhà', callbackAt: '' });
  expect(sharedBook.nextTask(customer)).toMatchObject({ text: 'Hỏi chủ nhà về mức khách trả', urgent: true });
  visits.answerOffer(customer, 'countered', 3.35, 'Lan');
  expect([customer.offerState, customer.offerReply]).toEqual(['Chủ nhà trả giá khác', 3.35]);
  expect(customer.hist.at(-1).note).toBe('Khách trả 3,2 tỷ. Chủ nhà trả lời 3,35 tỷ');
  expect(visits.formatOffer({ line: 'CT' }, 7.25)).toBe('7,25 triệu');
});

test('missing papers are the ones the customer still waits for', () => {
  expect(visits.missingPapers({ line: 'MB', papersSeen: 'Có', planningStatus: 'Vướng quy hoạch', mortgage: 'Không' })).toEqual([
    'Quy hoạch',
  ]);
  expect(visits.missingPapers({ line: 'MB' })).toEqual(['Sổ hồng', 'Quy hoạch', 'Thế chấp']);
  expect(visits.missingPapers({ line: 'CT', papersSeen: 'Có' })).toEqual([]);
});

test('a press of the home owner is not shown as one of the customer', () => {
  const line = pressed('Chủ nhà tự bấm: đồng ý mức 3,4 tỷ');
  expect([visits.pressedBy(line), visits.ownPress(line)]).toEqual(['Chủ nhà', 'chủ nhà đồng ý mức 3,4 tỷ']);
  expect(visits.pressedBy(pressed('Hẹn xem lúc 9:30'))).toBe('');
});

test('after the agent called, the task of the last press is done', () => {
  const customer = withHome();
  Object.assign(customer, { opinion: 'Muốn lấy căn này', offerState: '', viewingState: '', callbackAt: '' });
  customer.hist.push(pressed('Khách tự bấm: muốn lấy căn này'));
  expect(sharedBook.nextTask(customer).text).toBe('Chốt giá với khách');
  customer.hist.push({ ...pressed('chưa vội'), channel: 'Gọi', who: 'Lan' });
  expect(sharedBook.nextTask(customer).text).not.toBe('Chốt giá với khách');
});

test('a paper with a problem is told apart from one nobody checked', () => {
  const open = visits.openPapers({ line: 'MB', papersSeen: 'Có', planningStatus: 'Chưa hỏi', mortgage: 'Đang thế chấp' });
  expect(open.map(({ name, isProblem }) => [name, Boolean(isProblem)])).toEqual([
    ['Quy hoạch', false],
    ['Thế chấp', true],
  ]);
});

test('a price far from the asking price is a slip of the finger', () => {
  const isLikely = (price) => visits.isLikelyPrice({ price: 3.4 }, price);
  expect([1.1, 3.35, 5, 9, NaN].map(isLikely)).toEqual([false, true, true, false, false]);
});

test('the last press of a customer does not hide that the customer was just handed over', () => {
  const customer = withHome();
  const today = { ...pressed('Gọi'), channel: 'Gọi', who: 'Lan' };
  customer.hist.push(today, { ...pressed('Nhận khách từ Lan'), channel: 'Bàn giao', who: 'Minh' });
  expect(sharedBook.justReceived(customer)).toBe(true);
  customer.hist.push(pressed('Khách tự bấm: cần nghĩ thêm'));
  expect(sharedBook.justReceived(customer)).toBe(true);
});

test('presses of a home owner are listed by home', () => {
  const home = { id: 'x', history: [{ date: sharedBook.TODAY, who: 'Chủ nhà', text: 'Chủ nhà tự bấm: mở giờ 09:30' }] };
  const quiet = { id: 'y', history: [{ date: sharedBook.TODAY, who: 'Minh', text: 'Cập nhật chỗ gặp' }] };
  expect(visits.recentHomePresses([quiet, home]).map(({ home: { id }, entry }) => [id, visits.ownPress(entry)])).toEqual([
    ['x', 'chủ nhà mở giờ 09:30'],
  ]);
});
