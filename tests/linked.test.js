import { expect, test } from 'vitest';
import { newHomeBook } from '../src/modules/customer/after-deposit.js';
import { cardPart, newExtras } from '../src/modules/customer/extras.js';
import { escapeAll, readLinkCode } from '../src/modules/customer/link.js';
import {
  MESSAGE_SCREENS,
  describeCard,
  describeTabs,
  drawScreen,
  greet,
  guidesOf,
  listDecisions,
} from '../src/modules/customer/linked-screens.js';
import { formatMoment } from '../src/modules/customer/moments.js';

const count = (text, pattern) => (text.match(pattern) ?? []).length;
const idsIn = (screen, pattern) => [...screen.matchAll(pattern)].map((match) => match[1]);
const newState = (fields) => ({
  ...newExtras(),
  ...newHomeBook(),
  topic: '',
  question: '',
  tab: 'visit',
  open: new Set(),
  asking: '',
  loan: { own: 1100, years: 20, rate: 9 },
  isJourneyOpen: false,
  offerPrice: null,
  ...fields,
});

const home = {
  id: 'MB-01',
  name: 'Nhà hẻm · Gò Vấp',
  district: 'Gò Vấp',
  price: 3400,
  area: 32,
  rooms: 2,
  toilet: 1,
  floors: 1,
  direction: 'Đông',
  frontage: 'Hẻm 3m',
  furniture: 'Cơ bản',
  isTaken: false,
  isOffered: true,
};
const papers = [
  { id: 'planning', state: 'waiting', checkedOn: '' },
  { id: 'title', state: 'done', checkedOn: '2026-12-21' },
  { id: 'mortgage', state: 'problem', checkedOn: '2026-12-21' },
];
const answers = [{ id: 'buyer-loan', question: 'Tôi vay được không?', answer: 'Ngân hàng quyết.' }];
const times = ['2027-01-03T09:30', '2027-01-03T15:00'];
const buyer = {
  role: 'buyer',
  today: '2026-12-27',
  now: '2026-12-27T14:07',
  person: 'Chị Mỹ Quế',
  agent: 'Lan',
  step: 'before',
  home,
  papers,
  answers,
  viewing: { at: '2027-01-03T09:30', state: 'waiting', isPast: false, place: 'Đầu hẻm' },
  otherHomes: [{ ...home, id: 'MB-08', price: 4800 }],
  opinion: '',
  offer: null,
  freeTimes: times,
  advice: { isReady: false, text: 'Chưa nên đặt cọc', detail: 'Đã kiểm 1 trên 3 giấy.' },
  costs: { price: 3400, registration: 17, notary: 2.4, total: 3419.4 },
};
const renter = {
  ...buyer,
  role: 'renter',
  home: { ...home, id: 'CT-02', price: 15.5 },
  papers: [papers[1]],
  leaseTerm: '12 tháng',
  costs: {
    rent: 15.5,
    depositMonths: 2,
    deposit: 31,
    moveInTotal: 46.5,
    others: [
      { name: 'Rác', amount: '50 nghìn', millions: 0.05 },
      { name: 'Điện, nước', amount: 'Theo đồng hồ', millions: null },
    ],
    monthlyTotal: 15.55,
    notCounted: ['Điện, nước'],
  },
};
const homeOwner = {
  role: 'homeOwner',
  today: buyer.today,
  now: buyer.now,
  home: { ...home, line: 'Mua bán', step: 'Có khách xem' },
  papers,
  answers,
  openTimes: [
    { at: times[0], isBooked: true },
    { at: times[1], isBooked: false },
  ],
  viewings: [{ at: times[0], state: 'agreed' }],
  offers: [],
  opinions: ['needsTime'],
};
const offers = ['waiting', 'accepted', 'refused', 'countered', 'withdrawn'].map((state) => ({
  price: 3300,
  state,
  reply: state === 'countered' ? 3350 : null,
}));

