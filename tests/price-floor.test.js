/* Nothing under the floor price goes on, and no customer hears a yes, before the owner of the company said yes. */
import { beforeEach, expect, test, vi } from 'vitest';

const shared = vi.hoisted(() => ({
  inbox: { sale: [], lead: [] },
  toasts: [],
  state: { visitForm: null, current: '', homeId: '', chat: false },
}));
vi.mock('../src/shared/frame.js', async () => ({
  sharedBook: (await import('../src/shared/book/index.js')).sharedBook,
  inbox: shared.inbox,
}));
vi.mock('../src/modules/sale/state.js', async () => {
  const { sharedBook } = await import('../src/shared/book/index.js');
  return {
    book: sharedBook,
    CURRENT_AGENT: 'Minh',
    state: shared.state,
    stageOf: sharedBook.stageOf,
    currentCustomer: () => sharedBook.findCustomer(shared.state.current),
  };
});
vi.mock('../src/modules/sale/view.js', () => ({ render: () => {}, addToFeed: () => {}, toast: (text) => shared.toasts.push(text) }));
vi.mock('../src/modules/owner/view.js', () => ({ toast: () => {} }));
vi.stubGlobal('parent', { FEED: [] });
const { sharedBook: book } = await import('../src/shared/book/index.js');
const { pressVisit } = await import('../src/modules/sale/visits.js');
const { visitSheet } = await import('../src/modules/sale/sheets/visit-sheet.js');
const { customerVisitCard } = await import('../src/modules/sale/screens/visits.js');
const { handleHandover } = await import('../src/modules/owner/handover.js');
const { askForPrice, isWaitingForPrice } = await import('../src/modules/sale/price-approval.js');

const { inbox, state, toasts } = shared;
let home, customer;
const priceCheck = (offer = '') => book.depositChecks(customer, home.id, offer).at(-1);
const press = (visit, data = {}) => pressVisit({ visit, ...data });
const ownerAnswers = (word) => handleHandover({ dataset: { [word]: String(inbox.lead.length) } });

beforeEach(() => {
  inbox.sale.length = inbox.lead.length = toasts.length = 0;
  home = {
    id: 'MB-T1',
    name: 'Nhà thử',
    line: 'MB',
    step: 3,
    agent: 'Lan',
    price: 3.4,
    ownerPrice: 3.4,
    floorPrice: 3.3,
    history: [],
    photos: [],
  };
  Object.assign(home, { mortgage: 'Không', papersSeen: 'Có', planningStatus: 'Không vướng' });
  customer = {
    id: 'KH-T1',
    name: 'Anh Tuấn',
    line: 'MB',
    carer: 'Minh',
    homeId: home.id,
    hist: [],
    offerPrice: 3,
    offerState: 'Chờ chủ nhà',
  };
  book.HOMES.push(home);
  book.CUSTOMERS.push(customer);
  state.current = customer.id;
  state.visitForm = null;
  return () => {
    book.HOMES.pop();
    book.CUSTOMERS.pop();
  };
});

test('a deposit after an accepted offer is taken at that price, never at the asking price', () => {
  customer.offerState = 'Chủ nhà đồng ý';
  expect(priceCheck()).toMatchObject({ ok: false, priceToApprove: 3 });
  customer.offerPrice = 3.35;
  expect(priceCheck()).toMatchObject({ ok: true, value: 3.35 });
});

test('while an offer waits for an answer nobody knows the price, so the agent has to write it', () => {
  expect(priceCheck()).toMatchObject({ ok: false, text: 'Khách và chủ nhà chưa chốt giá' });
  expect(priceCheck('3,4 tỷ')).toMatchObject({ ok: true, value: 3.4 });
  customer.offerState = 'Khách đã rút';
  expect(priceCheck()).toMatchObject({ ok: true, value: 3.4 });
});

test('"3 tỷ 50 triệu" is 3,05 and stays below the floor', () => {
  expect(priceCheck('3 tỷ 50 triệu')).toMatchObject({ ok: false, priceToApprove: 3.05, priceText: '3,05 tỷ' });
});

