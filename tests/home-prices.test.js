import { expect, test } from 'vitest';
import { readBack, readHomePrices } from '../src/modules/sale/home-prices.js';

test.each([
  ['3 tỷ 2', 3.2],
  ['3 tỷ rưỡi', 3.5],
  ['3200', 3.2],
  ['4,2', 4.2],
])('a price typed the way people say it is kept right: "%s"', (ownerPrice, price) => {
  expect(readHomePrices({ line: 'MB', ownerPrice })).toMatchObject({ problem: '', ownerPrice: price });
});

test('a rent and a night too, each in its own unit', () => {
  expect(readHomePrices({ line: 'CT', rent: '9tr5', floorPrice: '9 triệu' })).toMatchObject({ problem: '', rent: 9.5, floorPrice: 9 });
  expect(readHomePrices({ line: 'HS', nightlyPriceInput: '900000', floorPrice: '800' })).toMatchObject({
    problem: '',
    nightlyPrice: 0.9,
    floorPrice: 800,
  });
  expect(readHomePrices({ line: 'HS', nightlyPriceInput: '900' }).nightlyPrice).toBe(0.9);
});

test('the agent reads back what the book understood, and is asked again when it is unclear', () => {
  expect(readBack({ line: 'MB', ownerPrice: '3200' }, 'ownerPrice').text).toBe('Đọc là 3,2 tỷ');
  expect(readBack({ line: 'HS', nightlyPriceInput: '1tr2' }, 'nightlyPriceInput').text).toBe('Đọc là 1.200 nghìn một đêm');
  expect(readBack({ line: 'MB', ownerPrice: '3 tỷ hai' }, 'ownerPrice').isClear).toBe(false);
  expect(readBack({ line: 'MB', ownerPrice: '' }, 'ownerPrice')).toEqual({ text: '', isClear: true });
});

test('an unclear price, no price for a home for sale, and a floor above the asking price are not saved', () => {
  expect(readHomePrices({ line: 'MB', ownerPrice: '3 tỷ hai' }).problem).toContain('Giá bán: chưa rõ');
  expect(readHomePrices({ line: 'MB' }).problem).toContain('Giá bán');
  expect(readHomePrices({ line: 'MB', ownerPrice: '3,2 tỷ', floorPrice: '3 tỷ 250' }).problem).toContain('cao hơn giá bán');
  expect(readHomePrices({ line: 'MB', ownerPrice: '3,2 tỷ', floorPrice: '3 tỷ 2' }).problem).toBe('');
});
