import { expect, test } from 'vitest';
import { monthlyPayment } from '../src/modules/customer/rules.js';
import { CUSTOMER_TYPES, DEPOSIT_ADVICE, GUIDES, HOME_PAPERS } from '../src/modules/customer/screens.js';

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

/* The rule itself moved to the server, with its tests: customer-rules.test.mjs and customer-links.test.mjs there. */
test('the advice of the sample fits the papers of the sample', () => {
  const done = HOME_PAPERS.filter((paper) => paper.status === 'done').length;
  expect(DEPOSIT_ADVICE.detail).toContain(`${done} trên ${HOME_PAPERS.length}`);
  expect(DEPOSIT_ADVICE.isReady).toBe(done === HOME_PAPERS.length);
});

test('money is worked out right', () => {
  expect(monthlyPayment(2100, 20, 9)).toBeCloseTo(18.89, 2);
  expect(monthlyPayment(1200, 10, 0)).toBe(10);
  expect(monthlyPayment(0, 20, 9)).toBe(0);
});
