/* While nobody signs in under their own name, the made-up book can be looked at as any agent. So a customer can be followed from one agent to the next. */
import { escapeHtml } from './format.js';
import { book, CURRENT_AGENT } from './state.js';

/** A list of the agents who still work here, or an empty text once somebody signed in: then they work under their own name only. */
export function agentChoice() {
  if (parent.person) return '';
  const names = book.activeStaff().map(({ name }) => name);
  const options = names.map((name) => `<option${name === CURRENT_AGENT ? ' selected' : ''}>${escapeHtml(name)}</option>`);
  const placeholder = names.includes(CURRENT_AGENT) ? '' : '<option value="" selected disabled>Chọn sale</option>';
  return `<select class="look-as" data-look-as aria-label="Xem thử màn của sale nào">${placeholder}${options.join('')}</select>`;
}

document.getElementById('phone').addEventListener('change', ({ target }) => {
  if (!target.matches('[data-look-as]') || !target.value || parent.person) return;
  const name = target.value;
  target.blur();
  window.refresh();
  window.signInAs(name);
});