const emptyHome = {
  id: 'MB-01',
  name: '',
  district: '',
  price: null,
  area: '',
  rooms: '',
  toilet: '',
  floors: '',
  direction: '',
  frontage: '',
  furniture: '',
  isTaken: false,
};
const cases = {
  'buyer, viewing waits for an answer': buyer,
  'buyer, viewing agreed': { ...buyer, viewing: { ...buyer.viewing, state: 'agreed' } },
  'buyer, home owner busy': { ...buyer, viewing: { ...buyer.viewing, state: 'homeOwnerBusy' } },
  'buyer, viewing cancelled': { ...buyer, viewing: { ...buyer.viewing, state: 'cancelled' } },
  'buyer, viewing passed without an answer': { ...buyer, viewing: { ...buyer.viewing, isPast: true } },
  'buyer, home not approved yet': {
    ...buyer,
    home: { ...home, isOffered: false },
    freeTimes: [],
    whyNoTimes: 'Công ty chưa duyệt xong giấy của căn này nên chưa nhận lịch xem.',
  },
  'buyer, no viewing and no free time': { ...buyer, viewing: null, freeTimes: [] },
  ...Object.fromEntries(
    ['', 'wantsHome', 'needsTime', 'notSuitable'].map((opinion) => [
      `buyer after the visit, opinion "${opinion}"`,
      { ...buyer, step: 'viewed', viewing: null, opinion },
    ]),
  ),
  ...Object.fromEntries(offers.map((offer) => [`buyer, offer ${offer.state}`, { ...buyer, offer }])),
  ...Object.fromEntries(['deposited', 'signed', 'movedIn'].map((step) => [`renter ${step}`, { ...renter, step }])),
  renter,
  'renter after the visit': { ...renter, step: 'viewed', opinion: 'wantsHome' },
  'buyer without a home': {
    role: 'buyer',
    today: buyer.today,
    now: buyer.now,
    person: 'Anh Phong',
    agent: '',
    step: 'before',
    viewing: null,
    home: null,
    otherHomes: [],
    answers: [],
  },
  'buyer, home taken by someone else': { ...buyer, home: { ...home, isTaken: true }, otherHomes: [] },
  'buyer, nothing written down': {
    ...buyer,
    viewing: { ...buyer.viewing, place: '' },
    agent: '',
    home: emptyHome,
    costs: null,
    answers: [],
    freeTimes: [],
    otherHomes: [],
  },
  'renter, nothing written down': {
    ...renter,
    home: emptyHome,
    leaseTerm: '',
    costs: { rent: null, depositMonths: null, deposit: null, moveInTotal: null, others: [], monthlyTotal: null, notCounted: [] },
  },
  'home owner, someone is coming': homeOwner,
  'home owner, an offer waits': {
    ...homeOwner,
    offers: [
      { key: 'a1', price: 3200, state: 'waiting', reply: null },
      { key: 'b2', price: 3100, state: 'countered', reply: 3300 },
    ],
  },
  'home owner, no news': { ...homeOwner, openTimes: [], viewings: [], opinions: [], answers: [] },
};
const everyScreen = Object.entries(cases).flatMap(([name, view]) => ['visit', 'home', 'papers', 'support'].map((tab) => [name, tab, view]));

test.each(everyScreen)('%s, %s: one answer, at most one main button, no holes', (name, tab, view) => {
  const first = drawScreen(newState({ tab }), view);
  const expandable = idsIn(first, /data-expand="([^"]+)"/g);
  for (const screen of [
    first,
    ...expandable.map((id) => drawScreen(newState({ tab, open: new Set([id]) }), view)),
    drawScreen(newState({ tab, open: new Set(expandable), isJourneyOpen: true }), view),
    ...idsIn(drawScreen(newState({ tab, open: new Set(expandable) }), view), /data-ask="([^"]+)"/g).map((asking) =>
      drawScreen(newState({ tab, open: new Set(expandable), asking }), view),
    ),
  ]) {
    expect(count(screen, /<h2>/g)).toBe(1);
    expect(count(screen, /class="main-button"/g)).toBeLessThanOrEqual(1);
    expect(screen).not.toMatch(/undefined|null|NaN|Invalid|\[object/);
    expect(screen).not.toMatch(/sẽ (gọi|liên hệ)/);
    const ids = idsIn(screen, / id="([^"]+)"/g);
    expect(new Set(ids).size, ids.join()).toBe(ids.length);
  }
  expect(guidesOf(view)[tab].some(([id]) => first.includes(`id="${id}"`))).toBe(true);
  expect(Object.keys(describeTabs(view))).toEqual(['visit', 'home', 'papers', 'support']);
});

