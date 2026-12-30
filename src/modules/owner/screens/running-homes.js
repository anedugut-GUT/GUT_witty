import { readReports } from '../../../shared/book/after-deposit.js';
import { book, chevron, escapeHtml } from '../format.js';
import { runningHomes } from '../running-homes.js';

const itemRow = ({ customer, home, words, mark, isUrgent }) =>
  `<button class="customer-row" data-go="${customer.line === 'HS' ? `home:${home.id}` : `customer:${customer.id}`}"><span style="min-width:0"><b>${escapeHtml(home.name)}</b><br><span class="lb">${words} · ${escapeHtml(customer.line === 'HS' ? home.agent : customer.carer)} lo</span></span><span style="display:flex;align-items:center;gap:6px;flex:none"><span class="pill ${isUrgent ? 'sos' : 'inf'}">${mark}</span>${chevron}</span></button>`;

/** line: "HS", "CT", or nothing for both. */
export const runningHomesCard = (line) =>
  `<div class="sec">Việc còn mở</div><div class="cd" style="padding:2px 12px">${runningHomes(line).map(itemRow).join('') || '<div class="lb" style="padding:12px 0">Không có việc nào chờ.</div>'}</div>`;

export const homestayPlanCard = () =>
  `<div class="cd" id="homestay-plan"><b>Mỗi tháng công ty làm gì cho chủ nhà</b><ul style="margin:6px 0 0;padding-left:20px;line-height:1.6">${book.running.HOMESTAY_PLAN.map((words) => `<li>${words}</li>`).join('')}<li>Công ty thu ${book.commissionText('HS')}, sale nhận ${book.AGENT_SHARES.HS}% của phí đó</li></ul><span class="lb">Nhóm đề xuất, chờ bạn chốt.</span></div>`;

const line = (name, amount, isLast) =>
  `<div style="display:flex;justify-content:space-between;padding:4px 0${isLast ? ';border-top:1px solid var(--line);font-weight:700' : ''}"><span>${name}</span><b>${amount}</b></div>`;
const MOST_SHOWN = 6;

/** What each month brought: guests paid, costs, the fee in its two parts, and what is left for the owner of the home. */
export function homestayMonthsCard(home) {
  const owner = book.customersOfHome(home.id).find((customer) => customer.line === 'HS' && book.stageOf(customer) >= 5);
  const fees = new Map(
    book
      .homestayMonths(new Date(2000, 0, 1))
      .filter(({ customer }) => customer === owner)
      .map((month) => [month.month, month]),
  );
  const months = readReports(home).slice(0, MOST_SHOWN);
  if (!months.length || !owner)
    return `<div class="cd"><b>Báo cáo tháng</b><br><span class="lb">Chưa có tháng nào. ${escapeHtml(home.agent)} ghi khi hết tháng.</span></div>`;
  return `<div class="sec">Báo cáo tháng</div>${months
    .map((report) => {
      const { fee, agents, company } = fees.get(report.month) ?? { fee: 0, agents: 0, company: 0 };
      const left = (report.income - report.costs) / 1000 - fee;
      return `<div class="cd homestay-month"><div style="display:flex;justify-content:space-between;gap:8px"><b>Tháng ${+report.month.slice(5)}/${report.month.slice(0, 4)} · ${report.nights} đêm</b><span class="pill ${report.paidOn ? 'inf' : 'warn'}">${report.paidOn ? 'Đã chuyển tiền' : 'Chưa chuyển'}</span></div>
 ${line('Khách ở trả', book.formatMoney(report.income / 1000))}${line('Chi phí', book.formatMoney(report.costs / 1000))}${line('Công ty giữ', book.formatMoney(company))}${line('Sale nhận', book.formatMoney(agents))}${line('Chủ nhà nhận', `${left < 0 ? 'thiếu ' : ''}${book.formatMoney(Math.abs(left))}`, true)}
 ${report.paidOn ? `<button class="go ghost" data-reopen-month="${home.id}|${report.month}">Ghi nhầm? Mở lại cho sale sửa</button>` : ''}</div>`;
    })
    .join('')}<p class="lb">Phí ${book.commissionText('HS')}, tạm tính${book.COMMISSION_CONFIRMED.HS ? '' : ', mức chưa chốt'}.</p>`;
}
