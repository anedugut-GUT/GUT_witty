/* After the signature nobody buys anything any more: the months of a homestay and the end of a lease must not be forgotten. */
import { expect, test, vi } from 'vitest';

const inbox = vi.hoisted(() => ({ sale: [], lead: [] }));
vi.mock('../src/shared/frame.js', async () => ({ sharedBook: (await import('../src/shared/book/index.js')).sharedBook, inbox }));
vi.mock('../src/modules/owner/view.js', () => ({ toast: () => {} }));
vi.stubGlobal('parent', { FEED: [] });
vi.stubGlobal('document', { addEventListener() {} });
const { sharedBook: book } = await import('../src/shared/book/index.js');
const { afterDepositTasks, readReports, reportWords } = await import('../src/shared/book/after-deposit.js');
const { runningHomes } = await import('../src/modules/owner/running-homes.js');
const { homestayMonthsCard, homestayPlanCard, runningHomesCard } = await import('../src/modules/owner/screens/running-homes.js');
const { morningCard, morningScreen } = await import('../src/modules/owner/screens/morning.js');
const { openMonths, leaseToSettle } = book.running;

const KEYS = (day) => `contract|done|${day}|both\nkeys|done|${day}|homeOwner`;
const owner = { line: 'HS', carer: 'Châu', dealSteps: KEYS('2026-10-01'), hist: [] };
const home = (monthlyReports) => ({ id: 'HS-T', line: 'HS', agent: 'Châu', monthlyReports });
const months = (reports, today, customer = owner) =>
  openMonths(home(reports), customer, today).map(({ month, kind, isLate }) => `${month} ${kind}${isLate ? ' late' : ''}`);

test('each month that is over waits for its report, then for the money of the home owner, and is late after its day', () => {
  expect(months('', '2026-10-31')).toEqual([]);
  expect(months('', '2026-11-05')).toEqual(['2026-10 report']);
  expect(months('', '2026-11-06')).toEqual(['2026-10 report late']);
  expect(months('2026-10|18|19.2|7.7|', '2026-11-10')).toEqual(['2026-10 money']);
  expect(months('2026-10|18|19.2|7.7|', '2026-11-11')).toEqual(['2026-10 money late']);
  expect(months('2026-10|18|19.2|7.7|2026-11-04', '2026-11-30')).toEqual([]);
  expect(months('2026-11|18|19.2|7.7|2026-12-04', '2027-01-02')).toEqual(['2026-10 report late', '2026-12 report']);
});

test('keys received in the last week of a month start with the next one', () => {
  const from = (day) => months('', '2026-11-20', { ...owner, dealSteps: KEYS(day) });
  expect(from('2026-09-24')).toEqual(['2026-10 report late']);
  expect(from('2026-09-23')).toEqual(['2026-09 report late', '2026-10 report late']);
});

test('a home the company has no keys of yet asks for nothing, and so does a home for sale', () => {
  expect(months('', '2026-12-30', { ...owner, dealSteps: 'contract|done|2026-10-01|both' })).toEqual([]);
  expect(months('', '2026-12-30', { ...owner, line: 'MB' })).toEqual([]);
});

test('only the agent who runs the home is asked for its months', () => {
  expect(afterDepositTasks(owner, '2026-11-20', home(''))).toContain('Chưa ghi báo cáo tháng 10/2026');
  expect(afterDepositTasks(owner, '2026-11-20', { ...home(''), agent: 'Lan' })).toEqual([]);
  expect(afterDepositTasks(owner, '2026-11-20')).toEqual([]);
});

test('a lease is settled 90 days ahead, stays on the list when it ran out, and a missing day is asked for', () => {
  const renter = { line: 'CT', dealSteps: KEYS('2026-01-05'), hist: [], leaseEnd: '2027-01-05' };
  expect(leaseToSettle(renter, '2026-10-06')).toBeNull();
  expect(leaseToSettle(renter, '2026-10-07')).toMatchObject({ days: 90 });
  expect(leaseToSettle(renter, '2027-01-09')).toMatchObject({ days: -4 });
  expect(leaseToSettle({ ...renter, leaseEnd: '' }, '2026-10-06')).toMatchObject({ end: '', days: null });
  expect(leaseToSettle({ ...renter, dealSteps: '' }, '2026-12-30')).toBeNull();
});

/** A homestay in the book with one month, while the callback runs. */
function withHomestay(callback, history = []) {
  const month = book.visits.dayText(book.TODAY).slice(0, 7);
  const place = { id: 'HS-T', name: '<b>Nhà thử</b>', line: 'HS', step: 4, agent: 'Châu', history, monthlyReports: `${month}|20|20|8|` };
  const customer = {
    ...{ id: 'KH-T', name: 'Chị Thử', line: 'HS', homeId: 'HS-T', carer: 'Châu', price: 0.003, previousAgents: [], consent: {} },
    dealSteps: KEYS(`${month}-01`),
    hist: [{ date: book.TODAY, who: 'Châu', channel: 'Gặp', said: '', mood: 0, signals: ['deposit', 'signed', 'handover'] }],
  };
  const before = book.companyIncome(book.monthStart(0));
  book.HOMES.push(place);
  book.CUSTOMERS.push(customer);
  try {
    callback({ place, customer, month, before });
  } finally {
    book.HOMES.pop();
    book.CUSTOMERS.pop();
  }
}