test('typed words can never become code, inside text or inside an attribute', () => {
  const attack = `"><img src=x onerror=alert(1)>' onclick='alert(2)`;
  const poison = (value) => {
    if (typeof value === 'string')
      return /^\d{4}-\d\d-\d\d/.test(value) ||
        /^(buyer|renter|homeOwner|before|viewed|waiting|agreed|done|problem|countered|planning|title|mortgage|Mua bán)$/.test(value)
        ? value
        : value + attack;
    if (Array.isArray(value)) return value.map(poison);
    return value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, poison(item)])) : value;
  };
  for (const view of [
    { ...buyer, offer: offers[3] },
    { ...buyer, step: 'viewed' },
    renter,
    { ...homeOwner, offers: [{ key: 'a1', price: 3200, state: 'waiting', reply: null }] },
  ]) {
    const safe = escapeAll(poison(view));
    for (const tab of ['visit', 'home', 'papers', 'support']) {
      const first = drawScreen(newState({ tab }), safe);
      const screen = drawScreen(newState({ tab, open: new Set(idsIn(first, /data-expand="([^"]+)"/g)) }), safe) + greet(safe);
      expect(screen).not.toMatch(/<img src=x/);
      expect(screen).not.toMatch(/['"] ?on(error|click)=/);
    }
  }
});

test('the wish to buy never sounds like a reservation', () => {
  const screen = drawScreen(newState(), cases['buyer after the visit, opinion "wantsHome"']);
  expect(screen).toContain('Chưa giữ chỗ');
  expect(screen).not.toMatch(/Đã giữ/);
});

test('cancelling, being busy and refusing ask a second time', () => {
  const pressed = (view, id) => [drawScreen(newState(), view), drawScreen(newState({ asking: id }), view)];
  for (const [view, id, action] of [
    [cases['buyer, viewing agreed'], 'cancel', 'cancelViewing'],
    [homeOwner, 'busy-202701030930', 'closeTime" data-at="2027-01-03T09:30'],
    [cases['home owner, an offer waits'], 'refuse-offer', 'answerOffer" data-offer="a1" data-answer="refuse'],
  ]) {
    const [before, after] = pressed(view, id);
    expect(before).not.toContain(`data-action="${action}`);
    expect(after).toContain(`data-action="${action}`);
  }
});

test('a booked time is reported busy in its own place, not at another viewing', () => {
  const state = newState({ tab: 'home', open: new Set(['open-times']) });
  const view = {
    ...homeOwner,
    openTimes: times.map((at) => ({ at, isBooked: true })),
    viewings: times.map((at) => ({ at, state: 'agreed' })),
  };
  expect(drawScreen(state, view)).not.toContain('data-sure');
  const asked = drawScreen({ ...state, asking: 'busy-202701031500' }, view);
  expect(idsIn(asked, /data-at="([^"]+)" data-sure/g)).toEqual(['2027-01-03T15:00']);
});

test('a question that is open closes when what it is about changes, and only then', () => {
  const offer = { key: 'a1', price: 2500, state: 'waiting', reply: null };
  const before = { ...homeOwner, offers: [offer] };
  expect(listDecisions({ ...before, now: '2026-12-27T15:00', opinions: [] })).toBe(listDecisions(before));
  expect(listDecisions({ ...before, offers: [{ ...offer, key: 'b2', price: 3400 }] })).not.toBe(listDecisions(before));
  expect(listDecisions({ ...before, viewings: [{ at: times[1], state: 'agreed' }] })).not.toBe(listDecisions(before));
});

test('leaving a home asks twice only when something would be lost', () => {
  const unsuitable = { ...buyer, step: 'viewed', viewing: null, opinion: 'notSuitable' };
  expect(drawScreen(newState(), unsuitable)).toContain('data-action="chooseHome"');
  expect(drawScreen(newState(), { ...unsuitable, offer: offers[1] })).not.toContain('data-action="chooseHome"');
  expect(drawScreen(newState({ asking: 'choose-home-0' }), { ...unsuitable, offer: offers[1] })).toContain('data-action="chooseHome"');
});

test('after the deposit nobody is told to wait with the deposit', () => {
  for (const step of ['deposited', 'signed', 'movedIn']) {
    expect(drawScreen(newState({ tab: 'papers' }), { ...renter, step })).not.toMatch(/cọc<\/h2>|sau khi xem/);
  }
});

test('a home that is not approved offers no button that would always fail', () => {
  const view = cases['buyer, home not approved yet'];
  expect(drawScreen(newState(), view)).not.toContain('data-action="bookViewing"');
  expect(drawScreen(newState({ tab: 'home', open: new Set(['price-offer']) }), view)).not.toContain('data-action="sendOffer"');
});

test('a cut off link is a broken link, not the sample', () => {
  expect(readLinkCode('#link=')).toBe('');
  expect(readLinkCode('#Link=abc-_1&utm=x')).toBe('abc-_1');
  expect(readLinkCode('#renter')).toBe(null);
  expect(readLinkCode('')).toBe(null);
});

test('the loan never goes above the price', () => {
  const screen = drawScreen(newState({ tab: 'home', open: new Set(['loan-question']) }), buyer);
  expect(screen).toContain('min="0" max="3400"');
});

test('the price button says exactly what it sends', () => {
  const screen = drawScreen(newState({ tab: 'home', open: new Set(['price-offer']), offerPrice: 3250 }), buyer);
  expect(screen).toMatch(/data-price="3250"[^>]*>Gửi mức 3,25 tỷ/);
  const odd = drawScreen(newState({ tab: 'home', open: new Set(['price-offer']), offerPrice: 3405 }), buyer);
  expect(odd).toMatch(/data-price="3405"[^>]*>Gửi mức 3,405 tỷ/);
});

test('times are shown as the server wrote them', () => {
  expect(formatMoment('2027-01-03T09:30')).toBe('Chủ nhật, 9:30');
  expect(formatMoment('2027-01-04T17:05')).toBe('Thứ Hai, 17:05');
});

test('every message screen says what to do next', () => {
  expect(MESSAGE_SCREENS.offline).toContain('data-retry');
  expect(MESSAGE_SCREENS.closed).toContain('link mới');
  for (const screen of Object.values(MESSAGE_SCREENS)) expect(count(screen, /<h2>/g)).toBe(1);
});

test('a person can stop the calls, ask for a correction or deletion, and sees what was sent', () => {
  const none = { stopContact: '', correct: '', delete: '' };
  const draw = (requests, fields) =>
    drawScreen(newState({ tab: 'support', open: new Set(['data-contact', 'data-correct', 'data-delete']), ...fields }), {
      ...buyer,
      requests,
    });
  const first = draw(none);
  for (const request of ['stopContact', 'correct']) expect(first).toContain(`data-request="${request}"`);
  expect(first).not.toContain('data-request="delete"'); // deletion asks once more
  expect(draw(none, { asking: 'delete-data' })).toContain('data-request="delete"');
  const sent = draw({ stopContact: '2026-12-27', correct: '2026-12-27', delete: '2026-12-27' });
  expect(sent).toContain('data-request="allowContact"');
  expect(sent).not.toMatch(/data-request="(stopContact|correct|delete)"/);
});

test('real photos of the home take the place of the borrowed picture, which says that it is borrowed', () => {
  const draw = (photos) => drawScreen(newState({ tab: 'home' }), { ...buyer, home: { ...home, photos } });
  expect(draw([])).toContain('Ảnh minh họa');
  const real = draw(['0a1b2c3d-0000-4000-8000-000000000001', '0a1b2c3d-0000-4000-8000-000000000002']);
  expect(real).not.toContain('Ảnh minh họa');
  expect(count(real, /data-size="full"/g)).toBe(2);
});

test('the card for the family never holds a name, an agent, the link or what somebody typed about money', () => {
  const view = { ...cases['buyer after the visit, opinion "wantsHome"'], person: 'Lan Nguyen', agent: 'Minh Tran' };
  const text = JSON.stringify(describeCard(view));
  for (const secret of ['Lan', 'Minh', 'http', 'link=']) expect(text).not.toContain(secret);
  expect(Object.keys(describeCard(view)).sort()).toEqual(['code', 'facts', 'footer', 'papers', 'photoNote', 'price', 'title', 'visit']);
});

test('a quote in the name or district of a home cannot break out of the picture of the card', () => {
  const view = cases['buyer after the visit, opinion "wantsHome"'];
  const bad = { ...view, home: { ...view.home, ...escapeAll({ name: '12 Lê Lợi', district: 'x" style="position:fixed' }) } };
  const card = describeCard(bad);
  expect(JSON.stringify(card)).not.toContain('Lê Lợi');
  const part = cardPart({ card: { facts: JSON.stringify(card), address: 'blob:1' } }, card);
  expect(part).toContain('<img');
  expect(part).not.toContain('" style=');
});

test('homes without a price show no number and break nothing', () => {
  const view = cases['buyer after the visit, opinion "wantsHome"'];
  const other = { ...view.home, id: 'MB-99', price: null };
  const open = new Set(['compare', 'sun']);
  for (const sample of [
    { ...view, otherHomes: [other, view.home] },
    { ...view, home: { ...view.home, price: null }, costs: null, otherHomes: [other] },
  ]) {
    const screen = drawScreen(newState({ tab: 'home', open }), sample);
    expect(screen).not.toMatch(/null|undefined|NaN/);
    expect(describeCard(sample).price).not.toMatch(/null|undefined|NaN/);
  }
});
