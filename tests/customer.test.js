import { expect, test } from 'vitest';
import { newHomeBook } from '../src/modules/customer/after-deposit.js';
import { newExtras } from '../src/modules/customer/extras.js';
import { calendarFile, calendarTime, familyMessage } from '../src/modules/customer/calendar.js';
import { amount } from '../src/modules/customer/parts.js';
import { buyingCosts, depositAdvice, monthlyPayment, readOffer } from '../src/modules/customer/rules.js';
import { CUSTOMER_TYPES, GUIDES, HOME_PAPERS, VISITS } from '../src/modules/customer/screens.js';

const count = (text, pattern) => (text.match(pattern) ?? []).length;
const stateWith = (fields) => ({
  ...newExtras(),
  ...newHomeBook(),
  topic: '',
  question: '',
  chosen: new Set(),
  open: new Set(),
  visitTime: 0,
  freeTimes: new Set(),
  loan: { own: 1500, years: 20, rate: 9 },
  offer: { step: 'edit', text: '', millions: 0, hasError: false },
  matchTimes: new Map(),
  isAfterVisit: false,
  isJourneyOpen: false,
  ...fields,
});
const idsIn = (screen, pattern) => [...screen.matchAll(pattern)].map((match) => match[1]);
const everyScreen = Object.entries(CUSTOMER_TYPES).flatMap(([type, customer]) =>
  Object.keys(customer.tabs).flatMap((tab) => [false, true].map((isAfterVisit) => [type, tab, isAfterVisit])),
);

test.each(everyScreen)('%s, %s, after the visit: %s has one answer and at most one main button', (type, tab, isAfterVisit) => {
  const customerScreen = CUSTOMER_TYPES[type][tab];
  const first = customerScreen(stateWith({ isAfterVisit }));
  const screens = [
    first,
    ...idsIn(first, /data-choose="([^"]+)"/g).map((id) => customerScreen(stateWith({ isAfterVisit, chosen: new Set([id]) }))),
    ...idsIn(first, /data-expand="([^"]+)"/g).map((id) => customerScreen(stateWith({ isAfterVisit, open: new Set([id]) }))),
  ];
  for (const screen of screens) {
    expect(count(screen, /<h2>/g)).toBe(1);
    expect(count(screen, /class="main-button"/g)).toBeLessThanOrEqual(1);
    expect(screen).not.toContain('undefined');
  }
});

test.each(everyScreen)('%s, %s, after the visit: %s answers by itself instead of promising a call', (type, tab, isAfterVisit) => {
  const customerScreen = CUSTOMER_TYPES[type][tab];
  const open = new Set(idsIn(customerScreen(stateWith({ isAfterVisit })), /data-expand="([^"]+)"/g));
  const screen = customerScreen(stateWith({ isAfterVisit, open, chosen: new Set(['not-suitable']) }));
  expect(screen).not.toMatch(/(Minh|Hà) sẽ (gọi|gửi|tìm|hỏi)/);
  for (const id of open) expect(screen, id).toContain(`id="${id}"`);
});

test.each(everyScreen)('%s, %s, after the visit: %s has something for the guide to point at', (type, tab, isAfterVisit) => {
  const screen = CUSTOMER_TYPES[type][tab](stateWith({ isAfterVisit }));
  expect(GUIDES[tab].some(([id]) => screen.includes(`id="${id}"`))).toBe(true);
});

test('after accepting the visit, the next button is the way there', () => {
  const screen = CUSTOMER_TYPES.buyer.visit(stateWith({ chosen: new Set(['accept']) }));
  expect(screen).toContain('Đã xác nhận');
  expect(screen).toContain('id="directions"');
  expect(screen).not.toContain('id="accept"');
});

test('another time takes effect at once', () => {
  const screen = CUSTOMER_TYPES.buyer.visit(stateWith({ chosen: new Set(['accept']), visitTime: 2 }));
  expect(screen).toContain('Chủ nhật, 03/01</span> <span class="number hour">9:00</span>');
  expect(screen).toContain('Đã xác nhận');
});

test('the advice about the deposit changes only when every paper is done', () => {
  expect(depositAdvice(HOME_PAPERS)).toMatchObject({ isReady: false, text: 'Chưa nên đặt cọc' });
  expect(depositAdvice(HOME_PAPERS.map((paper) => ({ ...paper, status: 'done' }))).isReady).toBe(true);
  expect(depositAdvice(HOME_PAPERS.map((paper) => ({ ...paper, status: 'waiting' }))).detail).toContain('0 trên 3');
});

