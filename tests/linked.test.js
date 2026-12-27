import { expect, test } from 'vitest';
import { greet } from '../src/modules/customer/customer-page.js';
import { listDecisions } from '../src/modules/customer/decisions.js';
import { escapeAll, readLinkCode } from '../src/modules/customer/link.js';
import { MESSAGES } from '../src/modules/customer/messages.js';
import { formatMoment } from '../src/modules/customer/moments.js';
import { SAMPLE_VIEWS } from './customer-views.js';
import { count, draw, drawOpen, idsIn, newState, openAll } from './customer-page-helpers.js';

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
/* ---- A table of states: every one of them keeps the same rules ---- */

const cross = (table) =>
  Object.entries(table).reduce((rows, [key, values]) => rows.flatMap((row) => values.map((value) => ({ ...row, [key]: value }))), [{}]);
const viewings = [
  null,
  buyer.viewing,
  { ...buyer.viewing, state: 'agreed' },
  { ...buyer.viewing, state: 'agreed', isPast: true },
  { ...buyer.viewing, isPast: true },
  { ...buyer.viewing, state: 'homeOwnerBusy' },
  { ...buyer.viewing, state: 'cancelled' },
];
/* A view says only how far the deal is here. The names of its steps follow the line and the role, as the server sends them. */
const STEP_IDS = {
  sale: ['contract', 'loan', 'tax', 'transfer', 'keys'],
  rental: ['contract', 'payment', 'keys'],
  homestay: ['contract', 'setup', 'listing', 'keys'],
};
const dealIn = (line, state) =>
  state && STEP_IDS[line].map((id) => ({ id, state, day: state === 'waiting' ? '' : '2026-12-20', who: 'both' }));
const deals = [null, 'waiting', 'working', 'done'];
const leases = [null, { end: '2027-02-12', wish: '' }, { end: '2027-02-12', wish: 'leave' }, { end: '2027-12-01', wish: '' }];
const repairLists = [[], [{ id: 'a', day: '2026-12-20', place: 'water', state: 'sent', doneOn: '', text: 'Vòi hỏng' }]];
const handovers = [
  null,
  { mark: 'm', seenOn: '', items: [{ name: 'Số điện', value: '12' }] },
  { mark: 'm', seenOn: '2026-12-26', items: [] },
];
const requests = { stopContact: '', correct: '', delete: '' };

const table = {
  'buyer and renter before the deposit': cross({
    base: [buyer, renter],
    step: ['before', 'viewed'],
    viewing: viewings,
    offer: [null, ...offers],
    opinion: ['', 'wantsHome', 'needsTime', 'notSuitable'],
  }).map(({ base, ...fields }) => ({ ...base, requests, ...fields })),
  'buyer and renter from the deposit on': cross({
    base: [buyer, renter],
    step: ['deposited', 'signed', 'movedIn'],
    deal: deals,
    handover: handovers,
    lease: leases,
    repairs: repairLists,
  }).map(({ base, deal, ...fields }) => ({
    ...base,
    requests,
    wishes: {},
    ...fields,
    deal: dealIn(base.role === 'renter' ? 'rental' : 'sale', deal),
  })),
  'home owner': cross({
    line: ['Mua bán', 'Cho thuê', 'Homestay'],
    viewings: [[], homeOwner.viewings, [{ at: times[0], state: 'waiting' }]],
    offers: [[], ...offers.map((offer, index) => [{ ...offer, key: `k${index}` }])],
    deal: deals,
    lease: leases.slice(0, 3),
    repairs: repairLists,
  }).map(({ line, deal, ...fields }) => ({
    ...homeOwner,
    home: { ...homeOwner.home, line },
    requests,
    ...fields,
    deal: dealIn(line === 'Homestay' ? 'homestay' : line === 'Cho thuê' ? 'rental' : 'sale', deal),
  })),
  'named cases': Object.values(cases),
  'views of the sample': Object.values(SAMPLE_VIEWS).flatMap((moments) => Object.values(moments)),
};

