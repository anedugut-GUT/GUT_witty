import { expect, test } from 'vitest';
import { ANSWER_GROUPS, CUSTOMER_TYPES, GUIDES } from '../src/modules/customer/screens.js';

const count = (text, pattern) => (text.match(pattern) ?? []).length;
const stateWith = (fields) => ({ chosen: new Set(), isAfterVisit: false, isJourneyOpen: false, ...fields });
const everyScreen = Object.entries(CUSTOMER_TYPES).flatMap(([type, customer]) =>
  Object.keys(customer.tabs).flatMap((tab) => [false, true].map((isAfterVisit) => [type, tab, isAfterVisit])),
);

test.each(everyScreen)('%s, %s, after the visit: %s has one answer and at most one main button', (type, tab, isAfterVisit) => {
  for (const chosen of [[], ...ANSWER_GROUPS.flat().map((id) => [id])]) {
    const screen = CUSTOMER_TYPES[type][tab](stateWith({ isAfterVisit, chosen: new Set(chosen) }));
    expect(count(screen, /<h2>/g)).toBe(1);
    expect(count(screen, /class="main-button"/g)).toBeLessThanOrEqual(1);
    expect(screen).not.toContain('undefined');
  }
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
