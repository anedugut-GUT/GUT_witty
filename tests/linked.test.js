import { expect, test } from 'vitest';
import { escapeAll } from '../src/modules/customer/link.js';
import { MESSAGE_SCREENS, describeTabs, drawScreen, greet, guidesOf } from '../src/modules/customer/linked-screens.js';
import { formatMoment } from '../src/modules/customer/moments.js';

const count = (text, pattern) => (text.match(pattern) ?? []).length;
const idsIn = (screen, pattern) => [...screen.matchAll(pattern)].map((match) => match[1]);
const newState = (fields) => ({
  tab: 'visit',
  open: new Set(),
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
  const pressed = (view, id) => [drawScreen(newState(), view), drawScreen(newState({ open: new Set([id]) }), view)];
  for (const [view, id, action] of [
    [cases['buyer, viewing agreed'], 'cancel', 'cancelViewing'],
    [homeOwner, 'busy', 'closeTime'],
    [cases['home owner, an offer waits'], 'refuse-offer', 'answerOffer" data-offer="a1" data-answer="refuse'],
  ]) {
    const [before, after] = pressed(view, id);
    expect(before).not.toContain(`data-action="${action}`);
    expect(after).toContain(`data-action="${action}`);
  }
});

test('the price button says exactly what it sends', () => {
  const screen = drawScreen(newState({ tab: 'home', open: new Set(['price-offer']), offerPrice: 3250 }), buyer);
  expect(screen).toMatch(/data-price="3250"[^>]*>Gửi mức 3,25 tỷ/);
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
