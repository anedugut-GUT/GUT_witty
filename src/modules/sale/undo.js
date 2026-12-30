/* Takes back a talk that was just saved. Only what this save changed goes back, and only where nobody changed it again since. */
import { book } from './state.js';

const CUSTOMER_FIELDS = ['callbackAt', 'homeId', 'price', 'story', 'when', 'loan', ...book.visits.VISIT_FIELDS];
const takeFields = (row, fields) => Object.fromEntries(fields.map((field) => [field, row[field]]));
const putBack = (row, before, after) => {
  for (const field of Object.keys(before)) if (row[field] === after[field]) row[field] = before[field];
};
const isSameLine = (line, other) => line.who === other.who && line.text === other.text && +line.date === +other.date;

let lastSave = null;

/** Call it before the talk is written. The answer is called once everything is written. */
export function startSave(customer, homeId, feed = []) {
  const home = homeId ? book.findHome(homeId) : null;
  const before = takeFields(customer, CUSTOMER_FIELDS);
  const stepBefore = home && takeFields(home, ['step']);
  const linesBefore = home?.history.length ?? 0;
  const newestBefore = feed[0];
  return () => {
    lastSave = {
      customerId: customer.id,
      entry: customer.hist.at(-1),
      before,
      after: takeFields(customer, CUSTOMER_FIELDS),
      homeId: home?.id,
      stepBefore,
      stepAfter: home && takeFields(home, ['step']),
      lines: home?.history.slice(linesBefore) ?? [],
      feed,
      news: feed[0] === newestBefore ? null : feed[0],
    };
  };
}

const remove = (list, isGone) => {
  const at = list.findLastIndex(isGone);
  if (at >= 0) list.splice(at, 1);
  return at >= 0;
};

/** Returns false when there was nothing left to take back. */
export function undoSave() {
  const save = lastSave;
  lastSave = null;
  const customer = save && book.findCustomer(save.customerId);
  if (!customer || !remove(customer.hist, (entry) => entry === save.entry)) return false;
  putBack(customer, save.before, save.after);
  const home = save.homeId && book.findHome(save.homeId);
  if (home?.id) {
    putBack(home, save.stepBefore, save.stepAfter);
    for (const line of save.lines) remove(home.history, (other) => isSameLine(line, other));
  }
  if (save.news) remove(save.feed, (news) => news === save.news || (news._id && news._id === save.news._id));
  return true;
}
