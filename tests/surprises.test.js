import { expect, test } from 'vitest';
import { compareHomes } from '../src/modules/customer/compare.js';
import { speakable } from '../src/modules/customer/read-aloud.js';
import { wrapText } from '../src/shared/widgets/home-card.js';

test('signs are read as words', () => {
  expect(speakable('Chủ nhật, 03/01 9:30')).toBe('Chủ nhật, ngày 3 tháng 1, 9 giờ 30');
  expect(speakable('Kiểm ngày 26/12')).toBe('Kiểm ngày 26 tháng 12');
  expect(speakable('32 m², 106 triệu một m²')).toBe('32 mét vuông, 106 triệu một mét vuông');
  expect(speakable('Lúc 14:00 · lãi 9%')).toBe('Lúc 14 giờ, lãi 9 phần trăm');
});

test('two homes are compared by what is known, and nothing is invented', () => {
  const mine = { price: 3400, area: 32, rooms: 2, toilet: 1, direction: 'Đông', papers: [{ state: 'done' }, { state: 'waiting' }] };
  const other = { price: 3600, area: 45, rooms: 2, toilet: '', direction: '' };
  const rows = Object.fromEntries(
    compareHomes({ mine, other, loan: { own: 1000, years: 20, rate: 9 }, isRental: false, money: (value) => `${value} triệu` }).map(
      (row) => [row.id, row],
    ),
  );
  expect(rows.price).toMatchObject({ mine: '3400 triệu', other: '3600 triệu', better: 'mine' });
  expect(rows.area.better).toBe('other');
  expect(rows.rooms.better).toBe('');
  expect(rows.toilet).toMatchObject({ mine: 1, other: '', better: '' });
  expect(rows.papers).toMatchObject({ mine: '1 trên 2 đã kiểm', other: '' });
  expect(rows.frontage).toBeUndefined();
  const rental = compareHomes({ mine, other, loan: null, isRental: true, money: String }).map((row) => row.name);
  expect(rental[0]).toBe('Tiền thuê một tháng');
  expect(rental.some((name) => /Vay|m²/.test(name))).toBe(false);
});

test('long names on the card break into lines and never run over the edge', () => {
  const measure = (text) => text.length;
  expect(wrapText(measure, 'Nhà hẻm Gò Vấp', 8, 3)).toEqual(['Nhà hẻm', 'Gò Vấp']);
  expect(wrapText(measure, 'một hai ba bốn năm sáu', 7, 2)).toEqual([
    'một hai',
    'ba bốn…'.length <= 7 ? 'ba bốn…' : 'ba bốn'.slice(0, 6) + '…',
  ]);
  expect(wrapText(measure, '', 7, 2)).toEqual(['']);
});