test('money is worked out right', () => {
  expect(monthlyPayment(2100, 20, 9)).toBeCloseTo(18.89, 2);
  expect(monthlyPayment(1200, 10, 0)).toBe(10);
  expect(monthlyPayment(0, 20, 9)).toBe(0);
  expect(buyingCosts(3600).registration).toBeCloseTo(18);
  expect(buyingCosts(3600).notary).toBeCloseTo(2.5);
  expect(() => buyingCosts(2000)).toThrow(RangeError);
});

test('a visit can be cancelled, and a new time brings it back', () => {
  const picking = CUSTOMER_TYPES.buyer.visit(stateWith({ chosen: new Set(['accept']), open: new Set(['other-time']) }));
  expect(picking).toContain('id="cannot-come"');
  const cancelled = CUSTOMER_TYPES.buyer.visit(stateWith({ chosen: new Set(['cannot-come']) }));
  expect(cancelled).toContain('Chưa có lịch xem');
  expect(cancelled).not.toContain('Thứ Bảy, 9:30');
  expect(cancelled).toContain('Chọn giờ mới');
});

test('every answer after a visit can be taken back', () => {
  for (const id of ['wants-home', 'needs-time', 'not-suitable'])
    expect(CUSTOMER_TYPES.buyer.visit(stateWith({ isAfterVisit: true, chosen: new Set([id]) })), id).toContain('id="undo-opinion"');
  expect(CUSTOMER_TYPES.buyer.visit(stateWith({ isAfterVisit: true }))).not.toContain('undo-opinion');
});

test('the calendar gets the time in Vietnam and a reminder one hour before', () => {
  expect(calendarTime('2027-01-02T09:30')).toBe('20270102T023000Z');
  expect(calendarTime('2027-01-02T06:00')).toBe('20270101T230000Z');
  expect(calendarTime('2027-01-02T09:45', 30)).toBe('20270102T031500Z');
  const file = calendarFile({ title: 'Xem nhà', place: 'Kiệt 12, Hoa Sen', startsAt: '2027-01-02T09:30' });
  expect(file).toContain('LOCATION:Kiệt 12\\, Hoa Sen\r\n');
  expect(file).toContain('TRIGGER:-PT1H');
});

test('the written time and the calendar time of every visit agree', () => {
  const weekdays = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  for (const { times } of Object.values(VISITS))
    for (const [time, date, startsAt] of times) {
      const [day, clock] = startsAt.split('T');
      const [, month, dayOfMonth] = day.split('-');
      expect(date).toBe(`${dayOfMonth}/${month}`);
      expect(time).toBe(`${weekdays[new Date(`${day}T00:00:00Z`).getUTCDay()]}, ${clock.replace(/^0/, '')}`);
    }
});

test('the message to the family has the time and the place, and no link', () => {
  const message = familyMessage({ title: 'Lịch xem nhà', time: 'Thứ Bảy, 9:30', date: '02/01', place: 'Gặp ở đầu kiệt 12 Hoa Sen' });
  expect(message).toBe('Lịch xem nhà: Thứ Bảy, 9:30, ngày 02/01. Gặp ở đầu kiệt 12 Hoa Sen.');
});

test('the number of an amount is set apart from its unit, other text is left alone', () => {
  expect(amount('3,6 tỷ')).toContain('<span class="number">3,6</span> <small>tỷ</small>');
  expect(amount('Khoảng 3,62 tỷ')).toContain('<small>Khoảng </small><span class="number">3,62</span>');
  expect(amount('9 triệu một tháng')).toContain('<span class="number">9</span> <small>triệu một tháng</small>');
  expect(amount('Chưa nên đặt cọc')).toBe('Chưa nên đặt cọc');
  expect(amount('Theo đồng hồ')).toBe('Theo đồng hồ');
});

test('difficult words are explained where they are used', () => {
  const papers = CUSTOMER_TYPES.buyer.papers(stateWith({ open: new Set(HOME_PAPERS.map(({ id }) => id)) }));
  for (const words of ['Đất sắp làm đường', 'Người bán đúng là chủ nhà', 'Chủ nhà không đem nhà đi vay (không thế chấp)'])
    expect(papers).toContain(words);
  const home = CUSTOMER_TYPES.buyer.home(stateWith({ open: new Set(['total-cost']) }));
  expect(home).toContain('Thuế sang tên 0,5% (lệ phí trước bạ)');
});

