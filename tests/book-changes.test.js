import { expect, test } from 'vitest';
import { TABLES, applyChanges, listNewRows } from '../src/modules/shell/book-changes.js';

const row = (id, words, version = 1) => ({ cells: [id, words], version });
const empty = () => Object.fromEntries(TABLES.map((table) => [table, []]));
const held = () => ({
  ...empty(),
  today: '2026-12-27',
  revision: 7,
  photos: { 'MB-01': ['a'] },
  customers: [row('K1', 'one'), row('K2', 'two'), row('K3', 'three')],
  care: [row('L1', 'call')],
});
const changes = (tables, revision = 9) => ({ ...empty(), today: '2026-12-28', revision, ...tables });

test('changed rows keep their place, new ones come last, and the rest are the same objects', () => {
  const before = held();
  const copy = structuredClone(before);
  const next = applyChanges(before, changes({ customers: [row('K2', 'TWO', 2), row('K4', 'four')], care: [row('L1', 'call', -1)] }));
  expect(next.customers.map(({ cells }) => cells[1])).toEqual(['one', 'TWO', 'three', 'four']);
  expect(next.customers[0]).toBe(before.customers[0]);
  expect(next.care).toEqual([row('L1', 'call', -1)]);
  expect([next.revision, next.today, next.photos]).toEqual([9, '2026-12-28', before.photos]);
  expect(before).toEqual(copy); // an answer that is dropped must leave no trace
});

test('nothing new keeps every list as it is', () => {
  const before = held();
  const next = applyChanges(before, changes({}, 8));
  for (const table of TABLES) expect(next[table]).toBe(before[table]);
  expect(listNewRows(before, next)).toEqual([]);
});

test('only rows that really differ count as new, also in an answer that holds the whole book', () => {
  const before = held();
  expect(listNewRows(before, structuredClone(before))).toEqual([]);
  const whole = structuredClone(before);
  whole.customers[2] = row('K3', 'changed', 2);
  expect(listNewRows(before, whole)).toEqual([{ table: 'customers', row: row('K3', 'changed', 2) }]);
  const again = applyChanges(before, changes({ customers: [row('K1', 'one')] })); // sent once more after losing signal
  expect(listNewRows(before, again)).toEqual([]);
});

test('changes put on one after another give the same book as all at once', () => {
  const first = changes({ customers: [row('K1', 'a', 2), row('K4', 'x')] }, 8);
  const second = changes({ customers: [row('K1', 'b', 3), row('K5', 'y')] }, 9);
  const both = changes({ customers: [row('K1', 'b', 3), row('K4', 'x'), row('K5', 'y')] }, 9);
  expect(applyChanges(applyChanges(held(), first), second)).toEqual(applyChanges(held(), both));
  expect(applyChanges(applyChanges(held(), first), both)).toEqual(applyChanges(held(), both));
});
