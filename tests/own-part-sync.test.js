/* The part that saves, for an agent who signed in and gets only their own customers. A made-up server answers. */
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { fakePage } from './fake-page.js';

vi.mock('../src/shared/config.js', () => ({ API: '/staff', BOOK_URL: '/staff/book', needsSignIn: true }));

const HIDDEN = '0900***131';
const customer = (id, name, fields = {}) => {
  const cells = Array(31).fill('');
  Object.assign(cells, { 0: id, 1: name, 2: HIDDEN, 3: 'Mua bán', 4: 'Khách mới', 5: 'Lan', 7: 'Web', 15: 'Gọi', 16: '2026-12-01' });
  return { cells: Object.assign(cells, fields), version: 1 };
};
const care = (id, customerId, signals = '', note = '') => ({
  cells: [id, '2026-12-05', customerId, '', 'Lan', 'Gọi', '', '', signals, note, '', '', '', ''],
  version: 1,
});
const moneyRow = (id) => customer(id, 'Khách đã chuyển', { 2: '', 5: 'Minh', 6: 'Lan', 7: '', 11: 4, 12: 'MB-01', 15: '', 16: '' });
const bookOf = (customers, more = {}) => ({
  today: '2026-12-30',
  staff: [{ cells: ['N1', 'Lan', 1, '2026-01-01', '', 'Mua bán', ''], version: 1 }],
  care: [],
  homes: [],
  tasks: [],
  commission: [],
  customers,
  ...more,
});
const copy = (value) => JSON.parse(JSON.stringify(value));
const LAN = { email: 'lan@mail.example', name: 'Lan', role: 'sale' };

let book, sync, sale, elements, sent, answers, server, asked, serverMark;
const reply = (answer) => answers.push(answer);
const second = () => vi.advanceTimersByTimeAsync(1000);
const names = () => book.CUSTOMERS.map(({ name }) => name);
const shownMessage = () => (elements.blocked.style.display === 'flex' ? elements.blocked.parts.p.textContent : '');

async function open(data, person = LAN) {
  server = data;
  openingPerson = person;
  sync.startSync({ welcome: (who) => (window.person = who), askToSignIn: vi.fn() });
  await vi.advanceTimersByTimeAsync(0);
}
let openingPerson = LAN;

