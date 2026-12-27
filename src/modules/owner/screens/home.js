import { book, chevron, escapeHtml } from '../format.js';
import { feedCard, linesByStaff } from '../parts.js';
import { ui } from '../state.js';
import { inbox } from '../../../shared/frame.js';
import { icon } from '../../customer/icons.js';

const loginScreen =
  () => `<div class="login"><div class="logo">▲</div><div class="h1" style="color:#fff;font-size:24px">Màn hình chủ công ty</div>
 <div style="color:#B8BEC8;text-align:center">Số liệu khách hàng và nhân sự chỉ dành cho chủ doanh nghiệp</div>
 <button class="gbtn" data-login><span class="gdot">G</span>Đăng nhập bằng Google</button>
 <div style="color:#B8BEC8;font-size:13px;text-align:center">Chỉ tài khoản được chủ công ty cấp quyền mới vào được</div>
 <div class="demo">Bản mẫu: nút này chưa đăng nhập thật và không thu thông tin nào. Chạm để vào xem thử.</div></div>`;

/* Everything that waits for the owner, most urgent first. The first one becomes the big card. */
const findOwnerTasks = () => {
  const withoutAgent = book.CUSTOMERS.filter(book.needsNewAgent).length,
    papersToCheck = book.HOMES.filter((home) => home.step === 1).length,
    overdue = book.CUSTOMERS.filter(book.isOverdue).length,
    needHelp = book.activeStaff().filter((person) => book.levelOf(person.name).kind === 'help').length;
  const requests = inbox.lead
    .map((request, index) => ({ request, number: index + 1 }))
    .filter(({ request }) => !request.done && (request.requested || request.transfer))
    .map(({ request, number }) => ({
      icon: 'message',
      tone: 'warn',
      title: escapeHtml(request.text),
      detail: 'Đồng ý thì hoa hồng chia 50/50.',
      request: number,
    }));
  return [
    ...requests,
    withoutAgent && {
      icon: 'alert',
      tone: 'sos',
      title: `${withoutAgent} khách chưa có người chăm`,
      detail: 'Sale cũ đã nghỉ.',
      button: 'Chọn người nhận',
      action: 'data-go="handover"',
    },
    papersToCheck && {
      icon: 'paper',
      tone: 'warn',
      title: `${papersToCheck} căn chờ kiểm giấy tờ`,
      detail: 'Xem sổ hồng bản gốc rồi mới cho chào.',
      button: 'Kiểm giấy tờ',
      action: 'data-go="paperCheck"',
    },
    overdue && {
      icon: 'phone',
      tone: 'sos',
      title: `${overdue} khách quá hạn gọi lại`,
      detail: 'Xem là ai rồi nhắc sale.',
      button: 'Xem khách nào',
      action: 'data-tab="customers"',
    },
    needHelp && {
      icon: 'help',
      tone: 'warn',
      title: `${needHelp} sale cần giúp`,
      detail: 'Xem là ai và giúp việc gì.',
      button: 'Xem sale nào',
      action: 'data-need-help',
    },
  ].filter(Boolean);
};

const decisionButtons = (task) =>
  task.request
    ? `<button class="go" data-ok="${task.request}">Đồng ý</button><button class="go ghost" data-no="${task.request}">Giữ nguyên</button>`
    : `<button class="go" ${task.action}>${task.button}</button>`;

const firstTaskCard = (task) =>
  `<div class="first-task"><span class="pill ${task.tone}">Làm trước</span><h2>${task.title}</h2><p>${task.detail}</p>${decisionButtons(task)}</div>`;

const taskRow = (task) => {
  const content = `<span class="round ${task.tone}">${icon(task.icon, 22)}</span><span class="task-text"><b>${task.title}</b><span class="lb">${task.detail}</span></span>`;
  return task.request
    ? `<div class="task-row">${content}</div><div class="task-answer">${decisionButtons(task)}</div>`
    : `<button class="task-row" ${task.action}>${content}${chevron}</button>`;
};

