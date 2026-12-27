import { expect, test } from 'vitest';
import { WISHES, findProblems, readAskedHome, showPhone } from '../src/modules/start/form.js';
import { cardAddress } from '../src/shared/home-code.js';

const good = { wish: 'buy', name: 'Chị Hương', phone: '0912 345 678', channel: 'Zalo', isAgreed: true };

test('a phone number is accepted the way people write it', () => {
  for (const phone of ['0912345678', '0912 345 678', '0912.345.678', '+84 912 345 678', '84912345678']) {
    expect(showPhone(phone), phone).toBe('0912 345 678');
    expect(findProblems({ ...good, phone })).toEqual({});
  }
  for (const phone of ['', '0912', '0212345678', '09123456789']) expect(findProblems({ ...good, phone }), phone).toHaveProperty('phone');
});

test('nothing is sent without a wish, a name, a way to reach the person and their yes, in the order of the page', () => {
  expect(Object.keys(findProblems({ wish: '', name: ' ', phone: '', channel: '', isAgreed: false }))).toEqual([
    'wish',
    'name',
    'phone',
    'channel',
    'isAgreed',
  ]);
});

test('every wish has a picture and words of its own', () => {
  for (const { title, detail, photo } of Object.values(WISHES)) expect([title, detail, photo].every(Boolean)).toBe(true);
});

const ODD_IDS = [
  '',
  'MB-',
  'XX-01',
  'mb-01',
  'MB-1234567',
  'MB-01 ',
  'MB-01\n',
  'MB-01&x=1',
  'MB-01#link=abc',
  '<img>',
  'link=abc',
  undefined,
  1,
  ['MB-01'],
];

test('the address on the picture carries the number of a home and nothing else', () => {
  expect(cardAddress('https://example.test', 'MB-01')).toBe('https://example.test/start#home=MB-01');
  for (const id of ODD_IDS) expect(cardAddress('https://example.test', id), String(id)).toBe('https://example.test/start');
});

test('the start page takes a home from the address only when it is a real number', () => {
  expect(readAskedHome('#home=MB-01')).toEqual({ homeId: 'MB-01', wish: 'buy' });
  expect(readAskedHome('#home=CT-7')).toEqual({ homeId: 'CT-7', wish: 'rent' });
  expect(readAskedHome('#home=HS-123456')).toEqual({ homeId: 'HS-123456', wish: 'homestay' });
  for (const id of ODD_IDS.filter((value) => typeof value === 'string')) expect(readAskedHome(`#home=${id}`), id).toBeNull();
  expect(readAskedHome('#link=MB-01')).toBeNull();
});
