import { expect, test } from 'vitest';
import { buyingCosts, depositAdvice, monthlyPayment } from '../src/modules/customer/rules.js';
import { CUSTOMER_TYPES, GUIDES, HOME_PAPERS } from '../src/modules/customer/screens.js';

const count = (text, pattern) => (text.match(pattern) ?? []).length;
const stateWith = (fields) => ({
  chosen: new Set(),
  open: new Set(),
  visitTime: 0,
  freeTimes: new Set(),
  loan: { own: 1500, years: 20, rate: 9 },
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
  expect(screen).toContain('<h2>Chủ nhật, 9:00</h2>');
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
