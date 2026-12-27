import { expect, test } from 'vitest';
import { wrapText } from '../src/shared/widgets/home-card.js';
import { SAMPLE_VIEWS } from './customer-views.js';
import { drawOpen } from './customer-page-helpers.js';

test('two homes are compared by what is known, and nothing is invented', () => {
  const { home } = SAMPLE_VIEWS.buyer.deposit;
  const mine = { ...home, price: 3400, area: 32, direction: 'Đông', frontage: '' };
  const other = { ...home, id: 'MB-09', price: 3600, area: 45, direction: '', frontage: '' };
  const screen = drawOpen({
    ...SAMPLE_VIEWS.buyer.deposit,
    step: 'before',
    deal: null,
    home: mine,
    otherHomes: [other],
    advice: { text: 'A', detail: 'B' },
  });
  expect(screen).toContain('<th scope="row">Giá</th><td>3,4 tỷ</td><td>3,6 tỷ</td>');
  expect(screen).toContain('<th scope="row">Diện tích</th><td>32 m²</td><td>45 m²</td>');
  expect(screen).toContain('<th scope="row">Hướng</th><td>Đông</td><td>Chưa ghi</td>');
  expect(screen).not.toContain('<th scope="row">Đường vào</th>');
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