function checkScreen(screen, label) {
  expect(count(screen, /<h2>/g), label).toBe(1);
  expect(count(screen, /id="now"/g), label).toBe(1);
  expect(count(screen, /class="main-button"/g), label).toBeLessThanOrEqual(1);
  expect(screen, label).not.toMatch(/undefined|null|NaN|Invalid|\[object/);
  expect(screen, label).not.toMatch(/sẽ (gọi|liên hệ)/);
  const ids = idsIn(screen, / id="([^"]+)"/g);
  expect(ids.filter((id, index) => ids.indexOf(id) !== index).join(), label).toBe('');
}

test.each(Object.keys(table))(
  '%s: one answer, at most one main button, no holes, no double ids, closed, open and asked',
  (name) => {
    table[name].forEach((view, index) => {
      const label = `${name} #${index} ${JSON.stringify(view).slice(0, 600)}`;
      const open = openAll(view);
      const opened = draw(view, newState({ open }));
      checkScreen(draw(view), label);
      checkScreen(opened, label);
      for (const asking of new Set(idsIn(opened, /data-ask="([^"]+)"/g)))
        checkScreen(draw(view, newState({ open, asking })), `${asking} ${label}`);
    });
  },
  60_000,
);

/* ---- Typed words ---- */

const KEPT_WORDS = new Set(
  `buyer renter homeOwner before viewed deposited signed movedIn waiting agreed accepted refused countered withdrawn cancelled homeOwnerBusy
  done working skipped problem planning title mortgage contract loan tax transfer keys payment setup listing company customer both bank
  notary taxOffice water power roof door machine other sent stay leave unsure wantsHome needsTime notSuitable Homestay`.split(/\s+/),
);

test('typed words can never become code, inside text or inside an attribute', () => {
  const attack = `"><img src=x onerror=alert(1)>' onclick='alert(2)`;
  const poison = (value) => {
    if (typeof value === 'string') return /^\d{4}-\d\d/.test(value) || KEPT_WORDS.has(value) ? value : value + attack;
    if (Array.isArray(value)) return value.map(poison);
    return value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, poison(item)])) : value;
  };
  for (const view of Object.values(table).flatMap((views) => views.filter((_, index) => index % 7 === 0))) {
    const safe = escapeAll(poison(view));
    const open = openAll(safe);
    const opened = draw(safe, newState({ open }));
    const asked = idsIn(opened, /data-ask="([^"]+)"/g).map((asking) => draw(safe, newState({ open, asking })));
    for (const screen of [opened, ...asked, greet(safe)]) {
      expect(screen).not.toMatch(/<img src=x/);
      expect(screen).not.toMatch(/['"] ?on(error|click)=/);
    }
  }
});

/* ---- Promises ---- */

const unsuitable = { ...buyer, step: 'viewed', viewing: null, opinion: 'notSuitable' };

test('the wish to buy never sounds like a reservation, and can be taken back', () => {
  const screen = draw(cases['buyer after the visit, opinion "wantsHome"']);
  expect(screen).toContain('Chưa giữ chỗ');
  expect(screen).not.toMatch(/Đã giữ/);
  for (const opinion of ['needsTime', 'notSuitable']) expect(screen).toContain(`data-opinion="${opinion}"`);
});

test('cancelling, being busy, refusing, withdrawing an accepted price and opening kept days ask a second time', () => {
  const homestay = SAMPLE_VIEWS.homestay.before;
  for (const [view, asking, action] of [
    [cases['buyer, viewing agreed'], 'cancel', 'data-action="cancelViewing"'],
    [homeOwner, 'busy-202701030930', 'data-action="closeTime" data-at="2027-01-03T09:30"'],
    [cases['home owner, an offer waits'], 'refuse-offer', 'data-action="answerOffer" data-offer="a1" data-answer="refuse"'],
    [cases['buyer, offer accepted'], 'withdraw-offer', 'data-action="withdrawOffer"'],
    [homestay, 'open-2027-02-05', 'data-action="openDays"'],
  ]) {
    expect(drawOpen(view)).not.toContain(action);
    expect(drawOpen(view, { asking })).toContain(action);
  }
});

