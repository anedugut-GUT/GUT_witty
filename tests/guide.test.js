import { expect, test } from 'vitest';
import { drawHello, stageOf } from '../src/modules/customer/hello.js';
import { SAMPLE_VIEWS } from './customer-views.js';
import { count } from './customer-page-helpers.js';

const views = Object.values(SAMPLE_VIEWS).flatMap((moments) => Object.values(moments));

test('every kind of page has its own hello with three things', () => {
  expect(views.map(stageOf)).toEqual(['deposit', 'living', 'living', 'homestay']);
  expect(stageOf({ role: 'buyer', home: null, deal: null, step: 'before' })).toBe('looking');
  expect(stageOf({ role: 'homeOwner', home: { line: 'Mua bán' }, deal: null })).toBe('owner');
  expect(stageOf({ role: 'homeOwner', home: { line: 'Mua bán' }, deal: [] })).toBe('ownerDeal');
  for (const stage of ['looking', 'deposit', 'living', 'owner', 'ownerDeal', 'homestay']) {
    const sheet = drawHello(stage);
    expect(count(sheet, /<li>/g), stage).toBe(3);
    expect(count(sheet, /class="main-button"/g), stage).toBe(1);
  }
});