beforeEach(async () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 30, 9) });
  vi.resetModules();
  openingPerson = LAN;
  sent = [];
  asked = [];
  serverMark = '';
  answers = [];
  elements = fakePage(['save-status', 'blocked', 'login', 'f-sale', 'f-owner', 'toastL']);
  elements.blocked.parts = { p: { textContent: '' }, button: {} };
  sale = { redraw: vi.fn(), leaveCustomers: vi.fn(() => false), showSamePhone: vi.fn(), forgetDraft: vi.fn() };
  Object.assign(elements['f-sale'], { contentWindow: sale, contentDocument: { getElementById: () => ({}) } });
  elements['f-owner'].contentWindow = { redraw: vi.fn() };
  vi.stubGlobal('inbox', { sale: [], lead: [] });
  vi.stubGlobal('FEED', []);
  vi.stubGlobal('location', { reload: vi.fn() });
  vi.stubGlobal('fetch', async (url, { method, body }) => {
    if (method !== 'POST') {
      asked.push(url);
      if (serverMark && url.endsWith(`?mark=${serverMark}`))
        return Response.json({ ok: true, person: openingPerson, mark: serverMark, isSame: true });
      return Response.json({ ok: true, person: openingPerson, photos: {}, mark: serverMark, data: copy(server) });
    }
    sent.push({ url, ...JSON.parse(body) });
    const answer = answers.shift() ?? { ok: true };
    return Response.json(url === '/staff/book' ? { data: copy(server), ...answer } : answer);
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  ({ sharedBook: book } = await import('../src/shared/book/index.js'));
  sync = await import('../src/modules/shell/sync.js');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const talk = (note) => ({ date: book.TODAY, who: 'Lan', channel: 'Gọi', said: note, mood: 0, signals: [], note: '' });
const newCustomer = (id, name, phone = '0911222333') => ({
  ...{ id, name, phone, line: 'MB', carer: 'Lan', previousAgents: [], price: 0, from: '', story: '', when: '', loan: '' },
  consent: { channel: 'Gọi', date: book.TODAY },
  hist: [talk('Chào')],
});

test('money rows stand apart from the customers, carry no name of their own, and are never sent', async () => {
  const leak = { ...moneyRow('K9') };
  leak.cells[1] = 'Chị Kín';
  leak.cells[2] = '0999888777';
  leak.cells[8] = 'Chuyện riêng';
  await open(bookOf([customer('K1', 'Anh Một'), leak], { care: [care('L9', 'K9', 'Đã ký')] }));
  expect(names()).toEqual(['Anh Một']);
  expect(book.findCustomer('K9')).toBeUndefined();
  expect(book.MOVED_CUSTOMERS).toMatchObject([{ id: 'K9', name: 'Khách đã chuyển', phone: '', story: '' }]);
  expect(JSON.stringify(book.MOVED_CUSTOMERS)).not.toMatch(/Kín|0999|riêng/);
  book.MOVED_CUSTOMERS[0].price = 99;
  await second();
  expect(sent).toEqual([]);
});

test.each([
  ['the owner', { ...LAN, role: 'owner' }],
  ['everyone while the lock is off', null],
])('%s gets the whole book as one list', async (_, person) => {
  await open(bookOf([customer('K1', 'Anh Một'), moneyRow('K9')]), person);
  expect(book.scope.isOwnOnly).toBe(false);
  expect(names()).toEqual(['Anh Một', 'Khách đã chuyển']);
  expect(book.MOVED_CUSTOMERS).toEqual([]);
});

test('a customer taken away in the same answer as my own save leaves the screen', async () => {
  await open(bookOf([customer('K1', 'Anh Một'), customer('K2', 'Chị Hai')]));
  book.findCustomer('K1').story = 'Muốn gần trường';
  server = bookOf([{ ...customer('K1', 'Anh Một', { 8: 'Muốn gần trường' }), version: 2 }]);
  await second();
  expect(names()).toEqual(['Anh Một']);
  expect(sale.leaveCustomers).toHaveBeenCalledWith(['K2']);
  await second();
  expect(sent).toHaveLength(1);
});

test('typing goes on while a customer leaves: what is about them is dropped, the rest is still saved', async () => {
  await open(bookOf([customer('K1', 'Anh Một'), customer('K2', 'Chị Hai')], { care: [care('L2', 'K2')] }));
  book.findCustomer('K1').story = 'A';
  // While the first save is on its way, more is typed about both.
  const send = globalThis.fetch;
  vi.stubGlobal('fetch', async (...asked) => {
    const answer = await send(...asked);
    vi.stubGlobal('fetch', send);
    book.findCustomer('K1').when = 'Tháng này';
    book.findCustomer('K2').hist.push(talk('Lời của khách hai'));
    FEED.unshift({ text: 'Lan ghi lần chăm Chị Hai: “Lời của khách hai”', who: 'Sale Lan' });
    return answer;
  });
  server = bookOf([{ ...customer('K1', 'Anh Một', { 8: 'A' }), version: 2 }]);
  await second();
  expect(names()).toEqual(['Anh Một']);
  expect(shownMessage()).toContain('không còn do bạn chăm');
  await second();
  expect(sent).toHaveLength(2);
  expect(sent[1].rows).toHaveLength(1);
  expect(sent[1].rows[0]).toMatchObject({ table: 'customers', version: 2 });
  expect(sent[1].rows[0].cells[9]).toBe('Tháng này');
});

test.each([
  ['refused', { ok: false, blocked: true, error: 'Khách này không phải của bạn.' }],
  ['outdated', { ok: false, outdated: true }],
])('a save about a customer who just left is %s once and never tried again, not even as new or undone', async (_, answer) => {
  await open(bookOf([customer('K1', 'Anh Một'), customer('K2', 'Chị Hai')], { care: [care('L2', 'K2')] }));
  book.findCustomer('K2').hist.push(talk('Vừa nói'));
  book.findCustomer('K2').price = 3;
  book.findCustomer('K1').when = 'Mai';
  server = bookOf([customer('K1', 'Anh Một'), moneyRow('K2')]);
  reply(answer);
  await second();
  expect(names()).toEqual(['Anh Một']);
  expect(shownMessage()).toContain('không còn do bạn chăm');
  expect(shownMessage()).not.toContain('Chị Hai');
  await second();
  await second();
  expect(sent).toHaveLength(2);
  expect(sent[1].rows.map(({ table, cells }) => [table, cells[0]])).toEqual([['customers', 'K1']]);
});

test('a home step written for a customer who left goes too', async () => {
  const home = { cells: Object.assign(Array(40).fill(''), { 0: 'MB-01', 1: 'Nhà A', 2: 'Mua bán', 3: 'Đang chào' }), version: 1 };
  await open(bookOf([customer('K2', 'Chị Hai', { 12: 'MB-01' })], { homes: [home] }));
  book.findCustomer('K2').hist.push(talk('Đã xem'));
  book.advanceHome(book.findHome('MB-01'), 3, 'Lan', 'Khách của Lan đã xem căn');
  server = bookOf([], { homes: [home] });
  reply({ ok: false, blocked: true, error: 'Không lưu được' });
  await second();
  await second();
  expect(sent).toHaveLength(1);
  expect(book.findHome('MB-01').step).toBe(2);
});

test('a new number is sent whole once, and the half hidden one that comes back is no change', async () => {
  await open(bookOf([customer('K1', 'Anh Một')]));
  book.CUSTOMERS.push(newCustomer('K5', 'Cô Năm'));
  const inBook = customer('K5', 'Cô Năm', { 2: '0911***333' });
  server = bookOf([customer('K1', 'Anh Một'), inBook]);
  const send = globalThis.fetch;
  // Something else is typed about her before the answer arrives.
  vi.stubGlobal('fetch', async (...asked) => {
    const answer = await send(...asked);
    vi.stubGlobal('fetch', send);
    book.findCustomer('K5').when = 'Mai';
    return answer;
  });
  await second();
  expect(sent[0].rows.find(({ table }) => table === 'customers').cells[2]).toBe('0911222333');
  expect(book.findCustomer('K5').phone).toBe('0911***333');
  expect(sale.forgetDraft).toHaveBeenCalledWith('K5');
  await second();
  expect(sent).toHaveLength(2);
  expect(sent[1].rows.map(({ cells }) => cells[2])).toEqual(['0911***333']);
});

test('the half hidden number goes back exactly as it came', async () => {
  await open(bookOf([customer('K1', 'Anh Một')]));
  expect(book.findCustomer('K1').phone).toBe(HIDDEN);
  book.findCustomer('K1').when = 'Mai';
  await second();
  expect(sent[0].rows[0].cells[2]).toBe(HIDDEN);
});

test('a number that is in the book already: only that customer is left out, and the form comes back with the reason', async () => {
  await open(bookOf([customer('K1', 'Anh Một')]));
  book.findCustomer('K1').when = 'Mai';
  book.CUSTOMERS.push(newCustomer('K5', 'Cô Năm'), newCustomer('K6', 'Chú Sáu', '0911222444'));
  FEED.unshift({ text: 'Lan thêm khách mới Cô Năm', who: 'Sale Lan' });
  reply({ ok: false, blocked: true, samePhone: true, error: 'Số này đã có trong sổ.' });
  await second();
  // One new customer at a time, so it is clear whose number was refused.
  expect(sent[0].rows.filter(({ table }) => table === 'customers').map(({ cells }) => cells[0])).toEqual(['K1', 'K5']);
  expect(names()).toEqual(['Anh Một', 'Chú Sáu']);
  expect(sale.showSamePhone).toHaveBeenCalledWith('K5', 'Số này đã có trong sổ.');
  expect(FEED).toEqual([]);
  await second();
  expect(sent[1].rows.filter(({ table }) => table === 'customers').map(({ cells }) => cells[0])).toEqual(['K1', 'K6']);
  expect(JSON.stringify(sent[1])).not.toContain('Cô Năm');
});

test('while the lock is off a refused new customer is set aside, and the agent hears which one', async () => {
  await open(bookOf([customer('K1', 'Anh Một')]), null);
  book.CUSTOMERS.push(newCustomer('K5', 'Cô Năm'));
  reply({ ok: false, blocked: true, error: 'Số điện thoại này vừa có người khác ghi vào sổ.' });
  await second();
  expect(names()).toEqual(['Anh Một']);
  expect(shownMessage()).toContain('Số điện thoại này vừa có người khác ghi vào sổ.');
  expect(shownMessage()).toContain('khách mới Cô Năm');
  expect(sale.showSamePhone).not.toHaveBeenCalled();
});

test('the number to dial and the wish for a customer have their own addresses', async () => {
  await open(bookOf([customer('K1', 'Anh Một')]));
  reply({ ok: true, phone: '0900555131' });
  expect(await sync.askPhone('K1')).toEqual({ phone: '0900555131' });
  expect(sent.at(-1)).toEqual({ url: '/staff/calls', customerId: 'K1' });
  expect(JSON.stringify(book)).not.toContain('0900555131');
  reply({ ok: false, error: 'Khách này không phải của bạn.' });
  expect(await sync.askPhone('K7')).toEqual({ error: 'Khách này không phải của bạn.' });
  reply({ ok: true });
  expect(await sync.requestCustomer('0911222333')).toBeUndefined();
  expect(sent.at(-1)).toEqual({ url: '/staff/customer-requests', phone: '0911222333' });
  vi.stubGlobal('fetch', async () => {
    throw new Error('offline');
  });
  expect((await sync.askPhone('K1')).error).toContain('Mất mạng');
});

test('the whole book is sent once, and again only when something changed', async () => {
  serverMark = '7.0.2026-12-30.abc';
  await open(bookOf([customer('KH-1', 'Anh Một')]));
  await vi.advanceTimersByTimeAsync(60_000);
  expect(asked).toEqual(['/staff/book', ...Array(2).fill('/staff/book?mark=7.0.2026-12-30.abc')]);
  expect(names()).toEqual(['Anh Một']);
  serverMark = '8.0.2026-12-30.abc';
  server = bookOf([customer('KH-1', 'Anh Một'), customer('KH-2', 'Chị Hai')]);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(names()).toEqual(['Anh Một', 'Chị Hai']);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(asked.at(-1)).toBe('/staff/book?mark=8.0.2026-12-30.abc');
});

test('a server that knows no marks is asked for the whole book, as before', async () => {
  await open(bookOf([customer('KH-1', 'Anh Một')]));
  await vi.advanceTimersByTimeAsync(30_000);
  expect(asked).toEqual(['/staff/book', '/staff/book']);
});
