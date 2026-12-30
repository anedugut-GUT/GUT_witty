import { openMonths, openMonthWords } from './running-homes.js';

/* What the book keeps from the deposit on. The same short lines are read by src/after-deposit.js of the server. */
export const DEAL_STEPS = {
  MB: {
    contract: 'Ký ở phòng công chứng',
    loan: 'Ngân hàng cho vay',
    tax: 'Nộp thuế, lệ phí',
    transfer: 'Sang tên sổ hồng',
    keys: 'Bàn giao nhà',
  },
  CT: { contract: 'Ký hợp đồng thuê', payment: 'Đóng cọc và tháng đầu', keys: 'Bàn giao nhà' },
  HS: { contract: 'Ký giao quản lý', setup: 'Sửa soạn nhà', listing: 'Đăng trang đặt phòng', keys: 'Nhận chìa khóa' },
};
export const DEAL_STATES = { waiting: 'Chưa tới', working: 'Đang làm', done: 'Xong', skipped: 'Không cần' };
export const DEAL_WHO = {
  company: 'Công ty',
  customer: 'Khách',
  homeOwner: 'Chủ nhà',
  both: 'Khách và chủ nhà',
  bank: 'Ngân hàng',
  notary: 'Công chứng',
  taxOffice: 'Thuế, đất đai',
};
export const canSkip = (id) => id !== 'contract' && id !== 'keys';

const lines = (text) =>
  String(text ?? '')
    .split('\n')
    .filter(Boolean);

const isoDay = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** The day the agent wrote "Đã ký" in the care history, as "2026-12-21", or ''.
    The dates come from index.html and this may run in the frame of the sale screen, where `instanceof Date` is never true. */
const signedDay = (customer) => {
  const entry = (customer.hist ?? []).find((h) => (h.signals ?? []).includes('signed'));
  return typeof entry?.date?.getFullYear === 'function' ? isoDay(entry.date) : '';
};

/** Every step of the line, also the ones nobody wrote about yet.
    A customer the agent marked as signed has signed the contract, even if nobody ticked that step, so the two never disagree. */
export function readDeal(customer) {
  const written = Object.fromEntries(lines(customer.dealSteps).map((line) => [line.split('|')[0], line.split('|')]));
  const signedOn = signedDay(customer);
  return Object.keys(DEAL_STEPS[customer.line]).map((id) => {
    const [, state = 'waiting', day = '', who = ''] = written[id] ?? [];
    if (id === 'contract' && signedOn && state !== 'done')
      return { id, name: DEAL_STEPS[customer.line][id], state: 'done', day: signedOn, who };
    return { id, name: DEAL_STEPS[customer.line][id], state, day, who };
  });
}
export const writeDeal = (steps) =>
  steps
    .filter(({ state, day, who }) => state !== 'waiting' || day || who)
    .map(({ id, state, day, who }) => [id, state, day, who].join('|'))
    .join('\n');

export const readRepairs = (customer) =>
  lines(customer.repairs).map((line) => {
    const [id, day, place, state, doneOn, ...text] = line.split('|');
    return { id, day, place, state, doneOn, text: text.join('|') };
  });
export const writeRepairs = (repairs) =>
  repairs.map(({ id, day, place, state, doneOn, text }) => [id, day, place, state, doneOn, text].join('|')).join('\n');

const isDay = (day) => /^20\d\d-\d\d-\d\d$/.test(day);
export const readReports = (home) =>
  lines(home.monthlyReports)
    .map((line) => {
      const [month, nights, income, costs, paidOn = ''] = line.split('|');
      return { month, nights: +nights, income: +income, costs: +costs, paidOn: isDay(paidOn) ? paidOn : '' };
    })
    .filter(({ month }) => /^20\d\d-\d\d$/.test(month))
    .sort((a, b) => b.month.localeCompare(a.month));
export const writeReports = (reports) =>
  reports.map(({ month, nights, income, costs, paidOn }) => [month, nights, income, costs, paidOn].join('|')).join('\n');

/** What the history of the home says about a month. The server asks for exactly these words, so no number changes without a trace. */
export const reportWords = ({ month, nights, income, costs, paidOn }) => {
  const number = (value) => String(value).replace('.', ',');
  return `Báo cáo tháng ${+month.slice(5)}/${month.slice(0, 4)}: ${nights} đêm, thu ${number(income)}, chi ${number(costs)} triệu${paidOn ? `, chuyển tiền ${paidOn}` : ''}`;
};

export const readClosedDays = (home) => lines(home.closedDays).map((line) => line.split('|'));

const DAYS_TO_ASK = 90;
const daysFrom = (today, day) => Math.round((Date.parse(day) - Date.parse(today)) / 864e5);

/** What an agent should do now for someone who already put down a deposit, the most urgent first. today: "2026-12-27".
    home: only for a homestay. The months of a home are written by its own agent, so nobody else is asked for them. */
export function afterDepositTasks(customer, today, home) {
  const steps = readDeal(customer);
  const isLiving = steps.find(({ id }) => id === 'keys').state === 'done';
  const tasks = [];
  const late = steps.find(({ state, day }) => (state === 'waiting' || state === 'working') && day && day < today);
  if (late) tasks.push(`${late.name} trễ ${-daysFrom(today, late.day)} ngày`);
  const repairs = readRepairs(customer).filter(({ state }) => state === 'sent');
  if (repairs.length) tasks.push(`${repairs.length} chỗ hỏng chưa ai nhận`);
  if (!isLiving && !steps.some(({ state, day }) => state === 'working' || day))
    tasks.push('Chưa ghi bước kế tiếp, khách không biết đang tới đâu');
  if (isLiving && customer.handover && !customer.handoverSeenOn) tasks.push('Khách chưa xác nhận biên bản nhận nhà');
  if (home && home.agent === customer.carer) tasks.push(...openMonths(home, customer, today).map(openMonthWords));
  if (customer.line === 'CT' && isLiving) {
    if (!customer.leaseEnd) tasks.push('Chưa ghi ngày hết hạn thuê');
    else if (daysFrom(today, customer.leaseEnd) <= DAYS_TO_ASK)
      tasks.push(
        { stay: 'Khách muốn ở tiếp, hỏi chủ nhà', leave: 'Khách sẽ trả nhà, tìm người mới' }[customer.leaseWish] ??
          `Hết hạn thuê sau ${daysFrom(today, customer.leaseEnd)} ngày, hỏi khách ở tiếp không`,
      );
  }
  return tasks;
}
