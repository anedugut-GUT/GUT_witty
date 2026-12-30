import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import { newHomeBook, typeHomeBook, typedDetails } from '../src/modules/customer/after-deposit.js';
import { escapeAll } from '../src/modules/customer/link.js';
import { afterDepositTasks, readDeal, writeDeal } from '../src/shared/book/after-deposit.js';
import { SAMPLE_VIEWS, pressSample } from './customer-views.js';
import { count, draw, drawOpen, newState } from './customer-page-helpers.js';

const { deposit, moved } = SAMPLE_VIEWS.buyer;
const renting = SAMPLE_VIEWS.renter.moved;

test('after the deposit the first thing on the screen is the step everything waits for, who does it and when', () => {
  const screen = draw(deposit);
  expect(screen).toMatch(/bước 2 trên 5[\s\S]*<h2>Ngân hàng cho vay<\/h2><p>Ngân hàng · Dự kiến 05\/01</);
  const late = { ...deposit, today: '2027-01-07' };
  expect(draw(late)).toContain('Trễ hẹn 05/01');
  const empty = { ...deposit, deal: deposit.deal.map(({ id }) => ({ id, state: 'waiting', day: '', who: '' })) };
  expect(draw(empty)).toMatch(/bước 1 trên 5[\s\S]*Chưa có ngày hẹn/);
  const paidInFull = { ...deposit, deal: deposit.deal.map((step) => (step.id === 'loan' ? { ...step, state: 'skipped' } : step)) };
  expect(draw(paidInFull)).toMatch(/bước 2 trên 4[\s\S]*Nộp thuế/);
});

test('the hand-over is confirmed once, then the home book opens', () => {
  expect(draw(moved)).toContain('data-action="confirmHandover" data-handover-mark="sample"');
  const { view } = pressSample(moved, 'confirmHandover', {});
  const screen = drawOpen(view);
  expect(screen).not.toContain('confirmHandover');
  expect(screen).toContain('3 chìa, 1 điều khiển cổng');
});

test('a view of an older server, without anything about the deposit, still shows the old words', () => {
  const { deal, handover, repairs, wishes, lease, ...older } = moved;
  expect([deal, handover, repairs, wishes, lease].length).toBe(5);
  expect(draw(older)).toContain('Bạn đã nhận nhà');
});

test('typed words stay words, on the way out and on the way back', () => {
  const state = newState({ open: new Set(['repairs']) });
  typeHomeBook({ target: { id: 'repair-text', value: '"><img src=x onerror=alert(1)>', dataset: {} } }, state);
  state.repair.place = 'water';
  expect(typedDetails('reportRepair', state)).toEqual({ place: 'water', text: '"><img src=x onerror=alert(1)>' });
  const { view } = pressSample(moved, 'reportRepair', typedDetails('reportRepair', state));
  expect(draw(view, state)).not.toContain('<img src=x');
  const fromServer = escapeAll({
    ...moved,
    repairs: [{ id: 'a', day: '2026-12-20', place: 'roof', state: 'sent', doneOn: '', text: '<script>1</script>' }],
  });
  expect(draw(fromServer, state)).not.toContain('<script>');
});

test('words about a repair are typed once and stay in the box when the page is drawn again', () => {
  const state = newState({ open: new Set(['repairs']) });
  typeHomeBook({ target: { id: 'repair-text', value: '</textarea><b>', dataset: {} } }, state);
  expect(draw(renting, state)).toContain('&#60;/textarea&#62;&#60;b&#62;</textarea>');
  expect(draw(renting, state)).toContain('Chủ nhà chỉ biết chỗ nào hỏng và sửa tới đâu.');
  expect(drawOpen(renting)).toContain('Máy lạnh chảy nước');
  expect(drawOpen(renting)).toContain('data-action="reportRepair"');
});

test('the lease question comes near the end, with one main button, and the answer can be changed', () => {
  const asked = draw(renting);
  expect(asked).toContain('<h2>Ở tiếp hay trả nhà?</h2>');
  expect(count(asked, /class="main-button"/g)).toBe(1);
  for (const wish of ['stay', 'leave', 'unsure']) expect(asked).toContain(`data-wish="${wish}"`);
  const told = draw({ ...renting, lease: { ...renting.lease, wish: 'leave' } });
  expect(told).toContain('Bạn sẽ trả nhà');
  expect(told).not.toContain('data-wish="leave"');
  expect(told).toContain('data-wish="stay"');
  const far = drawOpen({ ...renting, lease: { end: '2027-12-01', wish: '' } });
  expect(far).not.toContain('answerLease');
  expect(far).toContain('01/12/2027');
});

test('a homestay shows what is left month by month, and a loss says so', () => {
  const view = SAMPLE_VIEWS.homestay.before;
  const screen = drawOpen(view);
  expect(screen).toMatch(/Tháng 11\/2026, còn lại<\/span><h2>11,05 triệu/);
  expect(screen).toContain('Tháng 10/2026');
  expect(screen).toContain('6,8 triệu');
  expect(screen).toContain('data-action="closeDays"');
  const loss = { ...view, reports: [{ month: '2026-11', nights: 1, income: 1, costs: 3, paidOn: '' }] };
  expect(draw(loss)).toMatch(/<h2>Lỗ 2 triệu<\/h2>/);
  expect(draw(loss)).toContain('Chưa chuyển tiền');
});

test('days for the family are sent as they were chosen', () => {
  const state = newState();
  for (const [name, value] of [
    ['from', '2027-03-01'],
    ['to', '2027-03-04'],
  ])
    typeHomeBook({ target: { id: '', value, dataset: { keep: name } } }, state);
  expect(typedDetails('closeDays', state)).toEqual({ from: '2027-03-01', to: '2027-03-04' });
  expect(newHomeBook().keep).toEqual({ from: '', to: '' });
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

test('once the agent wrote "Đã ký" the contract step is done, also with a date made in another frame', () => {
  for (const date of [new Date(2026, 11, 21), runInNewContext('new Date(2026, 11, 21)')]) {
    const [contract, loan] = readDeal({ line: 'MB', dealSteps: '', hist: [{ date, signals: ['signed'] }] });
    expect(contract).toMatchObject({ id: 'contract', state: 'done', day: '2026-12-21' });
    expect(loan.state).toBe('waiting');
  }
});
