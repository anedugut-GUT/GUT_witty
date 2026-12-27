import { expect, test } from 'vitest';
import { listGuideSteps, stageOf, welcomeOf } from '../src/modules/customer/guide-words.js';
import { newHomeBook } from '../src/modules/customer/after-deposit.js';
import { newExtras } from '../src/modules/customer/extras.js';
import { describeTabs, drawScreen, guidesOf } from '../src/modules/customer/linked-screens.js';
import { SAMPLE_VIEWS } from '../src/modules/customer/sample-views.js';

const views = Object.values(SAMPLE_VIEWS).flatMap((moments) => Object.values(moments));
const state = {
  ...newExtras(),
  ...newHomeBook(),
  topic: '',
  question: '',
  open: new Set(),
  asking: '',
  loan: { own: 1000, years: 20, rate: 9 },
  offerPrice: null,
};
const stepsFor = (view, hasVoice = false) =>
  listGuideSteps(describeTabs(view), (tab) => ({ screen: drawScreen({ ...state, tab }, view), guides: guidesOf(view) }), { hasVoice });

test('every kind of page has its own hello with three things', () => {
  expect(views.map(stageOf)).toEqual(['deposit', 'living', 'living', 'homestay']);
  expect(stageOf(null)).toBe('looking');
  expect(stageOf({ role: 'homeOwner', home: { line: 'Mua bán' }, deal: null })).toBe('owner');
  for (const stage of ['looking', 'deposit', 'living', 'owner', 'ownerDeal', 'homestay']) expect(welcomeOf(stage).points).toHaveLength(3);
});

test('the walk goes through all four tabs, points only at what is there, and stays short', () => {
  for (const view of views) {
    const steps = stepsFor(view);
    expect(new Set(steps.map(({ tab }) => tab))).toEqual(new Set(['visit', 'home', 'papers', 'support']));
    expect(steps.length).toBeLessThanOrEqual(12);
    for (const { tab, id, isTab } of steps.slice(0, -1)) if (!isTab) expect(drawScreen({ ...state, tab }, view)).toContain(`id="${id}"`);
    expect(steps.at(-1)).toMatchObject({ tab: 'visit', id: 'guide-open' });
  }
});

test('the button that reads aloud is only pointed at when the phone has a voice', () => {
  const ids = (hasVoice) => stepsFor(views[0], hasVoice).map(({ id }) => id);
  expect(ids(false)).not.toContain('read-aloud');
  expect(ids(true)).toContain('read-aloud');
});
