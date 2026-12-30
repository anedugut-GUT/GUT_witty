/* What the agent's screen does when the server has other news about a customer than the agent: called by shell/sync.js. */
import { state } from './state.js';
import { emptyDraft } from './sheets/add-customer.js';
import { keepText, render, toast } from './view.js';

/** Closes what is open about these customers. The rest stays as typed. */
function closeAbout(ids) {
  const isGone = (id) => ids.includes(id);
  const isPageGone = isGone(state.current);
  const isSheetGone = isGone(state.log?.id) || isGone(state.visitForm?.customerId) || (isPageGone && Boolean(state.chat || state.hand));
  if (isPageGone || isSheetGone) keepText();
  if (isGone(state.log?.id)) state.log = null;
  if (isGone(state.visitForm?.customerId)) state.visitForm = null;
  if (isPageGone) {
    state.current = state.call = state.link = null;
    state.chat = state.hand = false;
    state.chatText = state.section = '';
  }
  return { isPageGone, isSheetGone };
}

/** These customers are no longer in the book of this agent. Returns true when a sheet was open, so the agent hears that it was not saved. */
export function leaveCustomers(ids) {
  const { isPageGone, isSheetGone } = closeAbout(ids);
  if (isSheetGone) render();
  else if (isPageGone) toast('Khách này không còn do bạn chăm.');
  return isSheetGone;
}

/** The number of a new customer was in the book already. What was typed comes back, at once or after the sheet that is open now. */
export function showSamePhone(id, reason) {
  const draft = { ...(state.drafts[id] ?? emptyDraft()), samePhone: reason };
  delete state.drafts[id];
  closeAbout([id]);
  keepText();
  state.refusedDrafts.push(draft);
  document.getElementById('toastL').innerHTML = ''; // "being saved" is no longer true, and it covers the button
  render();
  if (state.add !== draft) toast('Khách vừa thêm chưa lưu được. Đóng phần đang mở để xem.');
}
