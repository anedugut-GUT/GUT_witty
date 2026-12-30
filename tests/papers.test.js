import { expect, test } from 'vitest';
import { sharedBook as book } from '../src/shared/book/index.js';

const customer = { id: 'KH-T1', name: 'Anh Tuấn', line: 'MB', hist: [] };
const paperCheck = (home) => {
  book.HOMES.push({
    id: 'T-1',
    step: 3,
    agent: 'Lan',
    price: 3.4,
    ownerPrice: 3.4,
    floorPrice: 3.3,
    papersSeen: 'Có',
    history: [],
    ...home,
  });
  const [, check] = book.depositChecks(customer, 'T-1', '3,4 tỷ');
  book.HOMES.pop();
  return check;
};

test('while the customer reads "Chưa nên đặt cọc", the agent is stopped too, and told which paper is open', () => {
  const sale = { line: 'MB', mortgage: 'Không' };
  for (const planningStatus of [undefined, '', 'Chưa hỏi', 'Đang chờ kết quả'])
    expect(paperCheck({ ...sale, planningStatus })).toMatchObject({ ok: false, text: 'Còn chờ giấy: quy hoạch' });
  expect(paperCheck({ ...sale, planningStatus: 'Vướng quy hoạch' })).toMatchObject({ ok: false, text: 'Căn đang vướng quy hoạch' });
  expect(paperCheck({ ...sale, planningStatus: 'Không vướng', papersSeen: 'Chưa' })).toMatchObject({ ok: false });
  expect(paperCheck({ ...sale, planningStatus: 'Không vướng' })).toEqual({ ok: true, text: 'Giấy tờ đã kiểm' });
});

test('a rental and a homestay have no planning paper', () => {
  expect(paperCheck({ line: 'CT', rent: 8, floorPrice: 7 }).ok).toBe(true);
  expect(paperCheck({ line: 'HS', papersSeen: '' }).ok).toBe(true);
});

test('the sample has a home that waits for the planning office, and homes that can take a deposit', () => {
  const open = book.HOMES.filter((home) => home.line === 'MB' && home.step >= 2).filter((home) => book.visits.openPapers(home).length);
  expect(open.map(({ id }) => id)).toContain('MB-01');
  expect(open.length).toBeLessThan(book.HOMES.filter((home) => home.line === 'MB').length / 2);
});
