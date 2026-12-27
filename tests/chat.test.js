import { expect, test } from 'vitest';
import { chatButton, chatPage, messageList } from '../src/modules/customer/chat.js';
import { sharedBook as book } from '../src/shared/book/index.js';

const view = (messages, extra = {}) => ({
  agent: 'Minh',
  today: '2026-12-27',
  home: { name: 'Nhà hẻm' },
  messages,
  requests: {},
  ...extra,
});
const asked = (text) => ({
  date: book.TODAY,
  who: 'Hệ thống',
  channel: 'Tự động',
  said: text,
  mood: 0,
  signals: [],
  note: 'Khách tự bấm: nhắn cho sale',
});
const customer = (...hist) => ({ ...book.CUSTOMERS.find((other) => other.line === 'MB'), callbackAt: '', consent: null, hist });
const call = { date: book.TODAY, who: 'Minh', channel: 'Gọi', said: 'Chê đắt', mood: 2, signals: [], note: 'Khó tính' };

test('the talk shows who wrote what, day by day', () => {
  const drawn = messageList(
    view([
      { from: 'customer', day: '2026-12-26', text: 'Có chỗ để xe không?' },
      { from: 'agent', day: '2026-12-27', text: 'Dạ có' },
    ]),
  );
  expect(drawn.match(/chat-day/g)).toHaveLength(2);
  expect(drawn).toContain('Hôm nay');
  expect(drawn).toContain('bubble mine');
  expect(messageList(view([]))).toContain('Minh đọc và trả lời ở đây');
});

test('what is being typed stays text, and nobody writes after asking for no contact', () => {
  expect(chatPage({ message: '"><img src=x>' }, view([]))).not.toContain('<img');
  const closed = chatPage({ message: '' }, view([], { requests: { stopContact: '2026-12-27' } }));
  expect(closed).not.toContain('id="message"');
  expect(closed).toContain('Mở liên hệ lại');
});

test('the button says when the agent answered', () => {
  expect(chatButton(view([]))).toContain('Nhắn Minh');
  expect(chatButton(view([{ from: 'agent', day: '2026-12-27', text: 'Dạ có' }]))).toContain('Minh đã trả lời');
  expect(chatButton(view([], { agent: '' }))).toContain('Nhắn sale');
});

test('a question of the customer is the next thing to do until somebody writes back or calls', () => {
  const waiting = customer(call, asked('Có hầm xe không?'));
  expect(book.nextTask(waiting)).toMatchObject({ text: 'Nhắn lại khách', why: 'Khách vừa hỏi: “Có hầm xe không?”', urgent: true });
  waiting.hist.push(book.messages.newMessage('Minh', 'Dạ có', book.TODAY));
  expect(book.nextTask(waiting).text).not.toBe('Nhắn lại khách');
  expect(book.nextTask(customer(asked('Alo'), call)).text).not.toBe('Nhắn lại khách');
});

test('only messages stand in the talk of the agent, never notes of a call', () => {
  const talk = book.messages.messagesOf(customer(call, asked('Alo'), book.messages.newMessage('Minh', 'Dạ em đây', book.TODAY)));
  expect(talk.map(({ text, isFromAgent }) => [text, isFromAgent])).toEqual([
    ['Alo', false],
    ['Dạ em đây', true],
  ]);
});

test('a question by message hides nothing the customer said in a call', () => {
  const worry = { ...call, said: 'Chưa đủ tiền', mood: 1 };
  expect(book.blockerOf(customer(worry, asked('ok')))).toEqual(book.blockerOf(customer(worry)));
  expect(book.blockerOf(customer(asked('Giấy tờ đủ chưa?')))?.kind).not.toBe('stuck');
});