test('the fee of a homestay is a part of what guests paid that month, not of a price', () => {
  withHomestay(({ customer, month, before }) => {
    const now = book.companyIncome(book.monthStart(0));
    // 20 million from guests: 20% is 4 million, 30% of that goes to the agent.
    expect((now.fee - before.fee) * 1000).toBeCloseTo(4);
    expect((now.agents - before.agents) * 1000).toBeCloseTo(1.2);
    expect((now.company - before.company) * 1000).toBeCloseTo(2.8);
    expect([now.months - before.months, now.homes - before.homes]).toEqual([1, 0]);
    const paid = book.commissionList('Châu', book.monthStart(0)).filter((item) => item.customer === customer);
    expect(paid).toHaveLength(1);
    expect(paid[0]).toMatchObject({ month });
    expect(paid[0].amount * 1000).toBeCloseTo(1.2);
  });
});

test('a month belongs to the agent who wrote it first: neither a new agent nor a correction moves it', () => {
  const month = book.visits.dayText(book.TODAY).slice(0, 7);
  const words = (income) => reportWords({ month, nights: 20, income, costs: 8, paidOn: '' });
  const history = [
    { date: book.TODAY, who: 'Duy', text: words(19) },
    { date: book.TODAY, who: 'Châu', text: words(20) },
  ];
  withHomestay(({ customer }) => {
    const listed = (name) => book.commissionList(name, book.monthStart(0)).some((item) => item.customer === customer);
    expect([listed('Duy'), listed('Châu')]).toEqual([true, false]);
  }, history);
});

test('the owner sees what guests paid, both parts of the fee and what is left for the home owner', () => {
  withHomestay(({ place }) => {
    const card = homestayMonthsCard(place);
    for (const words of ['20 triệu', '8 triệu', '2,8 triệu', '1,2 triệu']) expect(card).toContain(words);
    expect(card.match(/8 triệu/g).length).toBeGreaterThan(1); // 20 - 8 - 4 = 8 is left
    expect(card).not.toContain('data-reopen-month');
    place.monthlyReports += book.visits.dayText(book.TODAY);
    expect(homestayMonthsCard(place)).toContain('data-reopen-month="HS-T|');
  });
});

test('the list of the owner holds homestays and leases, the urgent first, and names stay words', () => {
  withHomestay(({ place, customer }) => {
    place.monthlyReports = '';
    customer.dealSteps = KEYS('2026-01-01');
    const items = runningHomes();
    expect(items.some((item) => item.customer === customer && item.isUrgent)).toBe(true);
    expect(items.map(({ isUrgent }) => +isUrgent)).toEqual(items.map(({ isUrgent }) => +isUrgent).sort((a, b) => b - a));
    expect(runningHomes('CT').every((item) => item.customer.line === 'CT')).toBe(true);
    expect(runningHomesCard('HS')).toContain('&lt;b&gt;Nhà thử');
    expect(runningHomesCard('HS')).not.toContain('<b>Nhà thử</b>');
    expect(morningCard()).toContain('data-go="morning:running"');
    expect(morningScreen('running')).toContain('Chưa ghi báo cáo');
  });
});

test('the plan is a proposal with the rates of the book, and asks the owner nothing', () => {
  expect(homestayPlanCard()).toContain('20% tiền khách ở');
  expect(homestayPlanCard()).toContain('Nhóm đề xuất');
  expect(homestayPlanCard()).not.toContain('?');
});

test('a month or a day that is not one never reaches the screen', () => {
  expect(readReports({ monthlyReports: '<img>|1|1|1|\n2026-10|18|19.2|7.7|<img>' })).toEqual([
    { month: '2026-10', nights: 18, income: 19.2, costs: 7.7, paidOn: '' },
  ]);
});

test('the words in the history are the ones the server asks for', () => {
  const words = reportWords({ month: '2026-09', nights: 18, income: 19.25, costs: 7, paidOn: '2026-10-04' });
  expect(words).toBe('Báo cáo tháng 9/2026: 18 đêm, thu 19,25, chi 7 triệu, chuyển tiền 2026-10-04');
});

test('pressing "Mở lại" reaches the code that opens the month', async () => {
  const { readFileSync } = await import('node:fs');
  const events = readFileSync(new URL('../src/modules/owner/events.js', import.meta.url), 'utf8');
  const list = events.slice(events.indexOf('const b = e.target.closest('), events.indexOf('if (b.dataset.reopenMonth)'));
  expect(list).toContain('[data-reopen-month]'); // a button outside this list is dead, without any error
});
