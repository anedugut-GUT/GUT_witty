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

test('the owner hears what customers did themselves, someone new first', () => {
  const person = (name, note, daysAgo) => ({ name, carer: 'Lan', hist: [pressed(note, daysAgo)] });
  const news = visits.customerNews([
    person('Anh A', 'Khách tự bấm: muốn mua', 0),
    person('Chị B', 'Khách tự bấm: để lại số trên web. Mua nhà', 0),
    person('Cô C', 'Khách tự bấm: muốn mua', 9),
    person('Chú D', 'Sale gọi, chưa nghe máy', 0),
  ]);
  expect(news.map(({ text }) => text)).toEqual(['Chị B để lại số trên web. Mua nhà', 'Anh A muốn mua']);
  expect(news[0].who).toBe('Lan chăm');
});

test('a day with many new numbers does not hide from the owner who is coming to see a home', () => {
  const person = (name, note) => ({ name, carer: 'Lan', hist: [pressed(note, 0)] });
  const added = ['Anh A', 'Chị B', 'Cô C'].map((name) => person(name, 'Khách tự bấm: để lại số trên web. Mua nhà'));
  const news = visits.customerNews([...added, person('Chú D', 'Khách tự bấm: sẽ tới xem lúc 09:30 ngày 03/01')]);
  expect(news.map(({ text }) => text.slice(0, 5).trim())).toEqual(['Anh A', 'Chú D', 'Chị B', 'Cô C']);
});