test('a booked time is reported busy in its own place, not at another viewing', () => {
  const view = {
    ...homeOwner,
    openTimes: times.map((at) => ({ at, isBooked: true })),
    viewings: times.map((at) => ({ at, state: 'agreed' })),
  };
  expect(drawOpen(view)).not.toContain('data-sure');
  const asked = drawOpen(view, { asking: 'busy-202701031500' });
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
  const direct = 'data-action="chooseHome"';
  expect(draw(unsuitable)).toContain(direct);
  for (const lost of [{ offer: offers[1] }, { viewing: { ...buyer.viewing, state: 'agreed' } }]) {
    const view = { ...unsuitable, ...lost };
    expect(drawOpen(view)).not.toContain(direct);
    expect(drawOpen(view, { asking: 'choose-home-0' })).toContain(direct);
    expect(drawOpen(view, { asking: 'choose-compared' })).toContain(direct);
  }
});

test('after the deposit nobody is told to wait with the deposit', () => {
  for (const step of ['deposited', 'signed', 'movedIn'])
    expect(drawOpen({ ...renter, step })).not.toMatch(/nên đặt cọc|để đặt cọc|sau khi xem/);
});

test('a home that is not approved offers no button that would always fail', () => {
  const screen = drawOpen(cases['buyer, home not approved yet']);
  expect(screen).not.toContain('data-action="bookViewing"');
  expect(screen).not.toContain('data-action="sendOffer"');
});

test('a cut off link is a broken link, not the sample', () => {
  expect(readLinkCode('#link=')).toBe('');
  expect(readLinkCode('#Link=abc-_1&utm=x')).toBe('abc-_1');
  expect(readLinkCode('#renter')).toBe(null);
  expect(readLinkCode('')).toBe(null);
});

test('the loan never goes above the price', () => {
  expect(drawOpen(buyer, { pay: 'loan' })).toContain('min="0" max="3400"');
  expect(drawOpen(buyer, { pay: 'loan', own: 1100 })).toContain('value="1100"');
});

test('nobody is taken for someone who needs a loan', () => {
  expect(drawOpen(buyer)).not.toMatch(/Mỗi tháng trả|lãi 9%/);
  const once = drawOpen(buyer, { pay: 'once' });
  expect(once).toContain('Bạn cần sẵn <b>3,419 tỷ</b>');
  expect(once).not.toMatch(/Mỗi tháng trả|id="own"/);
  const { deposit } = SAMPLE_VIEWS.buyer;
  const paidAtOnce = { ...deposit, deal: deposit.deal.map((step) => (step.id === 'loan' ? { ...step, state: 'skipped' } : step)) };
  expect(draw(paidAtOnce)).toMatch(/bước 2 trên 4[\s\S]*Ngân hàng cho vay[\s\S]*Không cần/);
});

test('the price button says exactly what it sends', () => {
  expect(drawOpen(buyer, { offerPrice: 3250 })).toMatch(/data-price="3250"[^>]*>Gửi mức 3,25 tỷ/);
  expect(drawOpen(buyer, { offerPrice: 3405 })).toMatch(/data-price="3405"[^>]*>Gửi mức 3,405 tỷ/);
});

test('times are shown as the server wrote them', () => {
  expect(formatMoment('2027-01-03T09:30')).toBe('Chủ nhật, 9:30');
  expect(formatMoment('2027-01-04T17:05')).toBe('Thứ Hai, 17:05');
});

test('a free time is booked with one press, and an agreed visit can be kept or sent to the family', () => {
  expect(draw(cases['buyer, viewing cancelled'])).toContain('data-action="bookViewing" data-at="2027-01-03T15:00"');
  const agreed = draw(cases['buyer, viewing agreed']);
  expect(agreed).toContain('data-calendar');
  expect(agreed).toContain('data-family');
});

