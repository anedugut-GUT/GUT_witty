/* A customer who does not want to buy any more leaves the list of calls, and goes back to the company owner, never out of the book. */
import { beforeEach, expect, test, vi } from 'vitest';

const inbox = vi.hoisted(() => ({ sale: [], lead: [] }));
vi.mock('../src/shared/frame.js', async () => ({ sharedBook: (await import('../src/shared/book/index.js')).sharedBook, inbox }));
vi.mock('../src/modules/owner/view.js', () => ({ toast: () => {} }));
vi.stubGlobal('parent', {
  FEED: [],
  agentChecks: async () => ({ agents: [{ name: 'Minh', calls: 24, callsWithNumber: 15, neverTalked: 2 }] }),
});
vi.stubGlobal('document', { addEventListener() {}, getElementById: () => null });
const { sharedBook: book } = await import('../src/shared/book/index.js');
const { stoppedCustomers, lateCustomers } = await import('../src/modules/owner/company-state.js');
const { customerListScreen } = await import('../src/modules/owner/screens/customer-list.js');
const { agentCheckCard, askForChecks } = await import('../src/modules/owner/agent-checks.js');
const { stopped } = book;

let customer, length;
beforeEach(() => {
  if (customer) customer.hist.length = length;
  customer = lateCustomers().find((other) => book.lastContact(other) && book.stageOf(other) < 4 && !book.needsNewAgent(other));
  length = customer.hist.length;
});
const stop = () => customer.hist.push(stopped.stopLine(book.TODAY, customer.carer, 'Hết nhu cầu'));
const talk = (more) =>
  customer.hist.push({ date: book.TODAY, who: customer.carer, channel: 'Gọi', said: 'alo', mood: 0, signals: [], ...more });

test('a stopped customer leaves every list of calls and keeps the step they reached', () => {
  const stage = book.stageOf(customer);
  stop();
  expect([book.isActive(customer), book.isOverdue(customer), book.stageOf(customer)]).toEqual([false, false, stage]);
  expect(lateCustomers()).not.toContain(customer);
  expect(stoppedCustomers()).toContain(customer);
  expect(book.warmth(customer)[0]).toBe('Đã thôi chăm');
  expect(book.nextTask(customer)).toEqual({ text: 'Đã thôi chăm', why: 'Hết nhu cầu' });
});

test('the owner reads why, and what the customer said last', () => {
  talk({ said: 'Anh mua chỗ khác rồi', signals: ['viewed'] });
  stop();
  const screen = customerListScreen('stopped');
  expect(screen).toContain('Hết nhu cầu');
  expect(screen).toContain('Anh mua chỗ khác rồi');
  expect(screen).toContain('Nên gọi hỏi một câu trước khi đồng ý');
  expect(screen).toContain(`data-stop-agree="${customer.id}"`);
  customer.hist.push(stopped.agreeLine(book.TODAY));
  expect(stopped.careStateOf(customer)).toBe('closed');
  expect(stoppedCustomers()).not.toContain(customer);
});

test('a talk, a press of the customer, a hand-over or the owner wakes them up, a line of the system does not', () => {
  const after = (entry) => {
    customer.hist.length = length;
    stop();
    customer.hist.push({ who: 'Hệ thống', signals: [], said: '', note: '', date: book.TODAY, ...entry });
    return stopped.careStateOf(customer);
  };
  expect(after({ channel: 'Tự động', note: 'Hẹn xem lúc 9:00' })).toBe('stopped');
  expect(after({ channel: 'Tự động', note: 'Khách tự bấm: nhắn cho sale' })).toBe('active');
  expect(after({ channel: 'Tự động', note: 'Web, chưa xác nhận: có người để lại số này. Cần mua nhà.' })).toBe('active');
  expect(after({ channel: 'Bàn giao' })).toBe('active');
  expect(after({ channel: 'Gọi', who: customer.carer })).toBe('active');
  expect(after(stopped.resumeLine(book.TODAY))).toBe('active');
});

test('a reason has to fit what was written down', () => {
  expect(stopped.whyNoStop(customer, '')).toContain('Chọn');
  expect(stopped.whyNoStop(customer, 'Giá không hợp')).toBe('');
  expect(stopped.whyNoStop(customer, 'Không liên lạc được')).toContain('3 lần');
  for (let i = 0; i < 3; i++) talk({ said: '', miss: true });
  expect(stopped.whyNoStop(customer, 'Không liên lạc được')).toBe('');
  customer.hist.push({ date: book.TODAY, who: 'Hệ thống', channel: 'Bàn giao', said: '', mood: 0, signals: [], note: '' });
  expect(stopped.whyNoStop(customer, 'Giá không hợp')).toContain('Chưa có lần nói chuyện'); // the new agent has to try first
  const nobody = { hist: [{ channel: 'Tự động', note: '' }] };
  expect(stopped.whyNoStop(nobody, 'Hết nhu cầu')).toContain('Chưa có lần nói chuyện');
});

test('calls written down stand next to numbers taken, as a question and not as a verdict', async () => {
  expect(agentCheckCard('Minh')).toBe('');
  await askForChecks(() => {});
  expect(agentCheckCard('Minh')).toContain('<b>24</b> lần gọi, <b>15</b> lần có lấy số');
  expect(agentCheckCard('Minh')).toContain('9 lần còn lại có thể gọi từ danh bạ hoặc Zalo');
  expect(agentCheckCard('Lan')).toBe('');
});
