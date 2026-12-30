import { deleteRequests } from '../privacy.js';
import { book, chevron, escapeHtml } from '../format.js';
import {
  activeCustomers,
  daysWithoutAgent,
  findCompanyState,
  signedByLine,
  isReminded,
  lateCustomers,
  lateDeposits,
  slippingCustomers,
  stoppedCustomers,
} from '../company-state.js';
import { feedCard, linesByStaff, remindButton } from '../parts.js';
import { SILENT_DAYS } from '../reminders.js';
import { morningCard } from './morning.js';
import { inbox } from '../../../shared/frame.js';
import { icon } from '../../customer/icons.js';

const loginScreen =
  () => `<div class="login"><div class="logo">▲</div><div class="h1" style="color:#fff;font-size:24px">Màn hình chủ công ty</div>
 <div style="color:#B8BEC8;text-align:center">Số liệu khách hàng và nhân sự chỉ dành cho chủ doanh nghiệp</div>
 <button class="gbtn" data-login><span class="gdot">G</span>Đăng nhập bằng Google</button>
 <div style="color:#B8BEC8;font-size:13px;text-align:center">Chỉ tài khoản được chủ công ty cấp quyền mới vào được</div>
 <div class="demo">Bản mẫu: nút này chưa đăng nhập thật và không thu thông tin nào. Chạm để vào xem thử.</div></div>`;

/* Everything that waits for the owner, the biggest loss first. The first one becomes the big card. */
const findOwnerTasks = () => {
  const deposits = lateDeposits(),
    [worstDeposit, ...otherDeposits] = deposits.filter((customer) => !isReminded(customer));
  const withoutAgent = book.CUSTOMERS.filter(book.needsNewAgent),
    longestWait = Math.max(...withoutAgent.map((customer) => daysWithoutAgent(customer.carer))),
    papersToCheck = book.HOMES.filter((home) => home.step === 1).length,
    needHelp = book.activeStaff().filter((person) => book.levelOf(person.name).kind === 'help').length;
  const deletions = deleteRequests().map(({ customer, daysLeft }) => ({
    tone: daysLeft < 7 ? 'sos' : 'warn',
    count: Math.max(daysLeft, 0),
    words: `ngày để xóa ${escapeHtml(customer.name)}, khách đã xin`,
    button: 'Xem khách',
    action: `data-go="customer:${customer.id}"`,
  }));
  const requests = inbox.lead
    .map((request, index) => ({ request, number: index + 1 }))
    .filter(({ request }) => !request.done && (request.requested || request.transfer || request.priceFor))
    .map(({ request, number }) => ({ tone: 'warn', words: escapeHtml(request.text), request: number, isPrice: Boolean(request.priceFor) }));
  return [
    { tone: 'sos', customer: worstDeposit },
    {
      tone: 'sos',
      count: otherDeposits.length,
      words: 'khách cọc khác trễ hẹn',
      button: 'Xem khách',
      action: 'data-go="customerList:lateDeposit"',
    },
    {
      tone: 'sos',
      count: withoutAgent.length,
      words: 'khách chờ bạn giao',
      detail: `Lâu nhất ${longestWait} ngày`,
      button: 'Giao sale ngay',
      action: 'data-go="handover"',
    },
    {
      tone: 'sos',
      count: slippingCustomers().length,
      words: 'khách sắp mất',
      detail: `Im từ ${SILENT_DAYS} ngày, hoặc nhắc rồi vẫn chưa ghi`,
      button: 'Xem và giao người khác',
      action: 'data-go="customerList:slipping"',
    },
    {
      tone: 'warn',
      count: stoppedCustomers().length,
      words: 'khách sale xin thôi chăm',
      detail: 'Đồng ý, hoặc giao người khác',
      button: 'Xem lý do',
      action: 'data-go="customerList:stopped"',
    },
    {
      tone: 'sos',
      count: lateCustomers().length,
      words: 'khách trễ hẹn gọi',
      isInSituation: true,
      button: 'Xem khách',
      action: 'data-go="customerList:late"',
    },
    ...deletions,
    ...requests,
    {
      tone: 'warn',
      count: papersToCheck,
      words: 'căn chờ giấy tờ',
      isInMorning: true,
      button: 'Xem giấy tờ',
      action: 'data-go="paperCheck"',
    },
    { tone: 'warn', count: needHelp, words: 'sale cần hỗ trợ', isInMorning: true, button: 'Xem sale', action: 'data-need-help' },
    {
      tone: 'inf',
      count: deposits.filter(isReminded).length,
      words: 'khách cọc đã nhắc gọi',
      button: 'Xem khách',
      action: 'data-go="customerList:lateDeposit"',
    },
  ].filter((task) => task.customer || task.request || task.count);
};

