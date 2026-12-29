import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sharedBook } from '../src/shared/book/index.js';
import { describePerson, listPeople } from '../src/modules/shell/try-customer.js';

const stages = { invited: 2, booked: 2, viewed: 3, offering: 3, paid: 4, living: 6, renter: 5, old: 3, nowhere: 1 };
const customer = (id, homeId, more = {}) => ({ id, line: 'MB', homeId, carer: 'Lan', ...more });
const LATER = '2099-01-02T09:00';
const book = {
  visits: sharedBook.visits,
  stageOf: ({ id }) => stages[id],
  HOMES: [
    { id: 'MB-01', line: 'MB', step: 3, agent: 'Minh', openTimes: LATER },
    { id: 'MB-02', line: 'MB', step: 4, agent: 'Minh', openTimes: '' },
    { id: 'CT-01', line: 'CT', step: 4, agent: 'Lan' },
    { id: 'HS-01', line: 'HS', step: 2, agent: 'An', monthlyReports: '2026-11|20|21.6|8.8|' },
  ],
  CUSTOMERS: [
    customer('nowhere', ''),
    customer('old', 'MB-01'),
    customer('invited', 'MB-01', { viewingAt: LATER, viewingState: '' }),
    customer('booked', 'MB-01', { viewingAt: LATER, viewingState: 'Khách đã nhận' }),
    customer('viewed', 'MB-01'),
    customer('offering', 'MB-01', { offerState: 'Chờ chủ nhà' }),
    customer('paid', 'MB-02'),
    customer('living', 'MB-02'),
    customer('renter', 'CT-01', { line: 'CT' }),
  ],
};

test('one person for every step on the way, the newest that fits, each with something to look at', () => {
  expect(listPeople(book).map(({ id, role, target }) => [id, role, target.id])).toEqual([
    ['invited', 'buyer', 'invited'],
    ['booked', 'buyer', 'booked'],
    ['looking', 'buyer', 'viewed'],
    ['offering', 'buyer', 'offering'],
    ['paid', 'buyer', 'paid'],
    ['living', 'buyer', 'living'],
    ['renter', 'renter', 'renter'],
    ['homeOwner', 'homeOwner', 'MB-01'],
    ['homestay', 'homeOwner', 'HS-01'],
  ]);
});

test('somebody of the agent of the role "Sale" comes first, so both sides can be tried together', () => {
  const people = { ...book, CUSTOMERS: [customer('old', 'MB-01', { carer: 'Minh' }), customer('viewed', 'MB-01')] };
  expect(listPeople(people).find(({ id }) => id === 'looking').target.id).toBe('old');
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
  const person = listPeople(book).find(({ id }) => id === 'looking');
  const home = { id: 'MB-01', line: 'MB', name: 'Nhà hẻm', photos: [{ url: '' }] };
  const told = describePerson({ findHome: () => home, homePrice: () => '3 tỷ' }, person);
  expect(Object.keys(told).sort()).toEqual(['credit', 'id', 'name', 'picture', 'price', 'text']);
  expect(told).toMatchObject({ id: 'looking', text: 'Đã xem nhà', name: 'Nhà hẻm', price: '3 tỷ' });
  expect(told.credit).toMatch(/Flickr|Pexels/);
});
