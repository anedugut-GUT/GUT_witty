import { expect, test } from 'vitest';
import { formatPriceNumber, isAtLeast, readPrice, readSavedPrice } from '../src/shared/price.js';

test.each([
  ['3,3 tỷ', 3.3],
  ['anh trả 3.3 tỷ', 3.3],
  ['3 tỷ 50 triệu', 3.05],
  ['3 tỷ 5 triệu', 3.005],
  ['3 tỷ 250tr', 3.25],
  ['3 tỷ 2', 3.2],
  ['3 tỷ 25', 3.25],
  ['3 tỷ 2 trăm', 3.2],
  ['3 tỷ rưỡi', 3.5],
  ['3 ty ruoi', 3.5],
  ['3 tỉ 2 nhé', 3.2],
  ['3 tỷ 255 triệu 500 nghìn', 3.2555],
  ['3.255.500.000', 3.2555],
  ['3.255.500.000 đ', 3.2555],
  ['3,255 tỷ', 3.255],
  ['3.255,5 triệu', 3.2555],
  ['3.255 triệu', 3.255],
  ['8 trăm triệu', 0.8],
  ['850 triệu', 0.85],
  ['3200', 3.2],
  ['3,2', 3.2],
  [3.3, 3.3],
])('a home for sale: "%s" is %d billion', (text, price) => expect(readPrice(text, 'MB')).toBe(price));

test.each([
  ['chị trả 8 triệu', 8],
  ['9tr5', 9.5],
  ['9 triệu rưỡi', 9.5],
  ['9 triệu 500', 9.5],
  ['9 triệu 50 nghìn', 9.05],
  ['8 triệu 1 tháng', 8],
  ['8tr/tháng', 8],
  ['7.456.700', 7.4567],
  ['7,456 triệu', 7.456],
  ['9500k', 9.5],
  ['9500', 9.5],
  ['8', 8],
])('a rental: "%s" is %d million a month', (text, price) => expect(readPrice(text, 'CT')).toBe(price));

test.each([
  ['900', 0.9],
  ['900000', 0.9],
  ['900.000', 0.9],
  ['900k', 0.9],
  ['1tr2', 1.2],
  ['1.200', 1.2],
  ['1,2 triệu một đêm', 1.2],
])('a night: "%s" is %d million', (text, price) => expect(readPrice(text, 'HS')).toBe(price));

test.each([
  ['MB', ''],
  ['MB', 'chưa chốt'],
  ['MB', '-3'],
  ['MB', '3,2 - 3,3 tỷ'],
  ['MB', '3 tỷ 2 tới 3 tỷ 3'],
  ['MB', '3,3 tỷ, giảm còn 3,1 tỷ'],
  ['MB', '3 tỷ hai'],
  ['MB', '3,2 tỷ 5'],
  ['MB', '3 tỷ 2 trăm 5'],
  ['MB', '3 tỷ 2 rưỡi'],
  ['MB', '3 tỷ 1200 triệu'],
  ['MB', '3t2'],
  ['MB', '3,25,5'],
  ['MB', '850000'],
  ['CT', '900'],
])('%s: "%s" can be meant in more than one way, so it is not guessed', (line, text) => expect(readPrice(text, line)).toBe(0));

test('a price is kept and compared to the last dong, never rounded', () => {
  expect(formatPriceNumber(3.2555)).toBe('3,2555');
  expect(formatPriceNumber(30)).toBe('30');
  expect(isAtLeast(3.2995, 3.3)).toBe(false);
  expect(isAtLeast(0.1 + 0.2, 0.3)).toBe(true);
  expect(isAtLeast(3.299999999, 3.3)).toBe(false);
});

test('a cell saved by an older page is read in its own unit', () => {
  expect(readSavedPrice(3200, 'MB')).toBe(3.2);
  expect(readSavedPrice(150, 'CT')).toBe(150);
  expect(readSavedPrice('8 triệu', 'CT')).toBe(8);
  expect(readSavedPrice('150', 'CT')).toBe(150);
  expect(readSavedPrice('', 'MB')).toBe(0);
});
