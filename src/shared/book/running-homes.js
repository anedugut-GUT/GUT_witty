/* Homes the company still works for after the signature: a homestay it runs month by month, and a home somebody rents.
   Nobody buys anything any more, so without a list these homes are the first to be forgotten. Days are "2026-12-27", months "2026-12". */
import { readDeal, readRepairs, readReports } from './after-deposit.js';

/* PROPOSED by the team until the company owner decides, like the rates in records.js. */
const REPORT_BY = 5;
const PAY_BY = 10;
export const HOMESTAY_PLAN = [
  'Cả tháng: đón khách, dọn phòng, sửa đồ hỏng, giữ lịch đặt phòng',
  `Trước ngày ${REPORT_BY}: sale ghi số đêm, tiền thu, tiền chi của tháng vừa rồi`,
  `Trước ngày ${PAY_BY}: chuyển tiền cho chủ nhà, chủ nhà xem trên link của họ`,
  'Ai ghi báo cáo tháng nào thì hưởng phần sale của tháng đó',
];

export const DAYS_BEFORE_LEASE_ENDS = 90;
const MOST_MONTHS = 12;
const DAYS_TO_START = 7; // a home taken over in the last week of a month has no guests to report yet

const monthAfter = (month) =>
  month.endsWith('-12') ? `${+month.slice(0, 4) + 1}-01` : `${month.slice(0, 5)}${String(+month.slice(5) + 1).padStart(2, '0')}`;
const dayAfter = (day, days) => new Date(Date.parse(day) + days * 864e5).toISOString().slice(0, 10);
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
export const monthWords = (month) => `tháng ${+month.slice(5)}/${month.slice(0, 4)}`;

/** The day the company got the keys, or '' while it does not run the home yet. */
const runningSince = (customer) => {
  const keys = readDeal(customer).find(({ id }) => id === 'keys');
  return keys.state === 'done' ? keys.day : '';
};

/** What is still open about the months that are over, the oldest first: { month, kind: 'report' | 'money', isLate }.
    A month without a report waits for the report, a month with one waits for the money of the home owner. */
export function openMonths(home, customer, today) {
  const since = runningSince(customer);
  if (customer.line !== 'HS' || !since) return [];
  const reports = new Map(readReports(home).map((report) => [report.month, report]));
  const thisMonth = today.slice(0, 7);
  const open = [];
  for (let month = dayAfter(since, DAYS_TO_START).slice(0, 7); month < thisMonth; month = monthAfter(month)) {
    const report = reports.get(month);
    if (report?.paidOn) continue;
    const lastDay = `${monthAfter(month)}-${String(report ? PAY_BY : REPORT_BY).padStart(2, '0')}`;
    open.push({ month, kind: report ? 'money' : 'report', isLate: today > lastDay });
  }
  return open.slice(-MOST_MONTHS);
}
export const openMonthWords = ({ month, kind }) =>
  kind === 'report' ? `Chưa ghi báo cáo ${monthWords(month)}` : `Chưa chuyển tiền ${monthWords(month)} cho chủ nhà`;

/** null, or what to know about the lease of someone who lives in the home: { end, days, wish }. days is null without an end. */
export function leaseToSettle(customer, today) {
  if (customer.line !== 'CT' || readDeal(customer).find(({ id }) => id === 'keys').state !== 'done') return null;
  const end = customer.leaseEnd ?? '';
  const days = end ? daysBetween(today, end) : null;
  return days === null || days <= DAYS_BEFORE_LEASE_ENDS ? { end, days, wish: customer.leaseWish ?? '' } : null;
}

export const openRepairs = (customer) => readRepairs(customer).filter(({ state }) => state === 'sent');
