/* When an agent leaves, nobody and nothing stays behind under their name. */
import { expect, test, vi } from 'vitest';

const inbox = vi.hoisted(() => ({ sale: [], lead: [] }));
vi.mock('../src/shared/frame.js', async () => ({ sharedBook: (await import('../src/shared/book/index.js')).sharedBook, inbox }));
vi.mock('../src/modules/owner/view.js', () => ({ toast: () => {} }));
vi.stubGlobal('parent', { FEED: [] });
vi.stubGlobal('document', { addEventListener() {} });
const { sharedBook: book } = await import('../src/shared/book/index.js');
const { handleHandover, homesWithoutAgent } = await import('../src/modules/owner/handover.js');
const { handoverScreen, paperCheckScreen } = await import('../src/modules/owner/screens/approvals.js');
const { changeAgentScreen, customerDetailScreen } = await import('../src/modules/owner/screens/customers.js');
const { homeDetailScreen } = await import('../src/modules/owner/screens/homes.js');
const { leavingScreen, staffDetailScreen } = await import('../src/modules/owner/screens/staff.js');

const press = (data) => handleHandover({ dataset: data });
const AGENT = 'Châu';
const signed = () => book.customersOf(AGENT).filter((customer) => book.stageOf(customer) >= 5);
const homestays = () => book.HOMES.filter((home) => home.agent === AGENT && home.line === 'HS' && home.step >= 4);

test('signed customers and managed homestays are handed over with the rest, and the split of a signed customer stays', () => {
  expect(signed().length).toBeGreaterThan(0);
  expect(homestays().length).toBeGreaterThan(0);
  const [customers, homes] = [signed(), homestays()];
  const splits = customers.map((customer) => ({ ...book.commissionSplit(customer) }));
  const unsigned = book.customersOf(AGENT).find((customer) => book.stageOf(customer) < 5);
  const all = book.customersOf(AGENT).length;
  expect(leavingScreen(AGENT)).toContain(`<b>${all} khách</b>`);

  book.STAFF_BY_NAME[AGENT].leftOn = book.TODAY;
  for (const customer of customers) {
    expect(handoverScreen()).toContain(customer.name);
    expect(changeAgentScreen(customer.id)).toContain('data-assign=');
    expect(customerDetailScreen(customer.id)).toContain('Chọn người nhận khách');
  }
  expect(staffDetailScreen(AGENT)).toContain(`Giao ${all} khách cho người khác`);
  for (const home of homes) expect(homeDetailScreen(home.id)).toContain(`data-go="assignHome:${home.id}"`);

  press({ assignAll: '' });
  press({ assignAllHomes: '' });
  expect(book.CUSTOMERS.filter((customer) => book.STAFF_BY_NAME[customer.carer].leftOn)).toEqual([]);
  expect(book.HOMES.filter((home) => home.line === 'HS' && book.STAFF_BY_NAME[home.agent].leftOn)).toEqual([]);
  expect(homesWithoutAgent()).toEqual([]);
  expect(handoverScreen()).toContain('Khách nào cũng có người chăm');

  customers.forEach((customer, index) => {
    expect(book.commissionSplit(customer)).toEqual(splits[index]);
    expect(customer.hist.at(-1).note).toContain(customer.line === 'HS' ? 'Hoa hồng tính theo tháng' : 'Hoa hồng giữ như lúc ký');
  });
  expect(book.commissionSplit(unsigned)).toMatchObject({ [unsigned.carer]: 0.5 });
});

test('a signed customer of somebody who still works here stays where they are', () => {
  const customer = book.CUSTOMERS.find((other) => book.stageOf(other) >= 5);
  expect(book.STAFF_BY_NAME[customer.carer].leftOn).toBeFalsy();
  expect(changeAgentScreen(customer.id)).not.toContain('data-assign=');
});

test('the agent who signed keeps the signed home in their numbers after leaving, the new one does not get it', () => {
  const since = new Date(2000, 0, 1);
  const isListed = (customer, name) => book.commissionList(name, since).some((item) => item.customer === customer);
  const sold = book.CUSTOMERS.find((other) => other.line === 'MB' && book.signalDate(other, 'signed') && other.carer !== AGENT);
  const { finalSplit } = sold;
  sold.finalSplit = { [AGENT]: 1 };
  expect([isListed(sold, AGENT), isListed(sold, sold.carer)]).toEqual([true, false]);
  sold.finalSplit = finalSplit;
  // A homestay earns month by month, so the signature alone pays nobody. See running-homes.test.js for who gets a month.
  const homestay = book.CUSTOMERS.find((other) => other.line === 'HS' && other.finalSplit?.[AGENT]);
  expect([isListed(homestay, AGENT), isListed(homestay, homestay.carer)]).toEqual([false, false]);
});

test('the owner sees the floor price before the papers get a yes', () => {
  const home = book.HOMES.find((other) => other.step === 1);
  const floorPrice = home.floorPrice;
  home.floorPrice = home.line === 'HS' ? 800 : 3.3;
  expect(paperCheckScreen()).toContain('Giá sàn: ');
  home.floorPrice = '';
  expect(paperCheckScreen()).toContain('Giá sàn: chưa ghi');
  home.floorPrice = floorPrice;
});
