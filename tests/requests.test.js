import { beforeEach, expect, test } from 'vitest';
import { sharedBook as book } from '../src/shared/book/index.js';

const { requests } = book;
const CORRECT = 'xin sửa thông tin của mình';
const DELETE = 'xin xóa thông tin của mình';
const daysAgo = (days) => new Date(+book.TODAY - days * 864e5);
const entry = (note, date = book.TODAY, channel = 'Tự động') => ({ date, who: 'Hệ thống', channel, said: '', mood: 0, signals: [], note });
const customers = book.CUSTOMERS.filter((customer) => customer.line === 'MB' && customer.homeId && book.stageOf(customer) < 4);
let customer, home;

beforeEach(() => {
  customer = structuredClone(customers[0]);
  home = structuredClone(book.findHome(customer.homeId));
});

test('a request stays on the list however old it is and whatever is pressed after it, until someone dealt with it', () => {
  customer.hist.push(entry(`Khách tự bấm: ${DELETE}`, daysAgo(40)), entry('Khách tự bấm: rút lại mức giá đã trả'));
  home.history.push({ date: daysAgo(9), who: 'Chủ nhà', text: `Chủ nhà tự bấm: ${CORRECT}` });
  const seen = requests.listOpenRequests([customer], [home]);
  const list = () => requests.listOpenRequests([customer], [home]).map(({ target, words }) => `${target} ${words}`);
  expect(list()).toEqual([`customer:${customer.id} ${DELETE}`, `home:${home.id} ${CORRECT}`]);
  requests.markHandled(customer, DELETE, 'Chủ công ty', seen[0].day);
  requests.markHandled(home, CORRECT, 'Chủ công ty', seen[1].day);
  expect(list()).toEqual([]);
  expect(book.nextTask(customer).text).not.toMatch(/xóa/);
  customer.hist.push(entry(`Khách tự bấm: ${DELETE}`));
  expect(list()).toHaveLength(1);
});

test('marking an older request does not close a newer one the owner has not seen', () => {
  customer.hist.push(entry(`Khách tự bấm: ${CORRECT}`, daysAgo(1)));
  const [seen] = requests.listOpenRequests([customer], []);
  customer.hist.push(entry(`Khách tự bấm: ${CORRECT}`));
  requests.markHandled(customer, CORRECT, 'Chủ công ty', seen.day);
  expect(requests.listOpenRequests([customer], [])).toHaveLength(1);
});

test('a wish to correct something is the next task until the agent reached the customer, and stays with the owner', () => {
  customer.hist.push(entry(`Khách tự bấm: ${CORRECT}`));
  expect(book.nextTask(customer)).toMatchObject({ text: 'Hỏi khách thông tin nào ghi sai', urgent: true });
  customer.hist.push({ ...entry('Không nghe máy', book.TODAY, 'Gọi'), miss: true });
  expect(book.nextTask(customer).text).toBe('Hỏi khách thông tin nào ghi sai');
  customer.hist.push(entry('Đã hỏi lại tên', book.TODAY, 'Gọi'));
  expect(book.nextTask(customer).text).not.toBe('Hỏi khách thông tin nào ghi sai');
  expect(requests.hasOpenRequest(customer)).toBe(true);
});

test('nothing pushes the agent to call a customer who asked not to be called, and a waiting offer is still seen', () => {
  const quiet = structuredClone(book.CUSTOMERS.find((c) => book.isOverdue(c) && book.stageOf(c) < 4 && c.line === 'MB'));
  quiet.consent = { channel: 'Không liên hệ', date: book.TODAY };
  expect(book.warmth(quiet)[0]).toBe('Xin đừng gọi');
  expect(book.blockerOf(quiet)).toBe(null);
  quiet.offerState = 'Chờ chủ nhà';
  expect(book.nextTask(quiet).text).toBe('Hỏi chủ nhà về mức khách trả');
});

test('a home owner who asked to be left alone is not called about an offer either', () => {
  const saved = book.findHome(customer.homeId);
  customer.offerState = 'Chờ chủ nhà';
  customer.hist.push(entry('Khách nghe máy', book.TODAY, 'Gọi'));
  customer.callbackAt = '';
  const before = saved.history.length;
  saved.history.push({ date: book.TODAY, who: 'Chủ nhà', text: 'Chủ nhà tự bấm: xin ngừng gọi và nhắn tin' });
  expect(book.nextTask(customer).text).toBe('Chờ chủ nhà trả lời giá trên link');
  saved.history.push({ date: book.TODAY, who: 'Chủ nhà', text: 'Chủ nhà tự bấm: cho công ty liên hệ lại' });
  expect(book.nextTask(customer).text).toBe('Hỏi chủ nhà về mức khách trả');
  saved.history.length = before;
});