test('a price can be written the way people say it', () => {
  for (const text of ['3,45', '3.45', '3,45 tỷ', '3450', '3.450 triệu', '3450 tr', '3 tỷ 45', '3tỷ45'])
    expect(readOffer(text, 3600), text).toBe(3450);
  expect(readOffer('3 tỷ 4', 3600)).toBe(3400);
  for (const text of ['', 'abc', '3,4,5', '35', '0', '-3', '3 tỷ 456', '<b>3</b>']) expect(readOffer(text, 3600), text).toBe(null);
});

test('a price is looked at before it is sent, and can be taken back', () => {
  const offerScreen = (offer) =>
    CUSTOMER_TYPES.buyer.home(
      stateWith({ open: new Set(['price-offer']), offer: { text: '', millions: 3450, hasError: false, ...offer } }),
    );
  expect(offerScreen({ step: 'edit' })).not.toContain('send-offer');
  expect(offerScreen({ step: 'edit', text: '"><img src=x>', hasError: true })).not.toContain('<img src=x>');
  expect(offerScreen({ step: 'review' })).toContain('id="send-offer"');
  expect(offerScreen({ step: 'sent' })).toContain('id="withdraw-offer"');
});

test('a home owner invites only into open times, and waits for the customer', () => {
  const picker = (freeTimes) => CUSTOMER_TYPES.homeOwner.visit(stateWith({ open: new Set(['other-time']), freeTimes: new Set(freeTimes) }));
  expect(idsIn(picker([0, 2]), /id="time-(\d)"/g)).toEqual(['0', '1']);
  expect(idsIn(picker([0, 1, 2, 3]), /id="time-(\d)"/g)).toEqual(['0', '1', '2', '3']);
  expect(picker([])).toContain('Chưa mở giờ nào khác');
  const invited = CUSTOMER_TYPES.homeOwner.visit(stateWith({ chosen: new Set(['invite']), visitTime: 1 }));
  expect(invited).toContain('chờ khách nhận');
  expect(invited).not.toContain('Đã đồng ý');
});

test('another home can be booked on the spot', () => {
  const chosen = new Set(['not-suitable']);
  const screen = (fields) => CUSTOMER_TYPES.renter.visit(stateWith({ isAfterVisit: true, chosen, ...fields }));
  expect(screen({})).toContain('data-expand="match-0"');
  expect(screen({ open: new Set(['match-0']) })).toContain('data-match-time="1"');
  expect(screen({ matchTimes: new Map([[0, 1]]) })).toContain('Đã đặt: Chủ nhật, 17:00, 03/01');
});

test('a renter who wants the home is led to signing', () => {
  const contract = (...chosen) => CUSTOMER_TYPES.renter.papers(stateWith({ isAfterVisit: true, chosen: new Set(chosen) }));
  expect(contract()).toContain('Chị chưa cần đóng tiền');
  expect(contract('wants-home')).toContain('Chọn giờ ký hợp đồng');
  expect(contract('wants-home', 'sign-1')).toContain('17:30');
});

test('every place says the same about getting the rent deposit back', () => {
  const sentence = 'Trả nhà đúng hạn, hoặc báo trước 30 ngày, và nhà không hư hỏng thì được trả đủ cọc.';
  const { home, papers, support } = CUSTOMER_TYPES.renter;
  expect(home(stateWith({ open: new Set(['move-in-cost']) }))).toContain(sentence);
  expect(papers(stateWith({ open: new Set(['paper-deposit']) }))).toContain(sentence);
  expect(papers(stateWith({ open: new Set(['paper-contract']) }))).toContain(sentence);
  expect(support(stateWith({ topic: 'deposit', question: 'question-leave' }))).toContain(sentence);
});

test('the questions show topics first, then their questions, then one single answer', () => {
  const { support } = CUSTOMER_TYPES.buyer;
  const count = (screen) => (screen.match(/data-question="question/g) ?? []).length;
  expect(count(support(stateWith({})))).toBe(0);
  expect(count(support(stateWith({ topic: 'deposit' })))).toBe(3);
  const answered = support(stateWith({ topic: 'deposit', question: 'question-deposit' }));
  expect([count(answered), (answered.match(/one-answer/g) ?? []).length]).toEqual([0, 1]);
  expect(answered).toContain('Khi cả 3 giấy');
  // One question in a topic needs no second press.
  expect(support(stateWith({ topic: 'privacy' }))).toContain('one-answer');
});