const signedCard = () => {
  const [, since, goal] = book.PERIODS[ui.period],
    signed = book.signedSince(since).length,
    missing = goal - signed;
  return `<div class="cd" id="signed-count"><div class="period-tabs" role="group" aria-label="Xem theo">${Object.entries(book.PERIODS)
    .map(
      ([period, [label]]) =>
        `<button data-period="${period}" aria-pressed="${period === ui.period}" class="${period === ui.period ? 'on' : ''}">${label}</button>`,
    )
    .join('')}</div>
 <div class="signed-number"><b>${signed}</b> căn đã chốt<span class="lb">mốc giả định ${goal} căn</span></div>
 <div class="goal-bar" aria-hidden="true">${Array.from({ length: goal }, (_, i) => `<i class="${i < signed ? 'reached' : ''}"></i>`).join('')}</div>
 <div class="lb">${missing > 0 ? `Còn ${missing} căn nữa là tới mốc.` : 'Đã tới mốc.'}</div></div>`;
};

/* One bar per business line: how many customers are looked after on time and how many are forgotten. */
const businessLinesCard = () => {
  const lines = linesByStaff().map(({ line, customers, signed }) => {
    const active = customers.filter(book.isActive);
    return { line, active: active.length, overdue: active.filter(book.isOverdue).length, signed: signed.length };
  });
  const longest = Math.max(...lines.map(({ active }) => active), 1),
    overdueShare = ({ overdue, active }) => overdue / (active || 1),
    worst = lines.reduce((most, current) => (overdueShare(current) > overdueShare(most) ? current : most));
  return `<div class="cd" id="business-lines">${lines
    .map(
      ({ line, active, overdue, signed }) =>
        `<button class="line-bar" data-go="line:${line.id}"><span class="line-head"><b>${line.name}</b><span class="lb">${active} khách · chốt ${signed} căn tháng này</span>${chevron}</span>
 <span class="care-bar" style="width:${(active / longest) * 100}%"><i class="on-time" style="flex:${active - overdue}"></i><i class="forgotten" style="flex:${overdue}"></i></span></button>`,
    )
    .join('')}
 <div class="care-legend"><span><i class="on-time"></i>Chăm đúng hẹn</span><span><i class="forgotten"></i>Quá hạn gọi lại</span></div>
 <p class="reading">${worst.overdue ? `<b>${worst.line.name}</b> cần xem trước: ${worst.overdue} trên ${worst.active} khách bị quên.` : 'Không mảng nào có khách bị quên.'}</p></div>`;
};

const overviewScreen = () => {
  const [firstTask, ...otherTasks] = findOwnerTasks();
  return `<div class="hero home-hero"><div class="hl"><div><h1>Chào chủ công ty</h1><p>Dữ liệu mẫu giả định</p></div><span class="hero-buttons"><button class="hbtn" data-tour aria-label="Xem hướng dẫn">?</button><button class="hbtn" data-logout>Đổi vai</button></span></div></div>
 <div class="body home-body"><div id="decisions">${firstTask ? firstTaskCard(firstTask) : '<div class="first-task"><span class="pill inf">Xong</span><h2>Hôm nay không còn việc chờ</h2></div>'}</div>
 ${otherTasks.length ? `<div class="sec">Việc tiếp theo</div><div class="cd task-list" id="next-tasks">${otherTasks.map(taskRow).join('')}</div>` : ''}
 <div class="sec">Kết quả</div>${signedCard()}
 <div class="sec">Khách theo từng mảng</div>${businessLinesCard()}
 <button class="srch" data-go="search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>Tìm sale hoặc khách</button>
 <button class="row rs" id="commission-rules" data-go="commissionRules"><span><b>Luật hoa hồng</b><br><span class="lb">${book.BUSINESS_LINES.map((line) => line.name + ' ' + book.commissionText(line.id)).join(' · ')}</span></span>${chevron}</button>
 ${feedCard()}
 <div class="note"><b>Dữ liệu mẫu giả định: 50 khách.</b><br>Số chủ công ty cho biết: khoảng 10 sale, 240 khách và 3 căn chốt mỗi tháng.</div></div>`;
};
export { overviewScreen, loginScreen };
