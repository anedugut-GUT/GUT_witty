/* What is needed less often: one list of short rows. An opened row shows its content right under it, then the list goes on. */
import { escapeHtml, icon } from './format.js';
import { state } from './state.js';

/** rows: [{ id, picture, title, value, content }]. Rows that are empty or false are left out. */
export function foldedRows(rows) {
  const parts = [];
  let closed = [];
  const endList = () => {
    if (closed.length) parts.push(`<div class="card more-list">${closed.join('')}</div>`);
    closed = [];
  };
  for (const { id, picture, title, value = '', content } of rows.filter(Boolean)) {
    const isOpen = state.section === id;
    closed.push(`<button class="more-row" data-section="${id}" aria-expanded="${isOpen}">${icon(picture, 20)}<span class="more-name"><b>${title}</b></span>
    ${value ? `<span class="more-value">${escapeHtml(value)}</span>` : ''}<span class="more-arrow">${icon(isOpen ? 'up' : 'down', 18)}</span></button>`);
    if (!isOpen) continue;
    endList();
    parts.push(content);
  }
  endList();
  return parts.join('');
}
