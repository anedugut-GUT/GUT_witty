/* An agent wrote things down without signal, and one of them is refused later. Everything else has to reach the book. */
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

vi.mock('../src/shared/config.js', () => ({ API: '/staff', BOOK_URL: '/staff/book', needsSignIn: false }));

const PHONE_TAKEN = 'Số điện thoại này vừa có người khác ghi vào sổ.';
const HOME_TAKEN = 'Căn MB-01 vừa có khách khác cọc trước. Chọn căn khác.';
const EDITABLE = ['customers', 'care', 'homes', 'tasks', 'commission'];
const copy = (value) => JSON.parse(JSON.stringify(value));
const customerRow = (id, name, phone, homeId = '') => {
  const cells = Array(31).fill('');
  Object.assign(cells, { 0: id, 1: name, 2: phone, 3: 'Mua bán', 4: 'Khách mới', 5: 'Minh', 12: homeId, 15: 'Gọi', 16: '2026-12-01' });
  return { cells, version: 1 };
};
const homeRow = (id) => {
  const cells = Array(40).fill('');
  Object.assign(cells, {
    0: id,
    1: 'Nhà thử',
    2: 'Mua bán',
    3: 'Đang chào',
    5: 'Minh',
    7: '2026-12-01',
    8: 3.4,
    9: 3.4,
    10: 3.3,
    24: 'Không',
  });
  return { cells: Object.assign(cells, { 29: 0, 30: '2026-12-01 | Minh | Ghi căn' }), version: 1 };
};

/** A made-up server with the two rules that matter here. One bad row refuses the whole save, as the real one does. */
let server, elements, book, saves, isOffline, heldHome, refuse;
function answerSave(rows) {
  const next = copy(server);
  const rowOf = (table, id) => next[table].find(({ cells }) => cells[0] === id);
  const blocked = (error) => ({ ok: false, blocked: true, error, data: copy(server) });
  for (const { table, cells, version, undo } of rows) {
    const current = rowOf(table, cells[0]);
    if (undo) current.version = -1;
    else if (current && JSON.stringify(current.cells) === JSON.stringify(cells)) continue;
    else if ((current?.version ?? 0) !== (version || 0)) return { ok: false, outdated: true, data: copy(server) };
    else if (table === 'customers' && !current && next.customers.some((other) => other.cells[2] === cells[2])) return blocked(PHONE_TAKEN);
    else if (refuse?.({ table, cells })) return blocked('Dòng này chưa đúng.');
    else if (current) Object.assign(current, { cells, version: version + 1 });
    else next[table].push({ cells, version: 1 });
  }
  const isDeposit = ({ table, cells }) => table === 'care' && /Đã cọc|Đã ký/.test(cells[8]);
  if (rows.some((row) => isDeposit(row) && rowOf('customers', row.cells[2]).cells[12] === heldHome)) return blocked(HOME_TAKEN);
  server = next;
  return { ok: true, data: copy(server) };
}

const seconds = (count) => vi.advanceTimersByTimeAsync(count * 1000);
const message = () => (elements.blocked.style.display === 'flex' ? elements.blocked.words.textContent : '');
const talk = (id, said, signals = []) =>
  book.findCustomer(id).hist.push({ date: book.TODAY, who: 'Minh', channel: 'Gọi', said, mood: 2, signals, note: '' });
const savedTalks = () => server.care.filter(({ version }) => version > 0).map(({ cells }) => cells[6]);
const feed = (text) => FEED.unshift({ text, who: 'Sale Minh' });