test('every message screen says what to do next', () => {
  expect(MESSAGES.offline).toContain('data-retry');
  expect(MESSAGES.failed).toContain('data-retry');
  expect(MESSAGES.closed).toContain('link mới');
  for (const screen of Object.values(MESSAGES)) expect(count(screen, /<h1>/g)).toBe(1);
});

test('a person can stop the calls, ask for a correction or deletion, and sees what was sent', () => {
  const none = { stopContact: '', correct: '', delete: '' };
  for (const view of [buyer, homeOwner]) {
    const first = drawOpen({ ...view, requests: none });
    for (const request of ['stopContact', 'correct']) expect(first).toContain(`data-request="${request}"`);
    expect(first).not.toContain('data-request="delete"'); // deletion asks once more
    expect(drawOpen({ ...view, requests: none }, { asking: 'delete-data' })).toContain('data-request="delete"');
    const sent = drawOpen({ ...view, requests: { stopContact: '2026-12-27', correct: '2026-12-27', delete: '2026-12-27' } });
    expect(sent).toContain('data-request="allowContact"');
    expect(sent).not.toMatch(/data-request="(stopContact|correct|delete)"/);
  }
});

test('a borrowed picture says so and names its author, real photos of the home take its place', () => {
  const withPhotos = (photos) => draw({ ...buyer, home: { ...home, photos } });
  const borrowed = withPhotos([]);
  expect(borrowed).toContain('Ảnh minh họa');
  expect(borrowed).toMatch(/Nguồn: <a href="[^"]+" target="_blank" rel="noopener">[^<]+<\/a>/);
  const real = withPhotos(['0a1b2c3d-0000-4000-8000-000000000001', '0a1b2c3d-0000-4000-8000-000000000002']);
  expect(real).not.toContain('Ảnh minh họa');
  expect(count(real, /data-size="full"/g)).toBe(2);
});

test('homes without a price show no number and break nothing', () => {
  const view = cases['buyer after the visit, opinion "wantsHome"'];
  const other = { ...view.home, id: 'MB-99', price: null };
  for (const sample of [
    { ...view, otherHomes: [other, view.home] },
    { ...view, home: { ...view.home, price: null }, costs: null, otherHomes: [other] },
  ])
    expect(drawOpen(sample)).not.toMatch(/null|undefined|NaN/);
});

test('an offer on a home somebody else took can still be read and taken back, and nothing else', () => {
  for (const offer of offers.filter(({ state }) => ['waiting', 'accepted', 'countered'].includes(state))) {
    const screen = drawOpen({ ...buyer, offer, home: { ...buyer.home, isTaken: true } });
    expect(screen).toContain('id="price-offer"');
    expect(screen).toContain('data-action="withdrawOffer"');
    expect(screen).not.toMatch(/data-action="(sendOffer|acceptReply)"/);
  }
});

test('a cancelled time that is over cannot be taken back', () => {
  const cancelled = (isPast) => draw({ ...buyer, whyNoTimes: '', viewing: { ...buyer.viewing, state: 'cancelled', isPast } });
  expect(cancelled(false)).toContain('id="take-back"');
  expect(cancelled(true)).not.toContain('id="take-back"');
});

test('moving on asks twice while the agent waits for an answer about a time', () => {
  const view = { ...buyer, offer: null, viewing: { ...buyer.viewing, state: 'waiting', isPast: false } };
  expect(drawOpen(view)).not.toContain('data-action="chooseHome"');
  expect(drawOpen(view, { asking: 'choose-compared' })).toContain('data-action="chooseHome"');
});

test('the owner can say busy about a time the agent agreed on, also when it was never opened', () => {
  const at = '2027-01-04T08:15';
  const view = { ...homeOwner, openTimes: [], viewings: [homeOwner.viewings[0], { at, state: 'agreed' }] };
  expect(drawOpen(view)).toContain('data-ask="busy-202701040815"');
  expect(drawOpen(view, { asking: 'busy-202701040815' })).toMatch(/data-action="closeTime" data-at="2027-01-04T08:15" data-sure="true"/);
});
