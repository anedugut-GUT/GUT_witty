import { newHomeBook } from '../src/modules/customer/after-deposit.js';
import { customerPage } from '../src/modules/customer/customer-page.js';
import { ownerPage } from '../src/modules/customer/owner-page.js';

export const newState = (fields) => ({
  open: new Set(),
  own: null,
  pay: '',
  compareWith: 0,
  checks: new Set(),
  asking: '',
  offerPrice: null,
  ...newHomeBook(),
  ...fields,
});
export const count = (text, pattern) => (text.match(pattern) ?? []).length;
export const idsIn = (screen, pattern) => [...screen.matchAll(pattern)].map((match) => match[1]);
export const draw = (view, state = newState()) => (view.role === 'homeOwner' ? ownerPage : customerPage)(state, view);
export const openAll = (view) => new Set(idsIn(draw(view), /<details id="([^"]+)"/g));
export const drawOpen = (view, fields) => draw(view, newState({ open: openAll(view), ...fields }));
