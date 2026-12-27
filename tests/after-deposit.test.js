import { expect, test } from 'vitest';
import { newHomeBook, typeHomeBook, typedDetails } from '../src/modules/customer/after-deposit.js';
import { newExtras } from '../src/modules/customer/extras.js';
import { escapeAll } from '../src/modules/customer/link.js';
import { describeTabs, drawScreen, guidesOf } from '../src/modules/customer/linked-screens.js';
import { SAMPLE_VIEWS, pressSample } from '../src/modules/customer/sample-views.js';
import { afterDepositTasks, readDeal, writeDeal } from '../src/shared/book/after-deposit.js';

const newState = (fields) => ({
  ...newExtras(),
  ...newHomeBook(),
  topic: '',
  question: '',
  tab: 'visit',
  open: new Set(),
  asking: '',
  loan: { own: 1100, years: 20, rate: 9 },
  isJourneyOpen: false,
  offerPrice: null,
  ...fields,
});
const views = Object.entries(SAMPLE_VIEWS).flatMap(([type, moments]) =>
  Object.entries(moments).map(([moment, view]) => [`${type} ${moment}`, view]),
);
const count = (text, pattern) => (text.match(pattern) ?? []).length;
const idsIn = (screen, pattern) => [...screen.matchAll(pattern)].map((match) => match[1]);

for (const [name, view] of views)
  for (const tab of Object.keys(describeTabs(view)))
    test(`${name}, ${tab}: one answer, at most one main button, no holes, no double ids`, () => {
      const closed = drawScreen(newState({ tab }), view);
      const open = drawScreen(newState({ tab, open: new Set(idsIn(closed, /data-expand="([^"]+)"/g)) }), view);
      for (const screen of [closed, open]) {
        expect(screen).toContain('raised');
        expect(count(screen, /class="main-button"/g)).toBeLessThanOrEqual(1);
        expect(screen).not.toMatch(/undefined|null|NaN|\[object/);
        const ids = idsIn(screen, / id="([^"]+)"/g);
        expect(new Set(ids).size, ids.filter((id, i) => ids.indexOf(id) !== i).join()).toBe(ids.length);
      }
    });

const { deposit, moved } = SAMPLE_VIEWS.buyer;

test('after the deposit the first thing on the screen is the step everything waits for, who does it and when', () => {
  const screen = drawScreen(newState(), deposit);
  expect(screen).toMatch(/Bước 2 trên 5[\s\S]*<h2>Ngân hàng cho vay<\/h2><p>Ngân hàng · Dự kiến 05\/01</);
  const late = { ...deposit, today: '2027-01-07' };
  expect(drawScreen(newState(), late)).toContain('Trễ hẹn 05/01');
  const empty = { ...deposit, deal: deposit.deal.map(({ id }) => ({ id, state: 'waiting', day: '', who: '' })) };
  expect(drawScreen(newState(), empty)).toMatch(/Bước 1 trên 5[\s\S]*Chưa có ngày hẹn/);
  const paidInFull = { ...deposit, deal: deposit.deal.map((step) => (step.id === 'loan' ? { ...step, state: 'skipped' } : step)) };
  expect(drawScreen(newState(), paidInFull)).toMatch(/Bước 2 trên 4[\s\S]*Nộp thuế/);
});

test('the hand-over is confirmed once, then the home book opens', () => {
  expect(drawScreen(newState(), moved)).toContain('data-action="confirmHandover" data-handover-mark="sample"');
  const { view } = pressSample(moved, 'confirmHandover', {});
  const screen = drawScreen(newState({ open: new Set(['handover']) }), view);
  expect(screen).not.toContain('confirmHandover');
  expect(screen).toContain('3 chìa, 1 điều khiển cổng');
});

test('a view of an older server, without anything about the deposit, still shows the old words', () => {
  const { deal, handover, repairs, wishes, lease, ...older } = moved;
  expect([deal, handover, repairs, wishes, lease].length).toBe(5);
  expect(drawScreen(newState({ tab: 'visit' }), older)).toContain('Bạn đã nhận nhà');
});

test('typed words stay words, on the way out and on the way back', () => {
  const state = newState({ open: new Set(['repairs']) });
  typeHomeBook({ target: { id: 'repair-text', value: '"><img src=x onerror=alert(1)>', dataset: {} } }, state);
  state.repair.place = 'water';
  expect(typedDetails('reportRepair', state)).toEqual({ place: 'water', text: '"><img src=x onerror=alert(1)>' });
  const { view } = pressSample(moved, 'reportRepair', typedDetails('reportRepair', state));
  expect(drawScreen(state, view)).not.toContain('<img src=x');
  const fromServer = escapeAll({
    ...moved,
    repairs: [{ id: 'a', day: '2026-12-20', place: 'roof', state: 'sent', doneOn: '', text: '<script>1</script>' }],
  });
  expect(drawScreen(state, fromServer)).not.toContain('<script>');
});

test('the guide only points at things that are there', () => {
  for (const [name, view] of views)
    for (const tab of Object.keys(describeTabs(view))) {
      const ids = (guidesOf(view)[tab] ?? []).map(([id]) => id);
      const screen = drawScreen(newState({ tab }), view);
      expect(
        ids.some((id) => screen.includes(`id="${id}"`)),
        `${name} ${tab}`,
      ).toBe(true);
    }
});

test('the book tells the agent who waits after the deposit', () => {
  const customer = { line: 'CT', dealSteps: '', repairs: '', handover: '', leaseEnd: '', leaseWish: '' };
  expect(afterDepositTasks(customer, '2027-01-10')).toEqual(['Chưa ghi bước kế tiếp, khách không biết đang tới đâu']);
  expect(afterDepositTasks({ ...customer, dealSteps: 'payment|working|2027-01-07|customer' }, '2027-01-10')).toEqual([
    'Đóng cọc và tháng đầu trễ 3 ngày',
  ]);
  const living = {
    ...customer,
    dealSteps: 'keys|done|2026-01-10|both',
    leaseEnd: '2027-02-01',
    repairs: 'a|2027-01-09|water|sent||Vòi hỏng',
  };
  expect(afterDepositTasks(living, '2027-01-10')).toEqual(['1 chỗ hỏng chưa ai nhận', 'Hết hạn thuê sau 22 ngày, hỏi khách ở tiếp không']);
  expect(afterDepositTasks({ ...living, repairs: '', leaseWish: 'leave' }, '2027-01-10')).toEqual(['Khách sẽ trả nhà, tìm người mới']);
});

test('steps are written the way the server reads them, and empty ones are left out', () => {
  const text = 'contract|done|2027-01-04|notary\nloan|skipped||';
  expect(writeDeal(readDeal({ line: 'MB', dealSteps: text }))).toBe(text);
  expect(readDeal({ line: 'MB', dealSteps: undefined })).toHaveLength(5);
});
