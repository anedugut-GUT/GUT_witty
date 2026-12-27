import { customersToRemind, lateCustomers, lateDeposits, onTimeCustomers } from '../company-state.js';
import { book, THIS_MONTH, topBar } from '../format.js';
import { customerRow, remindAllButton } from '../parts.js';

/* Every number on the overview opens the customers it counts, and nobody else. */
const LISTS = {
  late: { title: 'Khách trễ hẹn', find: lateCustomers },
  onTime: { title: 'Khách đúng hẹn', find: onTimeCustomers },
  lateDeposit: { title: 'Đã cọc mà trễ hẹn', find: lateDeposits },
  signed: { title: 'Căn chốt tháng này', find: () => book.signedSince(THIS_MONTH) },
};

const customerListScreen = (choice) => {
  const [kind, lineId = ''] = choice.split('|'),
    { title, find } = LISTS[kind],
    customers = find(lineId);
  return `${topBar(title)}<div class="body"><div class="list-total ${kind.startsWith('late') && customers.length ? 'sos' : 'inf'}"><strong>${customers.length}</strong><span>${title}${lineId ? `<br>${book.lineOf(lineId).name}` : ''}</span></div>
 ${kind === 'late' && customers.length ? remindAllButton(lineId, customersToRemind(lineId).length) : ''}
 <div class="cd" style="padding:2px 12px">${customers.map(customerRow).join('') || '<div class="lb" style="padding:12px 0">Không có khách nào.</div>'}</div></div>`;
};
export { customerListScreen };