const decisionButtons = (task) =>
  `<button class="go" data-ok="${task.request}">Đồng ý</button><button class="go ghost" data-no="${task.request}">Giữ nguyên</button><p class="lb">${task.isPrice ? 'Đồng ý: sale được nhận cọc với giá này' : 'Đồng ý: bán được thì sale mới và sale cũ chia đôi phần của sale'}</p>`;

/* A customer who paid a deposit and waits: the red part opens the customer, the green one acts at once. */
const lateDepositCard = (customer) =>
  `<div class="first-task alarm"><button class="alarm-box" data-go="customer:${customer.id}"><strong>${book.quietDays(customer)}</strong><span><small>ngày chưa ghi</small>${escapeHtml(customer.name)}<small>${book.stageName(customer, book.stageOf(customer))}${customer.price ? ' · ' + book.formatPrice(customer) : ''}</small></span></button>${
    book.needsNewAgent(customer)
      ? `<button class="go" data-go="changeAgent:${customer.id}">Giao sale ngay</button>`
      : remindButton(customer, `Nhắc ${customer.carer} gọi ngay`)
  }</div>`;

const taskDetail = ({ detail }) => (detail ? `<small>${detail}</small>` : '');

/* The whole card is one button: red box with the number, green strip that says what a press does. */
const firstTaskCard = (task) =>
  task.customer
    ? lateDepositCard(task.customer)
    : task.request
      ? `<div class="first-task"><span class="pill warn">Chờ bạn trả lời</span><h2>${task.words}</h2>${decisionButtons(task)}</div>`
      : `<button class="first-task alarm ${task.tone}-task" ${task.action}><span class="alarm-box"><strong>${task.count}</strong><span>${task.words}${taskDetail(task)}</span></span><span class="go">${task.button}</span></button>`;

const taskRow = (task) => {
  const content = `<span class="round ${task.tone}">${task.request ? icon('message', 22) : task.count}</span><b class="task-text">${task.words}${taskDetail(task)}</b>`;
  return task.request
    ? `<div class="task-row">${content}</div><div class="task-answer">${decisionButtons(task)}</div>`
    : `<button class="task-row" ${task.action}>${content}${chevron}</button>`;
};

const SHORT_LINE_NAMES = { MB: 'bán', CT: 'thuê', HS: 'homestay' };

/* Is the company well? One sentence and two numbers. Each number opens the customers it counts. */
const situationCard = () => {
  const { words, tone, signed, goal, late, active } = findCompanyState(),
    signedWords = signedByLine()
      .map(({ line, customers }) => `${customers.length} ${SHORT_LINE_NAMES[line.id]}`)
      .join(', ');
  return `<div class="situation ${tone}" id="situation"><h2>${words}</h2><div class="situation-numbers">
 <button id="signed-count" data-go="customerList:signed"><b>${signed}/${goal}</b><span>chốt tháng này${signedWords ? `<br>${signedWords}` : ''}</span></button>
 <button data-go="customerList:late"><b>${late}/${active}</b><span>khách trễ hẹn</span></button></div></div>`;
};

/* What the company earned this month: the fee customers pay, less the part of the agents. */
const incomeCard = () => {
  const { fee, agents, company, homes, months } = book.companyIncome(book.monthStart(0));
  const row = (name, amount) => `<div class="income-row"><span>${name}</span><b>${book.formatMoney(amount)}</b></div>`;
  const isProposed = !book.BUSINESS_LINES.every(({ id }) => book.AGENT_SHARES_DECIDED[id]);
  return `<button class="cd income" id="company-income" data-go="commissionRules"><span class="lb">Công ty giữ lại, tạm tính</span><strong>${book.formatMoney(company)}</strong>
 ${row(`Khách trả phí, ${homes} căn đã ký${months ? `, ${months} homestay` : ''}`, fee)}${row('Chia cho sale', agents)}${isProposed ? '<span class="lb">Tỷ lệ chia còn là đề xuất. Bấm để chốt.</span>' : ''}</button>`;
};

/* One bar per business line. The red part opens the late customers, the blue part those looked after on time. */
const businessLinesCard = () => {
  const lines = linesByStaff().map(({ line }) => ({ line, active: activeCustomers(line.id).length, late: lateCustomers(line.id).length }));
  const lateShare = ({ late, active }) => late / (active || 1),
    worst = lines.reduce((most, current) => (lateShare(current) > lateShare(most) ? current : most));
  const barPart = ({ line, count, kind, look, words }) =>
    count
      ? `<button class="${look}" style="flex:${count}" data-go="customerList:${kind}|${line.id}" aria-label="${line.name}: ${count} khách ${words}">${count}</button>`
      : '';
  return `<div class="cd" id="business-lines">${lines
    .map(
      ({ line, active, late }) =>
        `<div class="line-bar"><button class="line-head" data-go="line:${line.id}"><b>${line.name}</b><span class="lb">${active} khách</span>${chevron}</button>
 <div class="care-bar">${barPart({ line, count: late, kind: 'late', look: 'forgotten', words: 'trễ hẹn' })}${barPart({ line, count: active - late, kind: 'onTime', look: 'on-time', words: 'đúng hẹn' })}</div></div>`,
    )
    .join('')}
 <div class="care-legend"><span><i class="forgotten"></i>Trễ hẹn</span><span><i class="on-time"></i>Đúng hẹn</span></div>
 <p class="reading">${worst.late ? `<b>${worst.line.name}</b> trễ nhiều nhất: ${worst.late}/${worst.active} khách` : 'Không khách nào trễ hẹn'}</p></div>`;
};

