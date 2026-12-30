/* Homestays the company runs and homes somebody rents: what is still open about them, for the owner. */
import { book } from './format.js';

const { running } = book;
const today = () => book.visits.dayText(book.TODAY);
const SOON = 30;

const LEASE_WORDS = { stay: 'khách muốn ở tiếp', leave: 'khách sẽ trả nhà', unsure: 'khách chưa quyết' };
function leaseLine(lease) {
  if (!lease.end) return { words: 'Chưa ghi ngày hết hạn thuê', mark: 'Thiếu ngày', isUrgent: true };
  const isOver = lease.days < 0;
  return {
    words: `${isOver ? 'Hợp đồng thuê đã hết hạn' : 'Hợp đồng thuê sắp hết'}, ${LEASE_WORDS[lease.wish] ?? 'chưa hỏi khách ở tiếp không'}`,
    mark: isOver ? `Quá ${-lease.days} ngày` : `Còn ${lease.days} ngày`,
    isUrgent: lease.days <= SOON,
  };
}

/** Everything open, the urgent first: { customer, home, words, mark, isUrgent }. line: "HS", "CT", or nothing for both. */
export function runningHomes(line = '') {
  const items = book.CUSTOMERS.filter(
    (customer) => ['HS', 'CT'].includes(customer.line) && (!line || customer.line === line) && book.stageOf(customer) >= 5,
  ).flatMap((customer) => {
    const home = book.findHome(customer.homeId);
    const lease = running.leaseToSettle(customer, today());
    const repairs = running.openRepairs(customer).length;
    return [
      ...running
        .openMonths(home, customer, today())
        .map((month) => ({ words: running.openMonthWords(month), mark: month.isLate ? 'Trễ' : 'Chờ làm', isUrgent: month.isLate })),
      ...(lease ? [leaseLine(lease)] : []),
      ...(repairs ? [{ words: `${repairs} chỗ khách báo hỏng, chưa ai nhận`, mark: 'Chờ sửa', isUrgent: true }] : []),
    ].map((item) => ({ ...item, customer, home }));
  });
  return items.sort((one, other) => other.isUrgent - one.isUrgent);
}
