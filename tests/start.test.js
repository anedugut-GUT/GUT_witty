import { expect, test } from 'vitest';
import { WISHES, findProblems, showPhone } from '../src/modules/start/form.js';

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
