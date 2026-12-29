/* One copy of the book a day, kept in the browser of the owner, for when a customer goes missing or is typed over.
   It does not replace a copy on the server: another browser, or cleared browser data, has no copies. */
const DAYS_KEPT = 14;
const STORE = 'copies';
const TABLES = ['customers', 'care', 'homes'];
const UNDONE = -1;
const ASKED_TO_DELETE = /tự bấm: xin xóa thông tin/;

/* The words someone types about a customer. Steps and history are left out: they follow from the talks, which are never typed over. */
export const TYPED_FIELDS = { name: 'Tên', phone: 'Số điện thoại', story: 'Khách cần', when: 'Khi nào', loan: 'Vay', price: 'Giá' };

const inMemory = new Map(); // when the browser refuses to keep anything
let opening;

function openStore() {
  opening ??= new Promise((done, fail) => {
    const request = indexedDB.open('book-copies', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'day' });
    request.onsuccess = () => done(request.result);
    request.onerror = () => fail(request.error);
  });
  return opening;
}

async function askStore(mode, ask) {
  const store = (await openStore()).transaction(STORE, mode).objectStore(STORE);
  return new Promise((done, fail) => {
    const request = ask(store);
    request.onsuccess = () => done(request.result);
    request.onerror = () => fail(request.error);
  });
}

/** Newest first. */
export async function listCopies() {
  const copies = await askStore('readonly', (store) => store.getAll()).catch(() => [...inMemory.values()]);
  return copies.sort((a, b) => b.day.localeCompare(a.day));
}

/** The first copy of a day stays, so a mistake later that day never lands in it. An empty book is not worth a copy. */
export async function keepCopy(answer) {
  const copies = await listCopies();
  if (!answer.customers.length || copies.some(({ day }) => day === answer.today)) return;
  const copy = structuredClone({ day: answer.today, ...Object.fromEntries(TABLES.map((table) => [table, answer[table]])) });
  await askStore('readwrite', (store) => store.put(copy)).catch(() => inMemory.set(copy.day, copy));
  for (const { day } of copies.slice(DAYS_KEPT - 1))
    await askStore('readwrite', (store) => store.delete(day)).catch(() => inMemory.delete(day));
}

/** Somebody else works in this browser now. Every copy goes, so nobody finds the whole book in it. */
export async function dropCopies() {
  inMemory.clear();
  await askStore('readwrite', (store) => store.clear()).catch(() => {});
}

/** What the copy still knows and the book has lost. fields: the names of the cells of a customer.
    Somebody who asked to be deleted never comes back from a copy. */
export function compareCopy(copy, answer, fields) {
  const now = new Map(answer.customers.map(({ cells }) => [cells[0], cells]));
  const deleted = new Set(
    [...copy.care, ...answer.care].filter(({ cells }) => cells.some((cell) => ASKED_TO_DELETE.test(cell))).map(({ cells }) => cells[2]),
  );
  const missing = [];
  const changed = [];
  for (const { cells } of copy.customers) {
    const [id, name] = cells;
    const current = now.get(id);
    if (deleted.has(id)) continue;
    if (!current) {
      missing.push({ id, name: String(name) });
      continue;
    }
    for (const [field, label] of Object.entries(TYPED_FIELDS)) {
      const i = fields.indexOf(field);
      if (cells[i] !== '' && cells[i] !== current[i])
        changed.push({ id, name: String(current[fields.indexOf('name')]), field, label, before: cells[i], current: current[i] });
    }
  }
  return { missing, changed };
}

/** The rows that bring lost customers back: the customer, their talks, and their home when that is gone too. */
export function rowsToRestore(copy, answer, ids, homeCell) {
  const isLost = (table) => {
    const known = new Set(answer[table].map(({ cells }) => cells[0]));
    return ({ cells, version }) => version !== UNDONE && !known.has(cells[0]);
  };
  const customers = copy.customers.filter(({ cells }) => ids.includes(cells[0])).filter(isLost('customers'));
  const homeIds = customers.map(({ cells }) => cells[homeCell]);
  return {
    customers,
    care: copy.care.filter(({ cells }) => ids.includes(cells[2])).filter(isLost('care')),
    homes: copy.homes.filter(({ cells }) => homeIds.includes(cells[0])).filter(isLost('homes')),
  };
}
