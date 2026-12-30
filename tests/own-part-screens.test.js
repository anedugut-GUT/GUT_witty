/* The agent's screens with their own customers only, and with money rows of customers who moved on. */
import { afterAll, beforeEach, expect, test, vi } from 'vitest';
import { fakePage } from './fake-page.js';
import { sharedBook as book } from '../src/shared/book/index.js';

vi.mock('../src/shared/widgets/shrink-photo.js', () => ({ shrinkPhoto: vi.fn() }));

const sample = { customers: book.CUSTOMERS.slice() };
const parent = {
  book,
  BOOK_URL: '/staff/book',
  FEED: [],
  inbox: { sale: [], lead: [] },
  person: { name: 'Lan', role: 'sale' },
  askPhone: vi.fn(),
  requestCustomer: vi.fn(),
};
const elements = fakePage(['scr', 'tab', 'layer', 'phone', 'tour', 'toastL'], parent);
const { state, workAs } = await import('../src/modules/sale/state.js');
const { render } = await import('../src/modules/sale/view.js');
const { leaveCustomers, showSamePhone } = await import('../src/modules/sale/left-customers.js');
await import('../src/modules/sale/events.js');
const { homeGrid } = await import('../src/shared/widgets/home-grid.js');
workAs('Lan');
afterAll(() => vi.unstubAllGlobals());

const screen = () => elements.scr.innerHTML;
const sheet = () => elements.layer.innerHTML;
const toast = () => elements.toastL.innerHTML;
const press = (dataset) => elements.phone.listeners.click({ target: { closest: () => ({ dataset }) } });
const entry = (signals = [], fields = {}) => ({
  ...{ date: book.TODAY, who: 'Lan', channel: 'Gọi', said: '', mood: 0, note: '' },
  signals,
  ...fields,
});
const HOME = Object.assign(
  book.HOMES.find((home) => home.line === 'MB'),
  { step: 2, mortgage: 'Không' },
);
const mine = (id, name, fields = {}) => ({
  ...{ id, name, phone: '0900***131', line: 'MB', carer: 'Lan', previousAgents: [], price: 4, homeId: '', story: '', when: '', loan: '' },
  ...{ from: 'Web', consent: { channel: 'Gọi', date: book.TODAY } },
  hist: [entry()],
  ...fields,
});
const moved = (fields = {}) => ({
  ...{ id: 'K9', name: 'Khách đã chuyển', phone: '', story: '', line: 'MB', carer: 'Minh', previousAgents: ['Lan'] },
  ...{ price: 4, homeId: HOME.id, agreedPrice: 4, finalSplit: { Minh: 0.5, Lan: 0.5 } },
  hist: [entry(['deposit']), entry(['signed'])],
  ...fields,
});
const fill = (list, items) => list.splice(0, list.length, ...items);

beforeEach(() => {
  book.scope.isOwnOnly = true;
  fill(book.CUSTOMERS, [mine('K1', 'Anh Một')]);
  fill(book.MOVED_CUSTOMERS, []);
  fill(book.PHONE_VIEWS, []);
  fill(parent.FEED, []);
  fill(parent.inbox.lead, []);
  Object.assign(state, {
    tab: 'customers',
    current: null,
    homeId: null,
    log: null,
    add: null,
    visitForm: null,
    call: null,
    welcome: false,
  });
  Object.assign(state, { chat: false, hand: false, help: false, filter: 'mine', query: '', refusedDrafts: [], drafts: {} });
  elements.toastL.innerHTML = '';
  vi.stubGlobal('navigator', { userAgent: 'Android', userActivation: { isActive: true } });
});

const showTab = (tab) => {
  state.tab = tab;
  render();
  return screen();
};

