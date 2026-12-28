import { expect, test } from 'vitest';
import { createPartialAnswers } from '../src/modules/shell/partial-answers.js';

const row = (id, words, version = 1) => ({ cells: [id, words], version });
const whole = (cursor) => ({ data: { today: '2026-12-28', cursor, customers: [row('A', 'old'), row('B', 'old')], care: [row('1', 'x')] } });

test('a server without a cursor keeps sending the whole book', () => {
  const answers = createPartialAnswers(['customers', 'care']);
  const answer = whole();
  expect(answers.complete(answer)).toBe(answer.data);
  expect(answers.since).toBe('');
});

test('changed and new rows land in the book, the rest and the order stay', () => {
  const answers = createPartialAnswers(['customers', 'care']);
  answers.complete(whole('5'));
  expect(answers.since).toBe('5');
  const book = answers.complete({
    partial: true,
    data: { today: '2026-12-28', cursor: '7', customers: [row('A', 'new', 2), row('C', 'new')] },
  });
  expect(book.customers.map(({ cells }) => cells.join())).toEqual(['A,new', 'B,old', 'C,new']);
  expect(book.care).toHaveLength(1);
  expect(answers.since).toBe('7');
});

test('changing the book on screen does not change what the server sent', () => {
  const answers = createPartialAnswers(['customers', 'care']);
  answers.complete(whole('5')).customers[0].cells[1] = 'typed here';
  const book = answers.complete({ partial: true, data: { cursor: '6' } });
  expect(book.customers[0].cells[1]).toBe('old');
});

test('a whole answer drops rows that were removed', () => {
  const answers = createPartialAnswers(['customers', 'care']);
  answers.complete(whole('5'));
  expect(answers.complete({ data: { cursor: '8', customers: [row('B', 'old')] } }).customers).toHaveLength(1);
});
