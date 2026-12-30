import {
  MOST_URGENT,
  customersToRemind,
  lateCustomers,
  lateDeposits,
  onTimeCustomers,
  signedByLine,
  slippingCustomers,
  stoppedCustomers,
} from '../company-state.js';
import { book, escapeHtml, topBar } from '../format.js';
import { whySlipping } from '../reminders.js';
import { customerRow, remindAllButton } from '../parts.js';
import { ui } from '../state.js';

const rowsCard = (rows) =>
  `<div class="cd" style="padding:2px 12px">${rows.join('') || '<div class="lb" style="padding:12px 0">Không có khách nào.</div>'}</div>`;

/* The most urgent ones first. The rest waits behind a button, so the morning starts with a list someone can finish. */
const lateList = (customers, lineId) => {
  if (!customers.length) return rowsCard([]);
  const isShort = customers.length <= MOST_URGENT || ui.filters.showAll,
    limit = isShort ? undefined : MOST_URGENT;
  return `${isShort ? '' : `<div class="sec">${MOST_URGENT} khách nguy nhất</div>`}${remindAllButton(lineId, customersToRemind(lineId, limit).length, limit)}
 ${rowsCard(customers.slice(0, limit).map((customer) => customerRow(customer)))}
 ${customers.length > MOST_URGENT ? `<button class="go ghost" style="text-align:center" data-show-all>${ui.filters.showAll ? 'Thu gọn' : `Xem cả ${customers.length} khách`}</button>` : ''}`;
};

const signedList = () =>
  signedByLine()
    .map(
      ({ line, customers }) =>
        `<div class="sec">${line.name} · ${customers.length} căn</div>${rowsCard(customers.map((customer) => customerRow(customer, book.formatPrice(customer))))}`,
    )
    .join('') || rowsCard([]);

const plainList = (customers) => rowsCard(customers.map((customer) => customerRow(customer)));

/* Why the owner has to step in, and one press to give them to somebody else. */
const slippingList = (customers) =>
  customers
    .map(
      (customer) =>
        `<div class="cd"><button class="customer-row" data-go="customer:${customer.id}" style="padding-top:0"><span style="min-width:0"><b>${escapeHtml(customer.name)}</b><br><span class="lb">${book.stageName(customer, book.stageOf(customer))} · ${escapeHtml(customer.carer)} chăm</span></span></button><p class="reading" style="border:0;margin:0 0 10px;padding:0;color:var(--redText)">${escapeHtml(whySlipping(customer))}</p><button class="go" data-go="changeAgent:${customer.id}">Giao người khác</button></div>`,
    )
    .join('') || rowsCard([]);

/* Why the agent stops, what the customer said last, and the owner's answer. A stop after a visit may be a customer taken outside. */
const VISITED = 3;
const stoppedList = (customers) =>
  customers
    .map((customer) => {
      const last = book.lastSaid(customer);
      return `<div class="cd"><button class="customer-row" data-go="customer:${customer.id}" style="padding-top:0"><span style="min-width:0"><b>${escapeHtml(customer.name)}</b><br><span class="lb">${book.stageName(customer, book.stageOf(customer))} · ${escapeHtml(customer.carer)} chăm</span></span></button><p class="reading" style="border:0;margin:0;padding:0"><b>${escapeHtml(book.stopped.stopEntryOf(customer).note)}</b>${last ? `<br>Khách nói lần cuối: “${escapeHtml(last.said)}”` : ''}</p>${book.stageOf(customer) >= VISITED ? '<p class="lb" style="color:var(--redText)">Khách từng đi xem nhà. Nên gọi hỏi một câu trước khi đồng ý.</p>' : ''}<button class="go" data-stop-agree="${customer.id}">Đồng ý thôi chăm</button><button class="go ghost" data-go="changeAgent:${customer.id}">Giao người khác</button></div>`;
    })
    .join('') || rowsCard([]);

/* Every number on the overview opens the customers it counts, and nobody else. */
const LISTS = {
  late: { title: 'Khách trễ hẹn', find: lateCustomers, show: lateList },
  onTime: { title: 'Khách đúng hẹn', find: onTimeCustomers, show: plainList },
  lateDeposit: { title: 'Đã cọc mà trễ hẹn', find: lateDeposits, show: plainList },
  slipping: { title: 'Khách sắp mất', find: slippingCustomers, show: slippingList },
  stopped: { title: 'Sale xin thôi chăm', find: stoppedCustomers, show: stoppedList },
  signed: { title: 'Căn chốt tháng này', find: () => signedByLine().flatMap(({ customers }) => customers), show: signedList },
};

const customerListScreen = (choice) => {
  const [kind, lineId = ''] = choice.split('|'),
    { title, find, show } = LISTS[kind],
    customers = find(lineId);
  return `${topBar(title)}<div class="body"><div class="list-total ${(kind.startsWith('late') || kind === 'slipping') && customers.length ? 'sos' : 'inf'}"><strong>${customers.length}</strong><span>${title}${lineId ? `<br>${book.lineOf(lineId).name}` : ''}</span></div>
 ${show(customers, lineId)}</div>`;
};
export { customerListScreen };