beforeEach(async () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 30, 9) });
  vi.resetModules();
  [saves, isOffline, heldHome, refuse] = [[], false, '', null];
  server = {
    ...Object.fromEntries(EDITABLE.map((table) => [table, []])),
    today: '2026-12-30',
    staff: [{ cells: ['N1', 'Minh', 1, '2026-01-01', '', 'Mua bán', ''], version: 1 }],
    customers: [customerRow('KH-1', 'Chị Một', '0900000001', 'MB-01'), customerRow('KH-2', 'Anh Hai', '0900000002')],
    homes: [homeRow('MB-01')],
  };
  const element = () => ({ style: {}, classList: { add() {}, remove() {} }, append() {} });
  elements = Object.fromEntries(['save-status', 'blocked', 'login', 'f-sale', 'f-owner'].map((id) => [id, element()]));
  elements.blocked.words = { textContent: '' };
  elements.blocked.button = {};
  elements.blocked.querySelector = (selector) => (selector === 'p' ? elements.blocked.words : elements.blocked.button);
  for (const id of ['f-sale', 'f-owner'])
    Object.assign(elements[id], { contentWindow: { redraw() {} }, contentDocument: { getElementById: () => ({}) } });
  vi.stubGlobal('document', { body: element(), hidden: false, addEventListener() {}, getElementById: (id) => elements[id] });
  vi.stubGlobal('window', {});
  vi.stubGlobal('addEventListener', () => {});
  vi.stubGlobal('inbox', { sale: [], lead: [] });
  vi.stubGlobal('FEED', []);
  vi.stubGlobal('fetch', async (_, options) => {
    if (isOffline) throw new Error('no signal');
    if (options.method !== 'POST') return Response.json({ ok: true, photos: {}, data: copy(server) });
    const { rows } = JSON.parse(options.body);
    saves.push(rows);
    return Response.json(answerSave(rows));
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  ({ sharedBook: book } = await import('../src/shared/book/index.js'));
  const sync = await import('../src/modules/shell/sync.js');
  sync.startSync({ welcome() {}, askToSignIn() {} });
  await seconds(2);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function addCustomer(id, name, phone, said) {
  const hist = [{ date: book.TODAY, who: 'Minh', channel: 'Gọi', said, mood: 2, signals: [], note: '' }];
  const consent = { channel: 'Gọi', date: book.TODAY };
  book.CUSTOMERS.push({ id, name, phone, line: 'MB', carer: 'Minh', previousAgents: [], story: '', when: '', loan: '', consent, hist });
  feed(`Minh thêm khách mới ${name}`);
}

test('a phone number somebody else wrote down meanwhile costs only that new customer', async () => {
  isOffline = true;
  talk('KH-1', 'Để hỏi vợ');
  addCustomer('KH-9', 'Anh Trùng', '0900000777', 'Cần nhà gấp');
  talk('KH-2', 'Muốn xem cuối tuần');
  addCustomer('KH-10', 'Cô Mới', '0900000888', 'Mua cho con');
  feed('Minh ghi lần chăm Anh Hai: “Muốn xem cuối tuần”');
  await seconds(3);
  server.customers.push(customerRow('KH-8', 'Khách của Lan', '0900000777'));
  isOffline = false;
  await seconds(40);

  expect(savedTalks()).toEqual(expect.arrayContaining(['Để hỏi vợ', 'Muốn xem cuối tuần', 'Mua cho con']));
  expect(savedTalks()).not.toContain('Cần nhà gấp');
  expect(server.customers.map(({ cells }) => cells[1])).toEqual(['Chị Một', 'Anh Hai', 'Khách của Lan', 'Cô Mới']);
  expect(server.tasks.map(({ cells }) => cells[5]).filter((text) => text.includes('Anh Trùng'))).toEqual([]);
  expect(server.tasks).toHaveLength(2);
  expect(book.findCustomer('KH-1').hist.map(({ said }) => said)).toContain('Để hỏi vợ');
  expect(book.findCustomer('KH-9')).toBeUndefined();
  expect(message()).toContain(PHONE_TAKEN);
  expect(message()).toContain('khách mới Anh Trùng, số 0900000777. Bạn đã ghi: “Cần nhà gấp”');
});

test('a home somebody else took meanwhile costs the deposit, not the words of the talk', async () => {
  isOffline = true;
  Object.assign(book.findCustomer('KH-1'), { price: 3.4, agreedPrice: 3.4 });
  talk('KH-1', 'Chốt căn này', ['viewed', 'deposit', 'signed']);
  book.lockRate(book.findCustomer('KH-1'));
  book.advanceHome(book.findHome('MB-01'), 4, 'Minh', 'Khách ký, căn đã chốt');
  book.findHome('MB-01').meetingPlace = 'Đầu hẻm';
  talk('KH-2', 'Gọi lại sau');
  await seconds(3);
  heldHome = 'MB-01';
  isOffline = false;
  await seconds(40);

  expect(savedTalks()).toEqual(expect.arrayContaining(['Chốt căn này', 'Gọi lại sau']));
  expect(server.care).toHaveLength(2);
  expect(server.care.find(({ cells }) => cells[6] === 'Chốt căn này').cells[8]).toBe('Đã xem nhà');
  expect(book.stageOf(book.findCustomer('KH-1'))).toBe(3);
  expect(book.findCustomer('KH-1').agreedPrice).toBe(0);
  const home = server.homes[0].cells;
  expect([home[3], home[35]]).toEqual(['Đang chào', 'Đầu hẻm']);
  expect(home[30]).not.toContain('đã chốt');
  expect(message()).toContain(HOME_TAKEN);
  expect(message()).toContain('cọc hoặc ký của Chị Một');
});

test('two refused parts are both told, and nothing is sent over and over', async () => {
  isOffline = true;
  addCustomer('KH-9', 'Anh Trùng', '0900000001', '');
  book.findCustomer('KH-2').dealSteps = 'wrong';
  talk('KH-2', 'Vẫn muốn mua');
  await seconds(3);
  refuse = ({ table, cells }) => table === 'customers' && cells[25] === 'wrong';
  isOffline = false;
  await seconds(40);

  expect(savedTalks()).toEqual(['Vẫn muốn mua']);
  expect(message()).toContain('khách mới Anh Trùng');
  expect(message()).toContain('hồ sơ Anh Hai');
  const count = saves.length;
  await seconds(20);
  expect(saves).toHaveLength(count);
});

test('a book that is full refuses everything, so everything stays on the phone and is tried again', async () => {
  const answer = globalThis.fetch;
  vi.stubGlobal('fetch', async (url, options) =>
    options.method === 'POST'
      ? Response.json({ ok: false, blocked: true, error: 'Sổ thử đã đầy.', data: copy(server) })
      : answer(url, options),
  );
  talk('KH-1', 'Để hỏi vợ');
  await seconds(10);
  expect(book.findCustomer('KH-1').hist.map(({ said }) => said)).toContain('Để hỏi vợ');
  vi.stubGlobal('fetch', answer);
  await seconds(10);
  expect(savedTalks()).toEqual(['Để hỏi vợ']);
});