test('an uneven price is asked once, approved as it is, and then taken', () => {
  const check = priceCheck('3.255.500.000');
  expect(check).toMatchObject({ ok: false, priceToApprove: 3.2555, priceText: '3,2555 tỷ' });
  expect(askForPrice(customer, home, check)).toBe(true);
  expect(isWaitingForPrice(customer.id, home.id, 3.2555)).toBe(true);
  expect(askForPrice(customer, home, check)).toBe(false);
  expect(inbox.lead).toHaveLength(1);
  ownerAnswers('ok');
  expect(priceCheck('3.255.500.000')).toMatchObject({ ok: true, value: 3.2555 });
  expect(priceCheck('3.255.499.000').ok).toBe(false);
});

test('one dong below the floor is below the floor', () => {
  expect(priceCheck('3.299.999.000')).toMatchObject({ ok: false, priceText: '3,299999 tỷ' });
});

test('an uneven rent goes the same way', () => {
  Object.assign(home, { line: 'CT', rent: 8, floorPrice: '7,6', price: 0.008 });
  Object.assign(customer, { line: 'CT', offerPrice: '', offerState: '' });
  const check = priceCheck('7.456.700');
  expect(check).toMatchObject({ ok: false, priceToApprove: 7.4567 });
  askForPrice(customer, home, check);
  ownerAnswers('ok');
  expect(priceCheck('7.456.700')).toMatchObject({ ok: true, value: 7.4567 });
});

test('the customer hears no yes to a price below the floor before the owner of the company said yes', () => {
  press('acceptOffer');
  expect(visitSheet()).toContain('gửi chủ công ty duyệt');
  expect(visitSheet()).not.toContain('Đúng, báo khách');
  press('saveAnswer');
  expect(customer.offerState).toBe('Chờ chủ nhà');
  expect(inbox.lead).toHaveLength(1);
  expect(inbox.lead[0]).toMatchObject({ by: 'Minh', priceFor: customer.id, to: home.id });
  expect(customerVisitCard(customer)).toContain('chờ chủ công ty duyệt');

  press('acceptOffer');
  press('saveAnswer');
  expect(inbox.lead).toHaveLength(1);

  ownerAnswers('ok');
  expect(customerVisitCard(customer)).toContain('Chủ công ty đã duyệt mức này');
  press('acceptOffer');
  expect(visitSheet()).toContain('Đúng, báo khách');
  press('saveAnswer');
  expect(customer.offerState).toBe('Chủ nhà đồng ý');
  expect(priceCheck()).toMatchObject({ ok: true, value: 3 });
});

test('when the owner of the company says no, the customer still hears nothing', () => {
  press('acceptOffer');
  press('saveAnswer');
  ownerAnswers('no');
  press('acceptOffer');
  expect(visitSheet()).not.toContain('Đúng, báo khách');
  expect(customer.offerState).toBe('Chờ chủ nhà');
});

test('an answer with another price below the floor waits too, and keeps every digit', () => {
  press('counterOffer');
  state.visitForm.typed = '3 tỷ 299 triệu 500 nghìn';
  press('saveCounter');
  expect(state.visitForm.reply).toBe(3.2995);
  press('saveAnswer');
  expect(customer.offerState).toBe('Chờ chủ nhà');
  expect(inbox.lead[0].text).toContain('3,2995 tỷ');
});

test('an offer at the floor, and a no, reach the customer at once', () => {
  customer.offerPrice = 3.3;
  press('acceptOffer');
  press('saveAnswer');
  expect(customer.offerState).toBe('Chủ nhà đồng ý');
  Object.assign(customer, { offerPrice: 3, offerState: 'Chờ chủ nhà' });
  press('refuseOffer');
  press('saveAnswer');
  expect(customer.offerState).toBe('Chủ nhà không nhận');
  expect(inbox.lead).toHaveLength(0);
});
