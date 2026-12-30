import { expect, test, vi } from 'vitest';
import { sharedBook } from '../src/shared/book/index.js';

// The screen expects the page it runs in. Finding homes only needs the book.
vi.hoisted(() => {
  globalThis.document = { addEventListener() {} };
  globalThis.window = { parent: {} };
});
vi.mock('../src/shared/frame.js', async () => ({ sharedBook: (await import('../src/shared/book/index.js')).sharedBook }));
vi.mock('../src/modules/sale/state.js', async () => ({
  book: (await import('../src/shared/book/index.js')).sharedBook,
  CURRENT_AGENT: 'Minh',
  state: { homeQuery: '', homeFilters: {}, wholeHomeList: '' },
}));
const { findHomes } = await import('../src/modules/sale/home-list.js');
const find = (filters) => findHomes(sharedBook.HOMES, 'Minh', filters);

test('every home of the company is listed once, my own apart from the others', () => {
  const { mine, others } = find();
  expect(mine.length + others.length).toBe(sharedBook.HOMES.length);
  expect(mine.length).toBeGreaterThan(0);
  expect(mine.every(({ agent }) => agent === 'Minh')).toBe(true);
  expect(others.some(({ agent }) => agent === 'Minh')).toBe(false);
});

test('a search looks through the homes of the whole company, without accents', () => {
  const home = find().others[0];
  expect(find({ query: home.id.toLowerCase() }).others).toContain(home);
  expect(find({ query: 'go vap' }).mine.every(({ district }) => district === 'Gò Vấp')).toBe(true);
  expect(find({ query: 'go vap' }).mine.length).toBeGreaterThan(0);
});

test('line, step and area narrow the list together', () => {
  const home = find().others[0];
  const { mine, others } = find({ line: home.line, step: String(home.step), area: home.district });
  expect(others).toContain(home);
  for (const found of [...mine, ...others]) {
    expect([found.line, found.step, found.district]).toEqual([home.line, home.step, home.district]);
  }
});

test('the lowest price comes first within one line', () => {
  const { mine, others } = find({ line: 'MB', sort: 'price' });
  for (const homes of [mine, others]) {
    const prices = homes.map(({ price }) => price || Infinity);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  }
});
