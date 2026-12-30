/* Keeps this phone and the shared book on the server the same.
   Every second it compares the book on screen with the rows last saved, and sends the rows that changed.
   A row is { cells, version }. The *_FIELDS lists below say what each cell means. New fields go at the end. */
import { sharedBook as book } from '../../shared/book/index.js';
import { API, BOOK_URL, needsSignIn } from '../../shared/config.js';
import { sendNextPhoto, showPhotos, waitingPhotos } from './home-photos.js';
import { refusedRows } from './refused-rows.js';
import { isAbout, ownPart } from './own-part.js';

const EDITABLE_TABLES = ['customers', 'care', 'homes', 'tasks', 'commission'];
const TABLES = [...EDITABLE_TABLES, 'staff'];
const UNDONE = -1; // version of a row that a person has undone
const YES = 'x';
const DONE = 'done';

/* These cells hold the value as it is. The customer and the home owner change some of them from their own link. */
const VISIT_FIELDS = ['viewingAt', 'viewingState', 'opinion', 'offerPrice', 'offerState', 'offerReply'];
/* From the deposit on. The customer writes the repairs, their yes to the hand-over, and whether they stay. */
const DEAL_FIELDS = ['dealSteps', 'handover', 'handoverSeenOn', 'repairs', 'leaseEnd', 'leaseWish'];
const CUSTOMER_FIELDS = [
  'id',
  'name',
  'phone',
  'line',
  'stage',
  'carer',
  'previousAgents',
  'from',
  'story',
  'when',
  'loan',
  'price',
  'homeId',
  'agreedPrice',
  'callbackAt',
  'consentChannel',
  'consentDate',
  'requested',
  'finalSplit',
  ...VISIT_FIELDS,
  ...DEAL_FIELDS,
];
const CARE_FIELDS = [
  'id',
  'date',
  'customerId',
  'customerName',
  'who',
  'channel',
  'said',
  'mood',
  'signals',
  'note',
  'sale',
  'guess',
  'ces',
  'miss',
];
/* These cells of a home hold the value as it is. */
const PLAIN_HOME_FIELDS = [
  'ownerPrice',
  'floorPrice',
  'rent',
  'nightlyPrice',
  'direction',
  'rooms',
  'toilet',
  'location',
  'area',
  'floors',
  'frontage',
  'furniture',
  'papersSeen',
  'viewingHours',
  'titleHolder',
  'mortgage',
  'leaseTerm',
  'deposit',
  'beds',
  'amenities',
];
const HOME_VISIT_FIELDS = [
  'planningStatus',
  'planningCheckedOn',
  'papersCheckedOn',
  'mortgageCheckedOn',
  'meetingPlace',
  'openTimes',
  'monthlyCosts',
  'monthlyReports',
  'closedDays',
  'ownerPhone',
];
const HOME_FIELDS = [
  'id',
  'name',
  'line',
  'step',
  'district',
  'agent',
  'recordedBy',
  'recordedOn',
  'price',
  ...PLAIN_HOME_FIELDS,
  'photoCount',
  'history',
  ...HOME_VISIT_FIELDS,
];
const TASK_FIELDS = ['id', 'date', 'type', 'who', 'to', 'text', 'customerId', 'kind', 'state'];
const COMMISSION_FIELDS = ['line', 'rate', 'status', 'agentShare'];
const STAFF_FIELDS = ['id', 'name', 'team', 'joinedOn', 'leftOn', 'line', 'leftReason'];

/* Words saved in the book, next to the codes used on screen. */
const LINE_NAMES = { MB: 'Mua bán', CT: 'Cho thuê', HS: 'Homestay' };
const TASK_TYPES = { sale: 'Nhắn sale', lead: 'Chờ duyệt', feed: 'Vừa xảy ra', phoneView: 'Xem số' };
const CONFIRMED = 'Đã chốt';

let savedRows = {}; // cells last saved, by "table|id"
let versions = {};
let lastAnswer = { ...Object.fromEntries(TABLES.map((table) => [table, []])), moved: [], photos: {} };
let mark = ''; // which book this page holds, in the words of the server. Empty: ask for all of it
let isBusy = false;
let isLoaded = false;
let failures = 0;
let isSendingApart = false; // a save was refused, so the parts go one by one until the refused one is found
let retryAt = 0;
let agent = ''; // the agent who signed in and gets only their own part of the book. Empty: the whole book
let signInScreen; // what the first page does once someone signed in, or has to

