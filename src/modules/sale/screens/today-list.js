/* The first screen: who comes first today and why, who follows, and which viewings are close. */
import { avatar, escapeHtml, formatDay, icon } from '../format.js';
import { countUnread, messagesToMe, screenHead } from '../head.js';
import { agentChoice } from '../look-as.js';
import { reasonOf } from '../reason.js';
import { remindersCard } from '../reminders.js';
import { book, CURRENT_AGENT, CUSTOMERS, nextTask, stageOf, TODAY } from '../state.js';
import { isCallable, todayPlan } from '../today.js';

const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

/** The next task is to write, not to call. */
export const isMessageFirst = (customer) => /^Nhắn/.test(nextTask(customer).text);

function contactButton(customer) {
  if (!isCallable(customer)) return '';
  const name = escapeHtml(customer.name);
  return isMessageFirst(customer)
    ? `<button class="dial" data-write="${customer.id}" aria-label="Nhắn ${name}">${icon('chat', 20)}</button>`
    : `<button class="dial" data-dial="${customer.id}" aria-label="Gọi ${name}">${icon('phone', 20)}</button>`;
}

const reasonLine = ([words, isUrgent]) => `<span class="reason${isUrgent ? ' urgent' : ''}">${escapeHtml(words)}</span>`;

/** One customer in a list: the name, the reason, and one button for the next step. */
export function customerRow(customer) {
  const reason = reasonOf(customer);
  return `<div class="customer-row"><button data-open="${customer.id}" class="customer-row-main">${avatar(customer.name, reason[1] ? 'hot' : 'cold')}
  <span class="customer-row-text"><b>${escapeHtml(customer.name)}</b>${reasonLine(reason)}</span></button>${contactButton(customer)}</div>`;
}

export const customerRows = (customers) => `<div class="card customer-rows">${customers.map(customerRow).join('')}</div>`;

/* The one customer to start with, big enough to see without reading the rest. */
function firstCard(customer) {
  const reason = reasonOf(customer);
  const quote = customer.hist.findLast((entry) => entry.said);
  const isAnswer = nextTask(customer).text === 'Nhắn lại khách';
  const name = escapeHtml(customer.name);
  const button = isMessageFirst(customer)
    ? `<button class="btn y" data-write="${customer.id}">${icon('chat', 20)}${isAnswer ? 'Trả lời' : 'Nhắn'} ${name}</button>`
    : `<button class="btn y" data-dial="${customer.id}">${icon('phone', 20)}Gọi ${name}</button>`;
  return `<h2 class="section-title">Làm trước</h2><div id="call-now" class="card call-now"><button data-open="${customer.id}" class="call-now-name">
  ${avatar(customer.name, reason[1] ? 'hot' : 'cold')}<span><b>${name}</b>${reasonLine(reason)}</span>${icon('next', 18)}</button>
  ${quote && !isAnswer ? `<p class="call-now-hint">Lần trước (${formatDay(quote.date)}): “${escapeHtml(quote.said)}”</p>` : ''}${button}</div>`;
}

/* Viewings after tomorrow. The ones of today and tomorrow stand in the card with the reminders. */
function laterViewings(customers) {
  const { visits } = book;
  const lastDay = visits.dayText(new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + 1));
  const later = customers
    .filter((customer) => stageOf(customer) < 4 && visits.hasViewing(customer) && customer.viewingAt.slice(0, 10) > lastDay)
    .sort((a, b) => a.viewingAt.localeCompare(b.viewingAt));
  if (!later.length) return '';
  return `<h2 class="section-title">Lịch xem nhà sắp tới</h2><div class="card plain-rows">${later
    .map((customer) => {
      const [hour, day] = visits.formatMoment(customer.viewingAt).split(', ');
      return `<button class="plain-row" data-open="${customer.id}"><span class="row-time"><b>${hour}</b><small>${day.slice(-5)}</small></span>
      <span class="row-text"><b>${escapeHtml(customer.name)}</b><small>${escapeHtml(book.findHome(customer.homeId).name)}</small></span>
      <span class="chip ${customer.viewingState ? 'done' : 'cold'}">${customer.viewingState ? 'Đã nhận' : 'Chưa trả lời'}</span></button>`;
    })
    .join('')}</div>`;
}

function ownerNote() {
  if (!countUnread()) return '';
  return `<button id="note-input" class="owner-note" data-act="inbox">${icon('bell')}<span>${escapeHtml(messagesToMe()[0].text)}</span>${icon('next', 18)}</button>`;
}

export function todayScreen() {
  const { done, waiting, total } = todayPlan(CUSTOMERS);
  const mine = CUSTOMERS.filter((customer) => customer.carer === CURRENT_AGENT);
  // Someone who asked to be deleted stays in the list for the owner to handle, but is never the one to call.
  const first = waiting.find(isCallable);
  const next = waiting.filter((customer) => customer !== first);
  const title = waiting.length ? `Còn ${waiting.length} khách cần chăm` : total ? 'Xong việc hôm nay' : 'Hôm nay chưa ai cần gọi';
  const date = `${WEEKDAYS[TODAY.getDay()]}, ${formatDay(TODAY)}`;
  return `${screenHead(title, `${agentChoice() || escapeHtml(CURRENT_AGENT)}<span>${date}</span>`)}
  <div class="day-bar" role="img" aria-label="Đã chăm ${done.length} trên ${total} khách hôm nay"><i style="width:${total ? Math.round((100 * done.length) / total) : 100}%"></i></div>
  ${ownerNote()}${first ? firstCard(first) : ''}
  ${next.length ? `<h2 class="section-title">${first ? 'Tiếp theo' : 'Cần xem'}</h2>${customerRows(next)}` : ''}
  ${waiting.length ? '' : '<div class="card empty">Không còn ai cần chăm hôm nay.<button class="link-button" data-tab="customers">Xem tất cả khách</button></div>'}
  ${remindersCard(mine)}${laterViewings(mine)}
  ${done.length ? `<h2 class="section-title">Đã chăm hôm nay</h2>${customerRows(done)}` : ''}`;
}
