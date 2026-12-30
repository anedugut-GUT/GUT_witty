import { expect, test } from 'vitest';
import { homesMessage, matchHomes } from '../src/modules/sale/match-homes.js';

const home = (id, fields) => ({
  id,
  line: 'MB',
  name: 'Nhà phố',
  district: 'Bình Thạnh',
  price: 3,
  ownerPrice: 3,
  floorPrice: 2.8,
  rooms: 2,
  area: 45,
  step: 2,
  ...fields,
});
const customer = (story, fields) => ({ line: 'MB', story, loan: '', hist: [], ...fields });
const isOnOffer = ({ step }) => step === 2;
const idsOf = (who, homes) => matchHomes(who, homes, isOnOffer).homes.map((match) => match.home.id);

test('the right area comes first, then the price closest to the budget, three at most', () => {
  const homes = [
    home('far', { district: 'Gò Vấp', price: 3.1, ownerPrice: 3.1 }),
    home('low', { price: 2, ownerPrice: 2 }),
    home('best', { price: 3.1, ownerPrice: 3.1 }),
    home('good', {}),
    home('dear', { price: 5, ownerPrice: 5 }),
  ];
  expect(idsOf(customer('Cần căn hộ · 2 đến 4 tỷ · Bình Thạnh. Chị cần mua ở Bình Thạnh tầm 3 tỷ 2'), homes)).toEqual([
    'best',
    'good',
    'low',
  ]);
});

test('the own words of the customer are more exact than the range of the form', () => {
  const homes = [home('three', {}), home('four', { price: 3.9, ownerPrice: 3.9 })];
  expect(idsOf(customer('Cần 2 đến 4 tỷ. Tầm 3 tỷ thôi'), homes)).toEqual(['three']);
  expect(idsOf(customer('Cần 2 đến 4 tỷ.'), homes)).toEqual(['four', 'three']);
  expect(idsOf(customer('Trên 3,5 tỷ'), homes)).toEqual(['four']);
  expect(idsOf(customer('2 đến 4 tỷ · Bình Thạnh. Tầm 3 tỷ thôi'), homes)).toEqual(['three']);
});

test('a part of a district belongs to the district', () => {
  const homes = [
    home('part', { district: 'Hòa Xuân, Cẩm Lệ' }),
    home('whole', { district: 'Cẩm Lệ' }),
    home('other', { district: 'Hải Châu' }),
  ];
  const [first, second] = matchHomes(customer('Cẩm Lệ tầm 3 tỷ'), homes, isOnOffer).homes;
  expect([first, second].map(({ home: { id }, reasons }) => [id, reasons[0].isGood])).toEqual([
    ['part', true],
    ['whole', true],
  ]);
});

test('never a home that is taken, of another line, without a price, or whose price may be the floor price', () => {
  const homes = [
    home('taken', { step: 4 }),
    home('rent', { line: 'CT', rent: 9, price: 0.009 }),
    home('no price', { price: 0, ownerPrice: '' }),
    home('floor', { price: 2.8, ownerPrice: '' }),
    home('fine', {}),
  ];
  expect(idsOf(customer('Bình Thạnh tầm 3 tỷ'), homes)).toEqual(['fine']);
});

test('a renter pays by the month', () => {
  const homes = [home('nine', { line: 'CT', rent: 9, price: 0.009 }), home('twelve', { line: 'CT', rent: 12, price: 0.012 })];
  expect(idsOf(customer('Thuê ở Bình Thạnh dưới 10 triệu', { line: 'CT' }), homes)).toEqual(['nine']);
  expect(idsOf(customer('Khách mới', { line: 'CT', loan: '5 đến 10 triệu' }), homes)).toEqual(['nine']);
});

test('without an area or an amount nothing is guessed', () => {
  expect(matchHomes(customer('Khách mới, chưa nói chuyện lần nào.'), [home('a', {})], isOnOffer)).toEqual({ isKnown: false, homes: [] });
  expect(matchHomes(customer('Tầm 1 tỷ'), [home('a', {})], isOnOffer)).toEqual({ isKnown: true, homes: [] });
});

test('what does not fit is said, not hidden', () => {
  const [match] = matchHomes(
    customer('Bình Thạnh tầm 3 tỷ, 3 phòng ngủ'),
    [home('a', { district: 'Gò Vấp' }), home('b', { district: 'Bình Thạnh', price: 9, ownerPrice: 9 })],
    isOnOffer,
  ).homes;
  expect(match.reasons).toEqual([
    { isGood: false, text: 'Khác khu: Gò Vấp' },
    { isGood: true, text: 'Vừa ngân sách' },
    { isGood: false, text: 'Chỉ 2 phòng' },
  ]);
});

test('the message holds nothing that stays inside the company', () => {
  const homes = [{ home: home('a', { name: 'Nhà cô Ba', titleHolder: 'Cô Ba', location: '12 Lê Lợi' }) }];
  const message = homesMessage({ greeting: 'Chào chị, em là Minh.', title: 'chị', homes, priceText: () => '3 tỷ' });
  expect(message).toContain('3 tỷ, 2 phòng, 45 m²');
  expect(message).not.toMatch(/cô Ba|Lê Lợi|2[.,]8/i);
});