test('a customer who moved on shows half of the commission, and nothing to press', () => {
  fill(book.MOVED_CUSTOMERS, [moved()]);
  const commission = showTab('commission');
  expect(commission).toContain('Khách đã chuyển');
  expect(commission).toContain('Phần của bạn: 50%');
  expect(commission).toContain(book.formatMoney((4 * 1.5) / 100 / 2 / 2));
  expect(commission).not.toMatch(/data-(open|dial|act)="K9|data-open/);
});

test('a money row is on no other screen, in no count and in no search', () => {
  const before = ['customers', 'overview', 'potential'].map(showTab);
  fill(book.MOVED_CUSTOMERS, [moved()]);
  expect(['customers', 'overview', 'potential'].map(showTab)).toEqual(before);
  state.tab = 'homes';
  state.homeId = HOME.id;
  render();
  expect(screen()).toContain('Khách của bạn xem căn · 0');
  expect(screen()).not.toContain('Khách đã chuyển');
  press({ open: 'K9' });
  expect(state.current).toBeNull();
});

test('a home held by a customer who moved on is held, and nothing is promised about homes the agent cannot see', () => {
  const [seller] = book.CUSTOMERS;
  expect(book.depositChecks(seller, HOME.id, '')[0].text).toBe('Bạn chưa thấy ai cọc. Bấm lưu thì sổ kiểm lại');
  fill(book.MOVED_CUSTOMERS, [moved({ hist: [entry(['deposit'])] })]);
  expect(book.homeStatus(HOME.id)).toEqual(['warn', 'Đã cọc']);
  expect(book.depositChecks(seller, HOME.id, '')[0]).toMatchObject({ ok: false, kind: 'held' });
  book.scope.isOwnOnly = false;
  fill(book.MOVED_CUSTOMERS, []);
  expect(book.depositChecks(seller, HOME.id, '')[0].text).toBe('Căn chưa có ai cọc');
});

test('the words say "my customers" where only those are counted, and an agent without customers sees no broken numbers', () => {
  expect(showTab('customers')).not.toContain('Bạn khác');
  expect(showTab('overview')).toContain('Khách của tôi');
  fill(book.CUSTOMERS, []);
  expect(showTab('overview')).not.toMatch(/NaN|Cả sổ/);
  homeGrid.sort = 'todo';
  state.showCompanyHomes = true;
  expect(showTab('homes')).toContain('Bạn chưa có khách');
  book.scope.isOwnOnly = false;
  fill(book.CUSTOMERS, sample.customers);
  expect(showTab('customers')).toContain('Bạn khác');
  expect(showTab('overview')).toContain('Cả sổ');
});

test('someone who leaves closes every sheet about them, and only those', () => {
  const [, two] = [book.CUSTOMERS[0], mine('K2', 'Chị Hai')];
  const open = [
    { log: { id: 'K2', signals: [], said: 'Đang gõ' } },
    { current: 'K2', chat: true },
    { current: 'K2', hand: true },
    { visitForm: { kind: 'viewing', customerId: 'K2', at: '' } },
  ];
  for (const more of open) {
    fill(book.CUSTOMERS, [mine('K1', 'Anh Một'), two]);
    Object.assign(state, more);
    render();
    expect(sheet()).not.toBe('');
    fill(book.CUSTOMERS, [mine('K1', 'Anh Một')]);
    expect(leaveCustomers(['K2'])).toBe(true);
    expect(sheet()).toBe('');
    expect(state.current).toBeNull();
  }
  // Writing about another customer goes on.
  state.log = { id: 'K1', signals: [], said: 'Còn đây', channel: 'Gọi' };
  state.current = 'K2';
  expect(leaveCustomers(['K2'])).toBe(false);
  expect(state.log.said).toBe('Còn đây');
  expect(sheet()).toContain('Còn đây');
  expect(toast()).toContain('không còn do bạn chăm');
});

const DRAFT = { phone: '0911 222 333', name: 'Cô Năm', line: 'MB', consentChannel: 'Zalo', note: 'Gần trường', when: 'Chưa vội' };

test('a refused number keeps the whole form, names nobody, and lets the agent ask the owner once', async () => {
  press({ act: 'add' });
  Object.assign(state.add, DRAFT);
  press({ act: 'check' });
  const { id } = book.CUSTOMERS.at(-1);
  expect(toast()).toContain('Đang lưu khách mới');
  fill(book.CUSTOMERS, [mine('K1', 'Anh Một')]);
  showSamePhone(id, 'Số này đã có trong sổ.');
  expect(sheet()).toContain('Số này đã có trong sổ.');
  expect(sheet()).toContain('Xin chủ công ty giao khách này');
  expect(sheet()).not.toMatch(/Có thể là khách của bạn|đang chăm/);
  let answer;
  parent.requestCustomer.mockReturnValueOnce(new Promise((done) => (answer = done)));
  press({ act: 'askForCustomer' });
  press({ act: 'askForCustomer' });
  expect(sheet()).toContain('Đang gửi…');
  answer(undefined);
  await vi.waitFor(() => expect(sheet()).toContain('Đã gửi lời xin tới chủ công ty'));
  expect(parent.requestCustomer.mock.calls).toEqual([['0911222333']]);
  expect(parent.inbox.lead).toEqual([]);
  press({ act: 'backToForm' });
  expect(state.add).toMatchObject(DRAFT);
  expect(sheet()).toContain('Gần trường');
});

test('a refused form waits until the open sheet is closed, and a failed wish can be sent again', async () => {
  state.drafts.K5 = { ...DRAFT, dup: null };
  state.log = { id: 'K1', signals: [], said: 'Đang gõ', channel: 'Gọi' };
  showSamePhone('K5', 'Số này đã có trong sổ.');
  expect(sheet()).toContain('Đang gõ');
  expect(toast()).toContain('chưa lưu được');
  press({ act: 'close' });
  expect(sheet()).toContain('Xin chủ công ty giao khách này');
  parent.requestCustomer.mockResolvedValueOnce('Mất mạng. Thử lại nhé.');
  press({ act: 'askForCustomer' });
  await vi.waitFor(() => expect(toast()).toContain('Mất mạng'));
  expect(sheet()).toContain('data-act="askForCustomer"');
});

test('a refused number that fits one of my own half hidden numbers points to my customer', () => {
  showSamePhone('K5', 'Số này đã có trong sổ.');
  state.add.phone = '0900555131';
  render();
  expect(sheet()).toContain('Có thể là khách của bạn: Anh Một');
});

const dialled = () => document.createElement.mock.results.map(({ value }) => value).filter(({ href }) => href);

test('a call asks for the number at that moment, dials it and forgets it', async () => {
  vi.spyOn(document, 'createElement');
  let answer;
  parent.askPhone.mockReturnValueOnce(new Promise((done) => (answer = done)));
  press({ dial: 'K1' });
  expect(screen()).toContain('Đang lấy số…');
  answer({ phone: '0900555131' });
  await vi.waitFor(() => expect(dialled()).toHaveLength(1));
  expect(dialled()[0].href).toBe('tel:0900555131');
  expect(dialled()[0].click).toHaveBeenCalled();
  expect(state.call).toBeNull();
  expect(book.PHONE_VIEWS).toEqual([]);
  expect(JSON.stringify([book, parent.FEED, screen(), toast()])).not.toContain('0900555131');
});

test.each([
  ['an iPhone', { userAgent: 'iPhone', userActivation: { isActive: true } }],
  ['a press too long ago', { userAgent: 'Android', userActivation: { isActive: false } }],
])('%s: the button becomes a link for a second press, and the number goes after it', async (_, navigator) => {
  vi.useFakeTimers();
  vi.stubGlobal('navigator', navigator);
  parent.askPhone.mockResolvedValueOnce({ phone: '0900555131' });
  press({ dial: 'K1' });
  await vi.advanceTimersByTimeAsync(0);
  expect(screen()).toMatch(/<a class="btn y big" data-act="dialled" href="tel:0900555131">.*Bấm để gọi<\/a>/);
  press({ act: 'dialled' });
  await vi.advanceTimersByTimeAsync(600);
  expect(screen()).not.toContain('0900555131');
  expect(state.call).toBeNull();
  vi.useRealTimers();
});

test('a refused call shows the words of the server, and an answer for a page that is closed dials nothing', async () => {
  parent.askPhone.mockResolvedValueOnce({ error: 'Khách này không phải của bạn.' });
  press({ dial: 'K1' });
  await vi.waitFor(() => expect(toast()).toContain('Khách này không phải của bạn.'));
  expect(screen()).toContain('Gọi khách');
  vi.spyOn(document, 'createElement').mockClear();
  let answer;
  parent.askPhone.mockReturnValueOnce(new Promise((done) => (answer = done)));
  press({ dial: 'K1' });
  press({ act: 'back' });
  answer({ phone: '0900555131' });
  await new Promise((done) => setTimeout(done));
  expect(dialled()).toEqual([]);
  expect(parent.FEED).toEqual([]);
});

test('while the lock is off a call works as before', () => {
  book.scope.isOwnOnly = false;
  book.CUSTOMERS[0].phone = '0900000131';
  parent.askPhone.mockClear();
  vi.spyOn(document, 'createElement').mockClear();
  press({ dial: 'K1' });
  expect(parent.askPhone).not.toHaveBeenCalled();
  expect(dialled()[0].href).toBe('tel:0900000131');
  expect(book.PHONE_VIEWS).toHaveLength(1);
});
