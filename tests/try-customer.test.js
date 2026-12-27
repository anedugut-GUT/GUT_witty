import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { describePerson, listPeople } from '../src/modules/shell/try-customer.js';

const stages = { a: 2, b: 4, c: 5, d: 1 };
const customer = (id, line, homeId, carer) => ({ id, line, homeId, carer });
const book = {
  stageOf: ({ id }) => stages[id],
  HOMES: [
    { id: 'MB-01', line: 'MB', step: 3, agent: 'Minh' },
    { id: 'MB-02', line: 'MB', step: 4, agent: 'Minh' },
    { id: 'CT-01', line: 'CT', step: 4, agent: 'Lan' },
    { id: 'HS-01', line: 'HS', step: 2, agent: 'An' },
  ],
  CUSTOMERS: [
    customer('d', 'MB', '', 'Minh'),
    customer('a', 'MB', 'MB-01', 'Minh'),
    customer('b', 'MB', 'MB-02', 'Lan'),
    customer('c', 'CT', 'CT-01', 'Lan'),
  ],
};

test('the first page offers one person of every kind, each with something to look at', () => {
  expect(listPeople(book).map(({ id, role, target }) => [id, role, target.id])).toEqual([
    ['looking', 'buyer', 'a'],
    ['paid', 'buyer', 'b'],
    ['renter', 'renter', 'c'],
  ]);
});

test('kinds nobody fits are left out instead of opening an empty page', () => {
  expect(listPeople({ ...book, CUSTOMERS: [], HOMES: [] }).map(({ id }) => id)).toEqual([]);
});

test('the pages for someone new may stand in our own phone, and in nobody else’s page', () => {
  const headers = readFileSync('public/_headers', 'utf8');
  for (const page of ['/start*', '/afford*', '/customer*']) {
    const rules = headers.slice(headers.indexOf(`\n${page}\n`) + 1).split(/\n(?=\/)/)[0];
    expect(rules, page).toContain("frame-ancestors 'self'");
  }
});

test('what the customer page hears about somebody to look as holds no name and no number of a person', () => {
  const [person] = listPeople(book);
  const home = { id: 'MB-01', line: 'MB', name: 'Nhà hẻm', photos: [{ url: '' }] };
  const told = describePerson({ findHome: () => home, homePrice: () => '3 tỷ' }, person);
  expect(Object.keys(told).sort()).toEqual(['credit', 'id', 'name', 'picture', 'price', 'text']);
  expect(told).toMatchObject({ id: 'looking', text: 'Người mua', name: 'Nhà hẻm', price: '3 tỷ' });
  expect(told.credit).toMatch(/Flickr|Pexels/);
});
