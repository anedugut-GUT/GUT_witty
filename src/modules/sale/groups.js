/* The five groups the agent sorts customers by. They follow from what the book already holds, so nobody sorts by hand. */
import { book, stageOf, blockerOf } from './state.js';

/** [key, name on screen] in the order of the buttons. */
export const GROUPS = [
  ['new', 'Mới'],
  ['lead', 'Tiềm năng'],
  ['deal', 'Đã chốt'],
  ['after', 'Sau chốt'],
  ['pause', 'Tạm dừng'],
];

export function groupOf(customer) {
  const stage = stageOf(customer);
  if (book.wantsNoContact(customer) || book.askedToDelete(customer) || blockerOf(customer)?.kind === 'notReady') return 'pause';
  if (stage < 1) return 'new';
  if (stage < 4) return 'lead';
  return stage < 6 ? 'deal' : 'after';
}