/* The company owner asked to see the company by home as well as by line. One bar per line: homes still waiting for papers,
   homes on offer, homes done. Pressing the line opens its homes; the bar itself is only to look at, so the screen keeps few choices. */
const HOME_GROUPS = [
  { look: 'papers', steps: [0, 1], name: () => 'Chờ giấy tờ' },
  { look: 'offered', steps: [2, 3], name: () => 'Đang chào' },
  { look: 'closed', steps: [4], name: (lineId) => (lineId === 'HS' ? 'Đang quản lý' : 'Đã chốt') },
];

const homesOfLineRow = (line) => {
  const homes = book.HOMES.filter((home) => home.line === line.id);
  const parts = HOME_GROUPS.map((group) => ({ ...group, count: homes.filter((home) => group.steps.includes(home.step)).length }))
    .filter(({ count }) => count)
    .map(({ look, count, name }) => `<span class="${look}" style="flex:${count}" title="${name(line.id)}">${count}</span>`)
    .join('');
  const words = HOME_GROUPS.map(
    (group) => `${homes.filter((home) => group.steps.includes(home.step)).length} ${group.name(line.id).toLowerCase()}`,
  ).join(', ');
  return `<div class="line-bar"><button class="line-head" data-homes="${line.id}|" aria-label="${line.name}: ${homes.length} căn, ${words}"><b>${line.name}</b><span class="lb">${homes.length} căn</span>${chevron}</button>
 <div class="home-bar" aria-hidden="true">${parts || '<span class="empty">Chưa có căn nào</span>'}</div></div>`;
};

const homesByLineCard = () => `<div class="cd" id="homes-by-line">${book.BUSINESS_LINES.map(homesOfLineRow).join('')}
 <div class="care-legend"><span><i class="papers"></i>Chờ giấy tờ</span><span><i class="offered"></i>Đang chào</span><span><i class="closed"></i>Đã chốt, đang quản lý</span></div></div>`;

/* What waits for the owner comes first: it is what she opens the app to do. How the month goes follows. */
const overviewScreen = () => {
  const [firstTask, ...laterTasks] = findOwnerTasks(),
    // The cards above and below already show these numbers, once is enough.
    otherTasks = laterTasks.filter((task) => !task.isInSituation && !task.isInMorning);
  return `<div class="hero home-hero"><div class="hl"><div><h1>Chào chủ công ty</h1><p>Dữ liệu mẫu giả định</p></div><button class="hbtn" data-go="settings">Cài đặt</button></div></div>
 <div class="body home-body"><div class="sec on-picture">Sáng nay</div>${morningCard()}
 <div class="sec">Gấp nhất</div><div id="decisions">${firstTask ? firstTaskCard(firstTask) : '<div class="first-task"><span class="pill inf">Xong</span><h2>Hết việc chờ</h2></div>'}</div>
 ${otherTasks.length ? `<div class="sec">Việc tiếp theo</div><div class="cd task-list" id="next-tasks">${otherTasks.map(taskRow).join('')}</div>` : ''}
 <div class="sec">Tháng này</div>${situationCard()}
 ${incomeCard()}
 <div class="sec">Khách đang chăm</div>${businessLinesCard()}
 <div class="sec">Căn nhà theo mảng</div>${homesByLineCard()}
 <button class="srch" data-go="search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>Tìm sale hoặc khách</button>
 <button class="row rs" data-go="measures"><span><b>App có đáng dùng không?</b></span>${chevron}</button>
 <button class="row rs" data-go="sources"><span><b>Để khách tự vào sổ</b></span>${chevron}</button>
 <button class="row rs" id="commission-rules" data-go="commissionRules"><span><b>Luật hoa hồng</b></span>${chevron}</button>
 ${feedCard()}
 <div class="note"><b>Dữ liệu mẫu giả định: ${book.CUSTOMERS.length} khách.</b><br>Công ty cho biết: khoảng 10 sale, 240 khách, 3 căn mỗi tháng.</div></div>`;
};
export { overviewScreen, loginScreen };
