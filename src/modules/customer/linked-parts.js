/* Small parts shared by the screens of a real link. */
import { icon } from './icons.js';

/* An action names what to send; the values come from the view and never from typed text. */

export const attributes = (data) =>
  Object.entries(data)
    .map(([name, value]) => `data-${name}="${value}"`)
    .join(' ');
export const actionButton = (className, id, text, data, iconName = '') =>
  `<button class="${className}" id="${id}" ${attributes(data)}>${iconName ? icon(iconName, 22) : ''}${text}</button>`;
export const main = (id, text, data, iconName = 'check') => actionButton('main-button', id, text, data, iconName);
export const second = (id, text, data) => actionButton('second-button', id, text, data);
export const quiet = (id, text, data) => actionButton('quiet-button', id, text, data);
export const raised = (content, id = 'visit') => `<div class="card raised" id="${id}">${content}</div>`;

/** The second question before a step that cannot be taken back with one tap. */
export const sureBox = (id, question, yes, data) =>
  `<div class="sure" role="group" aria-label="${question}"><p>${question}</p>${second(`${id}-yes`, yes, data)}${quiet(id, 'Thôi, giữ nguyên', { ask: id })}</div>`;
export const askTwice = (state, id, text, question, yes, data) =>
  state.asking === id ? sureBox(id, question, yes, data) : quiet(id, text, { ask: id });

export const isRenter = (view) => view.role === 'renter';
export const isRental = (view) => (view.role === 'homeOwner' ? view.home.line !== 'Mua bán' : isRenter(view));
