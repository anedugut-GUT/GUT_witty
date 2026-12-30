/* The goal of the shared book: no customer is forgotten, and none leaves the company. */
import { beforeEach, expect, test, vi } from 'vitest';

const inbox = vi.hoisted(() => ({ sale: [], lead: [] }));
vi.mock('../src/shared/frame.js', async () => ({ sharedBook: (await import('../src/shared/book/index.js')).sharedBook, inbox }));
vi.mock('../src/modules/owner/view.js', () => ({ toast: () => {} }));
vi.stubGlobal('parent', { FEED: [] });
vi.stubGlobal('document', { addEventListener() {} });
const { sharedBook: book } = await import('../src/shared/book/index.js');
const { customersToRemind, isReminded, lateCustomers, slippingCustomers } = await import('../src/modules/owner/company-state.js');
const { coachingMessage, coachingOn, daysSinceReminder, whySlipping } = await import('../src/modules/owner/reminders.js');
const { TOMORROW, comingVisits, contracts, training } = await import('../src/modules/owner/morning.js');
const { morningCard, morningScreen } = await import('../src/modules/owner/screens/morning.js');
const { customerListScreen } = await import('../src/modules/owner/screens/customer-list.js');
const { coachingScreen } = await import('../src/modules/owner/screens/staff.js');

const daysAgo = (days) => new Date(book.TODAY.getFullYear(), book.TODAY.getMonth(), book.TODAY.getDate() - days);
const dayText = (days) => book.visits.dayText(daysAgo(days));
const remind = (names, to, days) =>
  inbox.sale.push({ to, kind: 'reminder', _day: dayText(days), text: `Chủ công ty nhắc: gọi lại ${names}. Gọi rồi thì ghi vào sổ nhé.` });
const late = () =>
  lateCustomers().find((customer) => !book.needsNewAgent(customer) && book.quietDays(customer) > 3 && book.quietDays(customer) < 14);
beforeEach(() => (inbox.sale.length = 0));

test('a reminder is still known after the page was opened again, for every name in it', () => {
  const customer = late();
  remind(`Chị Khác, ${customer.name}`, customer.carer, 0);
  expect(isReminded(customer)).toBe(true);
  expect(customersToRemind()).not.toContain(customer);
  inbox.sale.length = 0;
  remind(`${customer.name} Lan`, customer.carer, 0); // somebody else whose name starts the same
  remind(customer.name, 'Một sale khác', 0);
  expect(isReminded(customer)).toBe(false);
});

test('a reminder that did not help for two days brings the customer back to the owner', () => {
  const customer = late();
  expect(whySlipping(customer)).toBe('');
  remind(customer.name, customer.carer, 1);
  expect([whySlipping(customer), isReminded(customer)]).toEqual(['', true]);
  inbox.sale.length = 0;
  remind(customer.name, customer.carer, 2);
  expect(whySlipping(customer)).toBe(`Nhắc 2 ngày trước, ${customer.carer} vẫn chưa ghi`);
  expect(isReminded(customer)).toBe(false);
  expect(slippingCustomers()).toContain(customer);
  expect(customerListScreen('slipping')).toContain(`data-go="changeAgent:${customer.id}"`);
});

test('a talk after the reminder settles it', () => {
  const customer = late();
  remind(customer.name, customer.carer, 3);
  customer.hist.push({ date: daysAgo(1), who: customer.carer, channel: 'Gọi', said: 'ok', mood: 0, signals: [] });
  expect([daysSinceReminder(customer), whySlipping(customer)]).toEqual([-1, '']);
  customer.hist.pop();
});

test('two weeks without a word is enough, whoever was reminded, but not for customers who wait for a new agent', () => {
  for (const customer of lateCustomers()) {
    const isSilent = book.quietDays(customer) >= 14 && !book.needsNewAgent(customer);
    expect(Boolean(whySlipping(customer)), customer.id).toBe(isSilent);
  }
});

test('the morning shows the viewings of today first, then those of tomorrow, never a cancelled one', () => {
  const [one, two, three] = book.CUSTOMERS.filter((customer) => customer.homeId && book.stageOf(customer) < 4);
  Object.assign(one, { viewingAt: `${book.visits.dayText(TOMORROW)}T08:00`, viewingState: 'Khách đã nhận' });
  Object.assign(two, { viewingAt: `${dayText(0)}T09:30`, viewingState: '' });
  Object.assign(three, { viewingAt: `${dayText(0)}T07:00`, viewingState: 'Khách đã hủy' });
  expect(comingVisits().map(({ customer, isToday, time }) => [customer.id, isToday, time])).toEqual([
    [two.id, true, '9:30'],
    [one.id, false, '8:00'],
  ]);
  expect(morningCard()).toContain('Sớm nhất 9:30');
  expect(morningScreen('visits')).toContain('khách chưa trả lời');
  for (const customer of [one, two, three]) Object.assign(customer, { viewingAt: '', viewingState: '' });
});

test('contracts: a missed day first, then by day, and a deposit without a day is never left out', () => {
  const paid = book.CUSTOMERS.filter((customer) => book.stageOf(customer) === 4);
  expect(
    contracts()
      .map(({ customer }) => customer.id)
      .sort(),
  ).toEqual(paid.map(({ id }) => id).sort());
  paid[0].dealSteps = `contract|working|${dayText(1)}|notary`;
  expect(contracts()[0]).toMatchObject({ customer: paid[0], isMissed: true });
  expect(morningScreen('signing')).toContain('Quá ngày');
  paid[0].dealSteps = `contract|working|${dayText(-20)}|notary`;
  expect(contracts().map(({ customer }) => customer)).not.toContain(paid[0]);
  paid[0].dealSteps = '';
});

test('an agent hears about the training, and the owner sees it that morning', () => {
  const [{ name }] = training().needHelp;
  inbox.sale.push({ to: name, kind: 'reminder', text: coachingMessage(TOMORROW) });
  expect(coachingOn(TOMORROW)).toEqual([{ name, time: '9:00' }]);
  expect(training().needHelp.map((person) => person.name)).not.toContain(name);
  expect(coachingScreen(name)).toContain('Đã hẹn');
  inbox.sale[0].text = coachingMessage(book.TODAY);
  expect(training().planned).toEqual([{ name, time: '9:00' }]);
  expect(morningScreen('team')).toContain('9:00');
});
