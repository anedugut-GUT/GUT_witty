/* The dark strip on top of every screen: where you are, and the bell with what the company owner wrote. */
import { icon } from './format.js';
import { CURRENT_AGENT } from './state.js';
import { inbox } from '../../shared/frame.js';

/** Everything the company owner wrote to this agent, what is unread first. */
export const messagesToMe = () => inbox.sale.filter(({ to }) => to === CURRENT_AGENT).sort((a, b) => Boolean(a.seen) - Boolean(b.seen));
export const countUnread = () => messagesToMe().filter(({ seen }) => !seen).length;

/** title and about are ready to show: what a person typed is escaped by the caller. backAction: the press that leaves this screen. */
export function screenHead(title, about = '', backAction = '') {
  const unread = countUnread();
  return `<header class="head${backAction ? ' has-back' : ''}">${
    backAction ? `<button class="head-back" data-act="${backAction}" aria-label="Quay lại">${icon('back')}</button>` : ''
  }<div class="head-text"><h1>${title}</h1>${about ? `<div class="head-about">${about}</div>` : ''}</div>
  ${backAction ? '' : `<button class="bell" data-act="inbox" aria-label="Tin từ chủ công ty, ${unread} chưa đọc">${icon('bell')}${unread ? `<i>${unread}</i>` : ''}</button>`}</header>`;
}
