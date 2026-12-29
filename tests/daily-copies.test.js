import { expect, test, vi } from 'vitest';
import { compareCopy, dropCopies, keepCopy, listCopies, rowsToRestore } from '../src/modules/shell/daily-copies.js';

const FIELDS = ['id', 'name', 'phone', 'story', 'when', 'loan', 'price', 'homeId'];
const customer = (id, name, story = '') => ({ cells: [id, name, '0900', story, '', '', 3, 'N1'], version: 4 });
const care = (id, customerId, note = '', version = 1) => ({ cells: [id, '2026-12-20', customerId, note], version });
const home = { cells: ['N1', 'Nhà 1'], version: 2 };
const full = {
  customers: [customer('A', 'An', 'Cần 2 phòng'), customer('B', 'Bình'), customer('C', 'Cúc')],
  care: [care('1', 'A'), care('2', 'B'), care('3', 'B', '', -1), care('4', 'C', 'Khách tự bấm: xin xóa thông tin')],
  homes: [home],
};

test('lost customers are found, and somebody who asked to be deleted is left out', () => {
  const now = { customers: [customer('A', 'An', 'Cần 2 phòng')], care: [], homes: [home] };
  const askedLater = { ...now, care: [care('9', 'B', 'Khách tự bấm: xin xóa thông tin')] };
  expect(compareCopy(full, askedLater, FIELDS).missing).toEqual([]);
  expect(compareCopy(full, now, FIELDS)).toEqual({ missing: [{ id: 'B', name: 'Bình' }], changed: [] });
});

test('words typed over are found, words added later are not', () => {
  const now = { ...full, customers: [customer('A', 'An', 'nhầm'), customer('B', 'Bình', 'mới ghi'), customer('C', 'Cúc')] };
  const { missing, changed } = compareCopy(full, now, FIELDS);
  expect(missing).toEqual([]);
  expect(changed).toMatchObject([{ id: 'A', field: 'story', before: 'Cần 2 phòng', current: 'nhầm' }]);
});

test('a customer comes back with their talks and home, without undone talks or doubles', () => {
  const rows = rowsToRestore(full, { customers: [], care: [], homes: [] }, ['B'], 7);
  expect(rows.customers.map(({ cells }) => cells[0])).toEqual(['B']);
  expect(rows.care.map(({ cells }) => cells[0])).toEqual(['2']);
  expect(rows.homes).toEqual([home]);
  expect(rowsToRestore(full, { customers: [], care: [care('2', 'B')], homes: [home] }, ['B'], 7)).toMatchObject({ care: [], homes: [] });
});

test('the first copy of a day stays, and only 14 days are kept', async () => {
  vi.stubGlobal('indexedDB', undefined);
  for (let day = 10; day < 26; day++) await keepCopy({ today: `2026-12-${day}`, ...full });
  await keepCopy({ today: '2026-12-25', ...full, customers: [customer('A', 'An')] });
  await keepCopy({ today: '2026-12-26', ...full, customers: [] });
  const copies = await listCopies();
  expect(copies).toHaveLength(14);
  expect(copies[0]).toMatchObject({ day: '2026-12-25' });
  expect(copies[0].customers).toHaveLength(3);
  await dropCopies();
  expect(await listCopies()).toEqual([]);
});