const rowKey = (table, id) => `${table}|${id}`;
const sameCells = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const { splitRows, setAside } = refusedRows({
  fields: { customers: CUSTOMER_FIELDS, care: CARE_FIELDS, homes: HOME_FIELDS, tasks: TASK_FIELDS },
  depositNames: [book.SIGNALS.deposit, book.SIGNALS.signed],
  getSaved: (table, id) => savedRows[rowKey(table, id)],
});
const keyOf = (names, value) => Object.keys(names).find((key) => names[key] === value) || '';
const newRowId = (prefix) => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function toIsoDay(date) {
  if (!date) return '';
  const twoDigits = (n) => ('0' + n).slice(-2);
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

function parseDay(text) {
  const match = /^(\d+)-(\d+)-(\d+)/.exec(text || '');
  if (!match) return null;
  const date = new Date(+match[1], match[2] - 1, +match[3]);
  return +date === +book.TODAY ? book.TODAY : date; // screens compare with === TODAY
}

/* No cell can open a tag, or step out of an attribute such as data-go. A straight quote becomes a curly one. */
const cleanCell = (value) =>
  typeof value === 'number'
    ? value
    : String(value ?? '')
        .replace(/[<>]/g, '')
        .replaceAll('"', '”');
const toCells = (fields, record) => fields.map((field) => cleanCell(record[field]));
const toRecord = (fields, cells) => Object.fromEntries(fields.map((field, i) => [field, cells[i] ?? '']));

/* ---- From the screen to rows ---- */

const customerCells = (customer) =>
  toCells(CUSTOMER_FIELDS, {
    ...customer,
    line: LINE_NAMES[customer.line],
    stage: book.stageName(customer, book.stageOf(customer)),
    previousAgents: (customer.previousAgents || []).join(', '),
    price: customer.price || '',
    homeId: customer.homeId || '',
    agreedPrice: customer.agreedPrice || '',
    callbackAt: customer.callbackAt || '',
    consentChannel: customer.consent?.channel,
    consentDate: toIsoDay(customer.consent?.date),
    requested: customer.requested ? YES : '',
    finalSplit: Object.entries(customer.finalSplit || {})
      .map(([agent, share]) => `${agent}:${share}`)
      .join(', '),
  });

function careCells(entry, customer) {
  entry._id = entry._id || newRowId('L');
  return toCells(CARE_FIELDS, {
    ...entry,
    id: entry._id,
    date: toIsoDay(entry.date),
    customerId: customer.id,
    customerName: customer.name,
    mood: book.MOODS[entry.mood] || '',
    signals: (entry.signals || []).map((signal) => book.SIGNALS[signal]).join(', '),
    ces: entry.ces || '',
    miss: entry.miss ? YES : '',
  });
}

const homeCells = (home) =>
  toCells(HOME_FIELDS, {
    ...home,
    line: LINE_NAMES[home.line],
    step: book.homeStepName(home, home.step),
    recordedBy: home.recordedBy || home.foundBy || '',
    recordedOn: toIsoDay(home.recordedOn),
    price: home.price || '',
    photoCount: home.photos.length,
    history: home.history.map((line) => `${toIsoDay(line.date)} | ${line.who} | ${String(line.text).replace(/\s*\n\s*/g, ' ')}`).join('\n'),
  });

function taskCells(task, type) {
  task._id = task._id || newRowId('V');
  task._day = task._day || toIsoDay(task.date || book.TODAY);
  return toCells(TASK_FIELDS, {
    id: task._id,
    date: task._day,
    type: TASK_TYPES[type],
    who: type === 'feed' || type === 'phoneView' ? task.who : task.by || '',
    to: task.to || '',
    text: task.text,
    customerId: type === 'phoneView' ? task.customerId : task.requested || task.transfer || task.priceFor || '',
    kind: type === 'sale' ? task.kind : task.requested ? 'requested' : task.transfer ? 'transfer' : task.priceFor ? 'price' : '',
    state: task.seen || task.done ? DONE : '',
  });
}

const commissionCells = ({ id }) =>
  toCells(COMMISSION_FIELDS, {
    line: id,
    rate: book.COMMISSION_RATES[id],
    status: book.COMMISSION_CONFIRMED[id] ? CONFIRMED : 'Mức thử',
    agentShare: book.AGENT_SHARES_DECIDED[id] ? book.AGENT_SHARES[id] : '',
  });

function rowsOnScreen() {
  const oldestFirst = (list) => list.slice().reverse();
  const row = (table, cells) => ({ table, cells });
  return [
    ...book.HOMES.map((home) => row('homes', homeCells(home))),
    ...book.CUSTOMERS.flatMap((customer) => [
      row('customers', customerCells(customer)),
      ...customer.hist.map((entry) => row('care', careCells(entry, customer))),
    ]),
    ...inbox.sale.map((task) => row('tasks', taskCells(task, 'sale'))),
    ...inbox.lead.map((task) => row('tasks', taskCells(task, 'lead'))),
    ...oldestFirst(FEED).map((task) => row('tasks', taskCells(task, 'feed'))),
    ...oldestFirst(book.PHONE_VIEWS).map((view) => row('tasks', taskCells(view, 'phoneView'))),
    ...book.BUSINESS_LINES.map((line) => row('commission', commissionCells(line))),
  ];
}

/* ---- From rows to the screen. Objects already on screen are kept and refilled. ---- */

function replaceAll(list, items) {
  list.length = 0;
  items.forEach((item) => list.push(item));
}

function showStaff(rows) {
  replaceAll(
    book.STAFF,
    rows.map(({ cells }) => {
      const saved = toRecord(STAFF_FIELDS, cells);
      const person = book.STAFF_BY_NAME[saved.name] || {};
      Object.assign(person, {
        name: saved.name,
        team: +saved.team || 1,
        line: keyOf(LINE_NAMES, saved.line) || person.line || 'MB',
        joinedOn: parseDay(saved.joinedOn) || book.TODAY,
        leftOn: parseDay(saved.leftOn),
        leftReason: saved.leftReason,
      });
      book.STAFF_BY_NAME[person.name] = person;
      return person;
    }),
  );
}

function careByCustomer(rows) {
  const known = Object.fromEntries(book.CUSTOMERS.flatMap((customer) => customer.hist.map((entry) => [entry._id, entry])));
  const result = {};
  for (const { cells, version } of rows) {
    if (version === UNDONE) continue;
    const saved = toRecord(CARE_FIELDS, cells);
    const entry = Object.assign(known[saved.id] || {}, {
      _id: saved.id,
      date: parseDay(saved.date) || book.TODAY,
      who: saved.who,
      channel: saved.channel,
      said: String(saved.said),
      mood: Math.max(0, book.MOODS.indexOf(saved.mood)),
      signals: String(saved.signals)
        .split(', ')
        .map((name) => keyOf(book.SIGNALS, name))
        .filter(Boolean),
      note: String(saved.note),
      sale: String(saved.sale),
      guess: String(saved.guess),
      ces: +saved.ces || 0,
      miss: saved.miss === YES,
    });
    (result[saved.customerId] ??= []).push(entry);
  }
  return result;
}

function parseSplit(text) {
  if (!text) return null;
  return Object.fromEntries(
    String(text)
      .split(', ')
      .map((part) => part.split(':'))
      .map(([agent, share]) => [agent, +share]),
  );
}

/** Customers who went to another agent after a deposit. Only what the commission needs is kept, whatever the server sends. */
function showMovedCustomers(rows, careEntries) {
  replaceAll(
    book.MOVED_CUSTOMERS,
    rows.map(({ cells }) => {
      const saved = toRecord(CUSTOMER_FIELDS, cells);
      return {
        id: saved.id,
        name: 'Khách đã chuyển',
        phone: '',
        story: '',
        line: keyOf(LINE_NAMES, saved.line) || 'MB',
        carer: saved.carer,
        previousAgents: saved.previousAgents ? String(saved.previousAgents).split(', ') : [],
        price: +saved.price || 0,
        homeId: saved.homeId,
        agreedPrice: +saved.agreedPrice || 0,
        finalSplit: parseSplit(saved.finalSplit),
        hist: careEntries[saved.id] || [],
      };
    }),
  );
}

function showCustomers(rows, careEntries) {
  const known = Object.fromEntries(book.CUSTOMERS.map((customer) => [customer.id, customer]));
  replaceAll(
    book.CUSTOMERS,
    rows.map(({ cells }) => {
      const saved = toRecord(CUSTOMER_FIELDS, cells);
      const consent = { channel: saved.consentChannel, date: parseDay(saved.consentDate) || book.TODAY };
      const firstEntry = {
        date: consent.date,
        who: 'Hệ thống',
        channel: 'Tự động',
        said: '',
        mood: 0,
        signals: [],
        note: 'Khách có trong sổ',
      };
      return Object.assign(known[saved.id] || {}, {
        id: saved.id,
        name: String(saved.name),
        phone: String(saved.phone),
        line: keyOf(LINE_NAMES, saved.line) || 'MB',
        carer: saved.carer,
        previousAgents: saved.previousAgents ? String(saved.previousAgents).split(', ') : [],
        from: saved.from,
        story: String(saved.story),
        when: String(saved.when),
        loan: String(saved.loan),
        price: +saved.price || 0,
        homeId: saved.homeId,
        agreedPrice: +saved.agreedPrice || 0,
        callbackAt: saved.callbackAt,
        consent,
        requested: saved.requested === YES,
        finalSplit: parseSplit(saved.finalSplit),
        ...Object.fromEntries([...VISIT_FIELDS, ...DEAL_FIELDS].map((field) => [field, saved[field]])),
        hist: careEntries[saved.id] || [firstEntry],
      });
    }),
  );
}

function homeStepNumber(line, name) {
  for (let step = 4; step > 0; step--) if (book.homeStepName({ line }, step) === name) return step;
  return 0;
}

function parseHistoryLine(text) {
  const [date, who, ...rest] = text.split(' | ');
  return { date: parseDay(date) || book.TODAY, who: who || '', text: rest.join(' | ') };
}

function showHomes(rows, photos) {
  const known = Object.fromEntries(book.HOMES.map((home) => [home.id, home]));
  replaceAll(
    book.HOMES,
    rows.map(({ cells }) => {
      const saved = toRecord(HOME_FIELDS, cells);
      const home = known[saved.id] || {};
      const line = keyOf(LINE_NAMES, saved.line) || 'MB';
      showPhotos(home, Object.hasOwn(photos, saved.id) ? photos[saved.id] : [], +saved.photoCount || 0);
      return Object.assign(home, {
        id: saved.id,
        name: String(saved.name),
        line,
        step: homeStepNumber(line, saved.step),
        district: saved.district,
        agent: saved.agent,
        recordedBy: saved.recordedBy,
        recordedOn: parseDay(saved.recordedOn) || book.TODAY,
        price: +saved.price || 0,
        ...Object.fromEntries([...PLAIN_HOME_FIELDS, ...HOME_VISIT_FIELDS].map((field) => [field, saved[field]])),
        history: String(saved.history).split('\n').filter(Boolean).map(parseHistoryLine),
      });
    }),
  );
}

function showTasks(rows) {
  const lists = { sale: [], lead: [], feed: [], phoneView: [] };
  for (const { cells, version } of rows) {
    if (version === UNDONE) continue;
    const saved = toRecord(TASK_FIELDS, cells);
    const type = keyOf(TASK_TYPES, saved.type);
    if (!type) continue;
    const task = { _id: saved.id, _day: saved.date, text: String(saved.text) };
    if (type === 'feed') task.who = saved.who;
    else if (type === 'phoneView')
      Object.assign(task, { who: saved.who, customerId: saved.customerId, date: parseDay(saved.date) || book.TODAY });
    else {
      if (saved.who) task.by = saved.who;
      if (saved.to) task.to = saved.to;
      if (type === 'sale') Object.assign(task, { kind: saved.kind, seen: saved.state === DONE });
      else {
        if (saved.kind === 'requested') task.requested = saved.customerId;
        if (saved.kind === 'transfer') task.transfer = saved.customerId;
        if (saved.kind === 'price') task.priceFor = saved.customerId;
        task.done = saved.state === DONE;
      }
    }
    lists[type].push(task);
  }
  replaceAll(inbox.sale, lists.sale);
  replaceAll(inbox.lead, lists.lead);
  replaceAll(FEED, lists.feed.slice(-50).reverse());
  replaceAll(book.PHONE_VIEWS, lists.phoneView.slice(-300).reverse());
}

function showCommission(rows) {
  for (const { cells } of rows) {
    const saved = toRecord(COMMISSION_FIELDS, cells);
    if (book.COMMISSION_RATES[saved.line] == null) continue;
    book.COMMISSION_RATES[saved.line] = +saved.rate;
    book.COMMISSION_CONFIRMED[saved.line] = saved.status === CONFIRMED;
    // Empty: the owner has not decided, so the share the team proposes stays on screen.
    book.AGENT_SHARES_DECIDED[saved.line] = String(saved.agentShare ?? '') !== '';
    if (book.AGENT_SHARES_DECIDED[saved.line]) book.AGENT_SHARES[saved.line] = +saved.agentShare;
  }
}

const saleScreen = () => document.getElementById('f-sale').contentWindow;
const LEFT = 'Khách này không còn do bạn chăm, nên phần đang ghi về khách đã đóng và chưa được lưu. Cần hỏi thì nhắn chủ công ty.';

/** Customers of this agent who are not in the answer any more: the owner gave them to somebody else. */
function findGone(answer) {
  if (!agent) return [];
  const here = new Set(answer.customers.map(({ cells }) => cells[0]));
  return Object.keys(savedRows)
    .filter((key) => key.startsWith('customers|'))
    .map((key) => key.slice('customers|'.length))
    .filter((id) => !here.has(id));
}

function showBook(answer) {
  const gone = findGone(answer);
  book.scope.isOwnOnly = Boolean(agent);
  const careEntries = careByCustomer(answer.care);
  showStaff(answer.staff);
  showCustomers(answer.customers, careEntries);
  showMovedCustomers(answer.moved, careEntries);
  showHomes(answer.homes, answer.photos);
  showTasks(answer.tasks);
  showCommission(answer.commission);
  versions = {};
  for (const table of EDITABLE_TABLES) for (const { cells, version } of answer[table]) versions[rowKey(table, cells[0])] = version;
  savedRows = Object.fromEntries(rowsOnScreen().map(({ table, cells }) => [rowKey(table, cells[0]), cells]));
  lastAnswer = answer;
  if (gone.length && saleScreen().leaveCustomers(gone)) showBlocked(LEFT);
}

/* ---- What changed, and what to do when someone else changed it too ---- */

function changedRows() {
  const onScreen = new Set();
  const changed = [];
  for (const { table, cells } of rowsOnScreen()) {
    const key = rowKey(table, cells[0]);
    onScreen.add(key);
    if (!sameCells(savedRows[key], cells)) changed.push({ table, cells, version: versions[key] || 0 });
  }
  // Care entries and tasks that left the screen were undone.
  for (const [key, cells] of Object.entries(savedRows)) {
    const [table] = key.split('|');
    if (!onScreen.has(key) && (table === 'care' || table === 'tasks')) changed.push({ table, cells, undo: true });
  }
  return changed;
}

/** Rows about customers who may not be sent: gone to another agent, or refused as new. A step that a gone customer gave a home goes too. */
function leaveOutCustomers(mine, answer, ids) {
  const customers = ids.map((id) => ({ id, name: book.findCustomer(id)?.name, homeId: book.findCustomer(id)?.homeId }));
  const isNew = ({ table, cells }) => !savedRows[rowKey(table, cells[0])];
  const isKept = (change) => {
    if (customers.some((customer) => isAbout(change, customer, isNew(change)))) return false;
    // A line of mine that the server took out of my part of the book never comes back as a new one.
    if (change.table === 'care' || change.table === 'tasks')
      return isNew(change) || answer[change.table].some((row) => row.cells[0] === change.cells[0]);
    if (change.table !== 'homes' || !customers.some(({ homeId }) => homeId === change.cells[0]) || isNew(change)) return true;
    const before = savedRows[rowKey('homes', change.cells[0])];
    putBack(change.cells, before, [homeCell('step'), homeCell('history')]);
    return !sameCells(change.cells, before);
  };
  return mine.filter(isKept);
}

/** The server refuses a number that is in the book already, but does not say which. So new customers go one at a time. */
function sendOneNewCustomer(changed) {
  if (!agent) return changed;
  const isNewCustomer = ({ table, cells }) => table === 'customers' && !savedRows[rowKey(table, cells[0])];
  const later = changed.filter(isNewCustomer).slice(1);
  return changed.filter((change) => !later.some(({ cells: [id, name] }) => isAbout(change, { id, name }, true)));
}

const visitCells = VISIT_FIELDS.map((field) => CUSTOMER_FIELDS.indexOf(field));
const HOME_ID_CELL = CUSTOMER_FIELDS.indexOf('homeId');

/** A customer pressed something about their viewing or offer at the same moment as the agent. What the customer pressed stands:
    an answer to an old offer must never land on a new one. Returns true when a change of the agent had to go. */
function keepOwnPresses(mine, before, saved) {
  if (mine.cells[HOME_ID_CELL] !== before[HOME_ID_CELL]) {
    // The agent moved the customer to another home, so everything about the old one goes, also a press of a second ago.
    for (const i of visitCells) saved.cells[i] = mine.cells[i];
    return false;
  }
  if ([HOME_ID_CELL, ...visitCells].every((i) => saved.cells[i] === before[i])) return false;
  const isMineLost = visitCells.some((i) => mine.cells[i] !== before[i] && mine.cells[i] !== saved.cells[i]);
  for (const i of visitCells) mine.cells[i] = before[i];
  return isMineLost;
}

const [STAGE_CELL, PRICE_CELL, AGREED_PRICE_CELL] = ['stage', 'price', 'agreedPrice'].map((field) => CUSTOMER_FIELDS.indexOf(field));
const SIGNALS_CELL = CARE_FIELDS.indexOf('signals');
const homeCell = (field) => HOME_FIELDS.indexOf(field);
const putBack = (cells, before, indexes) => {
  for (const i of indexes) cells[i] = before[i];
};

/** The customer moved to another home at the moment the agent wrote down a visit, a deposit or a signature for the old one.
    The words stay in the history. The step goes, so a deposit never lands on a home nobody agreed on. Returns those customers. */
function leaveOutStepsAtOldHome(mine, answer) {
  const old = {};
  for (const { table, cells } of mine) {
    const before = savedRows[rowKey(table, cells[0])];
    if (table !== 'customers' || !before || cells[HOME_ID_CELL] !== before[HOME_ID_CELL]) continue;
    const saved = answer.customers.find((row) => row.cells[0] === cells[0]);
    const steps = mine.filter(
      ({ table: name, cells: care, undo }) => name === 'care' && !undo && care[2] === cells[0] && care[SIGNALS_CELL],
    );
    if (!saved || !steps.length || saved.cells[HOME_ID_CELL] === before[HOME_ID_CELL]) continue;
    for (const step of steps) step.cells[SIGNALS_CELL] = '';
    putBack(cells, before, [STAGE_CELL, PRICE_CELL, AGREED_PRICE_CELL]);
    old[cells[0]] = before[HOME_ID_CELL];
  }
  for (const { table, cells } of mine) {
    const before = savedRows[rowKey(table, cells[0])];
    if (table === 'homes' && before && Object.values(old).includes(cells[0]))
      putBack(cells, before, [homeCell('step'), homeCell('history')]);
  }
  return Object.keys(old);
}

/** Someone found out about a mortgage while this page was older. That stops deposits, so it stands, and nothing of mine may say otherwise. */
function keepMortgage(mine, before, saved) {
  const mortgage = homeCell('mortgage');
  if (mine[mortgage] === before[mortgage] || saved[mortgage] !== 'Đang thế chấp' || before[mortgage] === saved[mortgage]) return false;
  const known = String(before[homeCell('history')]).split('\n').filter(Boolean).length;
  const lines = String(mine[homeCell('history')]).split('\n').filter(Boolean);
  mine[homeCell('history')] = lines.filter((line, i) => i < known || !/thế chấp|giải chấp|cho chào/.test(line)).join('\n');
  putBack(mine, before, [mortgage, homeCell('mortgageCheckedOn'), homeCell('step')]);
  return true;
}

/** Puts my changed cells on top of the newest saved row. History lines and open times from both people are kept, a home never steps back.
    Returns true when a viewing, an answer or a mortgage of mine could not be kept. */
function mergeRow(mine, saved) {
  const before = savedRows[rowKey(mine.table, mine.cells[0])];
  if (!before) return false;
  const isMineLost =
    mine.table === 'customers'
      ? keepOwnPresses(mine, before, saved)
      : mine.table === 'homes' && keepMortgage(mine.cells, before, saved.cells);
  mine.cells.forEach((cell, i) => {
    if (cell === before[i]) return;
    const field = mine.table === 'homes' ? HOME_FIELDS[i] : '';
    if (field === 'history') {
      const lines = (text) => String(text).split('\n').filter(Boolean);
      const known = lines(before[i]).length;
      const theirs = lines(saved.cells[i]).slice(known); // also mine, when they were saved but the answer got lost
      saved.cells[i] = [
        ...lines(saved.cells[i]),
        ...lines(cell)
          .slice(known)
          .filter((line) => !theirs.includes(line)),
      ].join('\n');
      return;
    }
    if (field === 'openTimes') {
      const list = (text) => String(text).split(', ').filter(Boolean);
      const [mineNow, mineBefore] = [list(cell), list(before[i])];
      const kept = list(saved.cells[i]).filter((moment) => mineNow.includes(moment) || !mineBefore.includes(moment));
      saved.cells[i] = [...new Set([...kept, ...mineNow.filter((moment) => !mineBefore.includes(moment))])].sort().join(', ');
      return;
    }
    if (field === 'step') {
      const line = keyOf(LINE_NAMES, mine.cells[HOME_FIELDS.indexOf('line')]);
      if (homeStepNumber(line, cell) < homeStepNumber(line, saved.cells[i])) return;
    }
    saved.cells[i] = cell;
  });
  return isMineLost;
}

/** Returns the customers and homes that changed at the same moment, so mine was left out.
    refusedId: a customer whose viewing the server refused. It is left out in the same way, and the rest is still saved. */
function mergeRows(mine, answer, refusedId) {
  const lost = new Set(leaveOutStepsAtOldHome(mine, answer));
  for (const change of mine) {
    if (change.table === 'customers' && change.cells[0] === refusedId) {
      const before = savedRows[rowKey('customers', refusedId)];
      for (const field of ['viewingAt', 'viewingState'])
        change.cells[CUSTOMER_FIELDS.indexOf(field)] = before?.[CUSTOMER_FIELDS.indexOf(field)] ?? '';
    }
    const saved = answer[change.table].find((row) => row.cells[0] === change.cells[0]);
    if (change.undo) {
      if (saved) saved.version = UNDONE;
    } else if (!saved) answer[change.table].push({ cells: change.cells, version: 0 });
    else if (change.table === 'care')
      continue; // saved before, only the answer got lost
    else if (mergeRow(change, saved)) lost.add(change.cells[0]);
  }
  // The history must not say that something was agreed when it was left out.
  const isLostLine = ({ cells }) => {
    const entry = toRecord(CARE_FIELDS, cells);
    if (savedRows[rowKey('care', entry.id)]) return false;
    return entry.customerId === refusedId
      ? /^Hẹn xem lúc /.test(entry.note)
      : lost.has(entry.customerId) && book.visits.isAgentVisitLine(entry);
  };
  answer.care = answer.care.filter((row) => row.version !== 0 || !isLostLine(row));
  return lost;
}

/** Shows the merged book. My rows are compared with what the server holds now, so the next round sends what is still different.
    sameId: a new customer whose number was in the book already. */
function applyMerged(answer, changed, refusedId, sameId) {
  const gone = findGone(answer);
  const mine = agent ? leaveOutCustomers(changed, answer, sameId ? [...gone, sameId] : gone) : changed;
  const isLeftOut = gone.some((id) => changed.some((change) => isAbout(change, { id })));
  const cellsByRow = () =>
    Object.fromEntries(EDITABLE_TABLES.flatMap((table) => answer[table].map(({ cells }) => [rowKey(table, cells[0]), cells.slice()])));
  const onServer = cellsByRow();
  const lost = mergeRows(mine, answer, refusedId);
  const merged = cellsByRow();
  const mergedVersions = Object.fromEntries(
    EDITABLE_TABLES.flatMap((table) => answer[table].map(({ cells, version }) => [rowKey(table, cells[0]), version])),
  );
  showBook(answer);
  for (const change of mine) {
    const key = rowKey(change.table, change.cells[0]);
    if (change.undo) savedRows[key] = change.cells;
    else if (savedRows[key] && onServer[key])
      savedRows[key] = savedRows[key].map((cell, i) => (merged[key][i] === onServer[key][i] ? cell : onServer[key][i]));
    else delete savedRows[key]; // new, or left out by mergeRows
  }
  versions = mergedVersions;
  redrawFrames();
  if (isLeftOut) showBlocked(LEFT);
  if (refusedId || isLeftOut) return;
  const names = [...book.CUSTOMERS, ...book.HOMES].filter(({ id }) => lost.has(id)).map(({ name }) => name);
  if (names.length) showBlocked(`${names.join(', ')} vừa có người khác đổi cùng lúc với bạn. Phần đó chưa lưu. Xem lại rồi làm lại nhé.`);
}

/** True when nobody else changed anything and the server kept my rows as they are. The screen is then left alone, so the undo button still works. */
function onlyMyChanges(answer, mine) {
  const sentCells = Object.fromEntries(mine.map((change) => [rowKey(change.table, change.cells[0]), change.cells]));
  const known = new Set(TABLES.flatMap((table) => lastAnswer[table].map((row) => table + JSON.stringify(row))));
  const here = new Set(TABLES.flatMap((table) => answer[table].map((row) => rowKey(table, row.cells[0]))));
  // A row that is missing now was taken away by somebody else, such as a customer who went to another agent.
  if (TABLES.some((table) => lastAnswer[table].some((row) => !here.has(rowKey(table, row.cells[0]))))) return false;
  if (JSON.stringify(answer.moved) !== JSON.stringify(lastAnswer.moved)) return false;
  return TABLES.every((table) =>
    answer[table].every((row) => known.has(table + JSON.stringify(row)) || sameCells(sentCells[rowKey(table, row.cells[0])], row.cells)),
  );
}

function showIfNew(answer) {
  const content = (a) => JSON.stringify([...TABLES, 'moved', 'photos'].map((part) => a[part]));
  if (content(answer) === content(lastAnswer)) return;
  showBook(answer);
  redrawFrames();
}

/* ---- Talking to the server and to the person ---- */

function showStatus(text, look) {
  const bar = document.getElementById('save-status');
  bar.textContent = text;
  bar.className = look;
}

const blockedReasons = new Set();
function showBlocked(reason) {
  const saleScreen = document.getElementById('f-sale').contentDocument;
  saleScreen.getElementById('toastL').innerHTML = '';
  const box = document.getElementById('blocked');
  // More than one part can be refused. Each stays to be read until the person closes the box.
  if (box.style.display !== 'flex') blockedReasons.clear();
  blockedReasons.add(reason);
  box.querySelector('p').textContent = [...blockedReasons].join('\n');
  box.style.display = 'flex';
}

const clockText = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

function redrawFrames() {
  for (const id of ['f-owner', 'f-sale']) document.getElementById(id).contentWindow.redraw();
}

async function callServer(body, url = BOOK_URL) {
  // The header asks Cloudflare Access for a plain 401 when nobody is signed in, instead of its sign-in page.
  const options = {
    signal: AbortSignal.timeout(30_000),
    ...(needsSignIn && { redirect: 'manual', headers: { 'X-Requested-With': 'XMLHttpRequest' } }),
  };
  const response = await fetch(url, body ? { ...options, method: 'POST', body: JSON.stringify(body) } : options);
  if (response.type === 'opaqueredirect' || response.status === 401) return { ok: false, signIn: 'needed', error: 'Đăng nhập để mở sổ.' };
  const answer = { ...(await response.json()), status: response.status };
  // Whoever reached the server could have written tags there. The screens never get them.
  for (const table of TABLES) answer.data?.[table]?.forEach((row) => (row.cells = row.cells.map(cleanCell)));
  // Only opening the book lists the photos. Other answers carry the rows alone.
  if (answer.data) answer.data.photos = answer.photos ?? lastAnswer.photos;
  // Only opening the book says who is asking.
  if (answer.data && 'person' in answer) agent = answer.person?.role === 'sale' ? answer.person.name : '';
  if (answer.data?.customers) Object.assign(answer.data, ownPart(answer.data.customers, agent, CUSTOMER_FIELDS.indexOf('carer')));
  return answer;
}

/** Another person signed in on this phone. What is on screen belongs to the first one, so start again. */
function isSomeoneElse(answer) {
  const email = window.person?.email;
  if (!isLoaded || !email || !answer.person || answer.person.email === email) return false;
  isLoaded = false;
  location.reload();
  return true;
}

/** True when the server wants a sign-in. Someone who was locked out loses the page at once, with everything on it. */
function isTurnedAway(answer) {
  if (!answer.signIn) return false;
  if (!isLoaded) signInScreen.askToSignIn(answer.signIn, answer.error, answer.email);
  else if (answer.signIn === 'needed') {
    // What was typed stays here and is sent after signing in on the other tab.
    showStatus('', 'failed');
    const link = Object.assign(document.createElement('a'), {
      href: '/staff/sign-in',
      target: '_blank',
      textContent: 'Hết phiên. Bấm để đăng nhập lại, đừng đóng trang',
    });
    document.getElementById('save-status').append(link);
    signInScreen.askAgain(link, hasUnsaved());
    retryAt = Date.now() + 5000;
  } else {
    isLoaded = false;
    location.reload();
  }
  return true;
}

const PHONE_CELL = CUSTOMER_FIELDS.indexOf('phone');

/** A new number is sent whole, once. From the answer on, the phone of the agent holds the half hidden one, and that is no change to send. */
function takeHiddenPhones(answer) {
  if (!agent) return;
  for (const { cells } of answer.customers) {
    const customer = book.findCustomer(cells[0]);
    const saved = savedRows[rowKey('customers', cells[0])];
    if (!customer || !saved) continue;
    customer.phone = saved[PHONE_CELL] = String(cells[PHONE_CELL]);
    saleScreen().forgetDraft(customer.id);
  }
}

function markSaved(sent, answer) {
  const sentKeys = new Set();
  for (const change of sent) {
    const key = rowKey(change.table, change.cells[0]);
    sentKeys.add(key);
    if (change.undo) delete savedRows[key];
    else savedRows[key] = change.cells;
  }
  for (const table of EDITABLE_TABLES) {
    for (const { cells, version } of answer[table]) if (sentKeys.has(rowKey(table, cells[0]))) versions[rowKey(table, cells[0])] = version;
  }
}

const IS_FULL = /đã đầy|gần đầy|quá nhiều dòng/; // nothing is wrong with the rows then, so they stay here and are tried again

const findNewCustomer = (sent) =>
  agent && sent.find(({ table, cells }) => table === 'customers' && !savedRows[rowKey(table, cells[0])])?.cells[0];

async function save() {
  if (!isLoaded || isBusy || Date.now() < retryAt) return;
  const changed = sendOneNewCustomer(changedRows());
  if (!changed.length) isSendingApart = false;
  const sent = (isSendingApart ? splitRows(changed)[0] : changed).slice(0, 300);
  if (!sent.length) return;
  isBusy = true;
  showStatus('Đang lưu…', 'busy');
  try {
    const answer = await callServer({ rows: sent, typedBy: window.person?.email });
    failures = 0;
    if (isTurnedAway(answer)) return;
    if (answer.ok) {
      markSaved(sent, answer.data);
      takeHiddenPhones(answer.data);
      if (findGone(answer.data).length) applyMerged(answer.data, changedRows());
      else if (!changedRows().length) {
        if (onlyMyChanges(answer.data, sent)) lastAnswer = answer.data;
        else showIfNew(answer.data);
      }
      showStatus('Đã lưu · ' + clockText(), 'saved');
    } else if (answer.outdated) {
      applyMerged(answer.data, changedRows());
    } else if (answer.blocked && answer.viewingOf) {
      applyMerged(answer.data, changedRows(), answer.viewingOf);
      showBlocked(answer.error);
    } else if (answer.blocked && answer.samePhone && answer.data && findNewCustomer(sent)) {
      const id = findNewCustomer(sent);
      applyMerged(answer.data, changedRows(), '', id);
      showStatus('Khách mới chưa lưu', 'failed');
      saleScreen().showSamePhone(id, answer.error);
    } else if (answer.blocked && answer.data && findGone(answer.data).length) {
      // A customer went to another agent while this was on its way. The rest that was typed is still good.
      applyMerged(answer.data, changedRows());
      showStatus('Lần vừa rồi chưa lưu', 'failed');
    } else if (answer.blocked && answer.data && !IS_FULL.test(answer.error)) {
      if (!isSendingApart && splitRows(sent).length > 1) isSendingApart = true;
      else {
        const { kept, what } = setAside(sent, changedRows());
        applyMerged(answer.data, kept);
        showStatus('Có phần chưa lưu', 'failed');
        showBlocked(`${answer.error} Chưa lưu: ${what}`);
      }
    } else {
      showStatus(answer.error || 'Chưa lưu được, máy sẽ thử lại', 'failed');
      retryAt = Date.now() + 5000;
    }
  } catch (error) {
    console.warn(error);
    failures++;
    retryAt = Date.now() + Math.min(30_000, 3000 * failures);
    showStatus('Mất mạng, chưa lưu. Đừng đóng trang', 'failed');
  } finally {
    isBusy = false;
    if (isSendingApart) setTimeout(save);
  }
}

async function load() {
  if (isBusy || (isLoaded && changedRows().length)) return;
  isBusy = true;
  try {
    // Asked every half minute. With the mark the server mostly answers "the same", instead of sending the whole book over mobile data.
    const answer = await callServer(undefined, isLoaded && mark ? `${BOOK_URL}?mark=${encodeURIComponent(mark)}` : BOOK_URL);
    if (isTurnedAway(answer)) {
      if (!isLoaded) showStatus('', '');
      return;
    }
    if (!answer.ok) throw new Error(answer.error);
    if (isSomeoneElse(answer)) return;
    if (answer.isSame) return showStatus('Sổ chung · ' + clockText(), 'saved');
    if (isLoaded && changedRows().length) return;
    const newDay = answer.data.today !== toIsoDay(book.TODAY) && toIsoDay(new Date()) !== toIsoDay(book.TODAY);
    if (isLoaded && newDay) {
      location.reload();
      return;
    }
    mark = answer.mark ?? '';
    if (isLoaded) showIfNew(answer.data);
    else {
      showBook(answer.data);
      isLoaded = true;
      document.getElementById('login').classList.remove('locked');
      if (answer.person) signInScreen.welcome(answer.person);
      else signInScreen.onOpenBook();
      redrawFrames();
    }
    showStatus('Sổ chung · ' + clockText(), 'saved');
  } catch (error) {
    console.warn(error);
    showStatus(isLoaded ? 'Mất mạng, đang thử lại' : 'Chưa mở được sổ, đang thử lại', 'failed');
    if (!isLoaded) setTimeout(load, 5000);
  } finally {
    isBusy = false;
  }
}

/* ---- Photos, and an agent who leaves ---- */

const photoTools = {
  send: (path, body) => callServer(body, API + path),
  isHomeSaved: (id) => rowKey('homes', id) in versions,
  isTurnedAway: (answer) => isTurnedAway(answer),
  onSent(home, photo) {
    lastAnswer.photos = { ...lastAnswer.photos, [home.id]: [...(lastAnswer.photos[home.id] || []), photo.id] };
    const left = waitingPhotos().length;
    showStatus(left ? `Còn ${left} ảnh đang gửi…` : 'Đã lưu ảnh · ' + clockText(), left ? 'busy' : 'saved');
  },
  onWaiting: (count, hasFailed) =>
    showStatus(
      hasFailed ? `Mất mạng, còn ${count} ảnh chưa gửi. Đừng đóng trang` : `Còn ${count} ảnh đang gửi…`,
      hasFailed ? 'failed' : 'busy',
    ),
  onRefused(message) {
    showBlocked(message);
    redrawFrames();
  },
};

/** Takes a photo off a home. Returns what went wrong, or nothing. */
export async function removePhoto(home, photo) {
  if (photo.id && !photo.data) {
    const answer = await callServer({ id: photo.id }, `${API}/photos/remove`).catch(() => ({ error: 'Mất mạng. Thử lại nhé.' }));
    if (!answer.ok) return isTurnedAway(answer) ? 'Đăng nhập lại nhé.' : answer.error;
    lastAnswer.photos = { ...lastAnswer.photos, [home.id]: (lastAnswer.photos[home.id] || []).filter((id) => id !== photo.id) };
  }
  home.photos = home.photos.filter((other) => other.id !== photo.id);
}

/** An agent leaves, or comes back. Returns what went wrong, or nothing. */
export async function saveDeparture(name, change) {
  const answer = await callServer({ name, ...change }, `${API}/departures`).catch(() => ({ error: 'Mất mạng. Thử lại nhé.' }));
  if (!answer.ok) return isTurnedAway(answer) ? 'Đăng nhập lại nhé.' : answer.error;
  // Only the staff list changed. Rows someone is still typing on this phone are left alone.
  lastAnswer.staff = answer.data.staff;
  showStaff(answer.data.staff);
}

/** A link that opens the screens of one customer or home owner. Returns { address } or { error }. */
export async function makeLink(target) {
  const answer = await callServer(target, `${API}/links`).catch(() => ({ error: 'Mất mạng. Thử lại nhé.' }));
  if (answer.ok) return { address: answer.address, expiresAt: answer.expiresAt };
  return { error: isTurnedAway(answer) ? 'Đăng nhập lại nhé.' : answer.error };
}

/** Closes every link of one customer or home owner. Returns what went wrong, or nothing. */
export async function closeLinks(target) {
  const answer = await callServer(target, `${API}/links/lock`).catch(() => ({ error: 'Mất mạng. Thử lại nhé.' }));
  if (!answer.ok) return isTurnedAway(answer) ? 'Đăng nhập lại nhé.' : answer.error;
}

const noAnswer = () => ({ error: 'Mất mạng. Thử lại nhé.' });

/** The whole number of one customer, to dial at once. The server notes who asked. Returns { phone } or { error }. */
export async function askPhone(customerId) {
  const answer = await callServer({ customerId }, `${API}/calls`).catch(noAnswer);
  if (answer.ok) return { phone: String(answer.phone ?? '') };
  return { error: isTurnedAway(answer) ? 'Đăng nhập lại nhé.' : answer.error };
}

/** Asks the owner for a customer whose number is in the book already. Returns what went wrong, or nothing. */
export async function requestCustomer(phone) {
  const answer = await callServer({ phone }, `${API}/customer-requests`).catch(noAnswer);
  if (!answer.ok) return isTurnedAway(answer) ? 'Đăng nhập lại nhé.' : answer.error;
}

/** Deletes one customer everywhere. Returns the places where the name may still stand, or { error }. */
export async function deleteCustomer(id) {
  const answer = await callServer({ id, confirm: true }, `${API}/customers/delete`).catch(noAnswer);
  if (!answer.ok) return { error: isTurnedAway(answer) ? 'Đăng nhập lại nhé.' : answer.error };
  await load();
  return { places: answer.wordsToCheck };
}

const placesOf = (answer) =>
  answer.ok ? { places: answer.wordsToCheck } : { error: isTurnedAway(answer) ? 'Đăng nhập lại nhé.' : answer.error };

/** Where a deleted person may still be named: { places } or { error }. */
export const listWords = async () => placesOf(await callServer(undefined, `${API}/customers/words`).catch(noAnswer));

/** The owner read one place. isSamePerson: the words go. Returns the places that are left, or { error }. */
export async function decideWord(id, isSamePerson) {
  const answer = await callServer({ id, isSamePerson }, `${API}/customers/words`).catch(noAnswer);
  if (answer.ok && isSamePerson) await load();
  return placesOf(answer);
}

/** Calls written down next to numbers taken: { agents } or { error }. */
export async function agentChecks() {
  const answer = await callServer(undefined, `${API}/agent-checks`).catch(noAnswer);
  return answer.ok ? { agents: answer.agents } : { error: answer.error };
}

/** The nightly copies: { copies } or { error }. */
export async function listCopies() {
  const answer = await callServer(undefined, `${API}/copies`).catch(noAnswer);
  return answer.ok ? { copies: answer.copies } : { error: isTurnedAway(answer) ? 'Đăng nhập lại nhé.' : answer.error };
}

/** Puts the book back to one copy. Returns { stillToCheck } or { error }. */
export async function restoreCopy(id) {
  if (hasUnsaved()) return { error: 'Còn phần chưa lưu. Chờ vài giây rồi bấm lại.' };
  const answer = await callServer({ id, confirm: true }, `${API}/copies/restore`).catch(noAnswer);
  if (!answer.ok) return { error: isTurnedAway(answer) ? 'Đăng nhập lại nhé.' : answer.error };
  await load();
  return { stillToCheck: answer.stillToCheck ?? [] };
}

/** For someone who just pressed something as a customer: the agent's screen should know at once. */
export const refreshBook = () => load();

/** Something was typed here that the server does not have yet. */
export const hasUnsaved = () => isLoaded && Boolean(changedRows().length || waitingPhotos().length);

export function startSync(screen) {
  signInScreen = screen;
  document.body.classList.add('connected');
  showStatus('Đang mở sổ…', 'busy');
  load();
  setInterval(save, 1000);
  setInterval(() => isLoaded && sendNextPhoto(photoTools), 1000);
  setInterval(() => !document.hidden && load(), 30_000);
  document.addEventListener('visibilitychange', () => !document.hidden && load());
  const box = document.getElementById('blocked');
  box.querySelector('button').onclick = () => (box.style.display = 'none');
  addEventListener('beforeunload', (event) => {
    if (hasUnsaved()) event.preventDefault();
  });
}
