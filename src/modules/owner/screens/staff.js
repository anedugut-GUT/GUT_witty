import { book, THIS_MONTH, escapeHtml, formatDay, topBar } from '../format.js';
import { homeRow, customerRow, doneNote, staffRow, byPotential, taskButton } from '../parts.js';
import { TOMORROW } from '../morning.js';
import { agentCheckCard } from '../agent-checks.js';
import { coachingOn } from '../reminders.js';
import { homesWithoutAgent } from '../handover.js';
import { ui } from '../state.js';
import { commissionRules } from '../../../shared/widgets/commission-rules.js';
import { potentialCard } from '../../../shared/widgets/potential.js';

const staffScreen = () => {
  const working = book.activeStaff(),
    departed = book.STAFF.filter((p) => p.leftOn),
    filtered = working.filter(
      (p) => (!ui.filters.line || book.mainLine(p.name).id === ui.filters.line) && (!ui.filters.team || p.team == ui.filters.team),
    ),
    counts = (k) => filtered.filter((p) => book.levelOf(p.name).kind === k).length,
    list = byPotential(filtered.filter((p) => !ui.filters.level || book.levelOf(p.name).kind === ui.filters.level).map((p) => p.name));
  return `<div class="hero" style="padding-bottom:18px"><h1>${working.length} người đang làm</h1><p>Giao việc theo căn và mảng</p></div><div class="body">
 <div class="seg2"><button data-staff-view="0" class="${ui.filters.showLeft ? '' : 'on'}">Đang làm · ${working.length}</button><button data-staff-view="1" class="${ui.filters.showLeft ? 'on' : ''}">Đã nghỉ · ${departed.length}</button></div>
 ${homesWithoutAgent().length ? `<button class="row rs" data-go="handover"><span><b>${homesWithoutAgent().length} căn chưa có ai phụ trách</b><br><span class="lb">Người cũ đã nghỉ. Bấm để giao.</span></span></button>` : ''}
 ${
   ui.filters.showLeft
     ? departed
         .sort((a, b) => b.leftOn - a.leftOn)
         .map((p) => staffRow(p.name))
         .join('') + '<div class="lb">Người nghỉ rồi, khách và lịch sử chăm vẫn ở lại công ty.</div>'
     : `
 <div class="filters"><select data-list-filter="line" aria-label="Lọc theo mảng"><option value="">Mọi mảng</option>${book.BUSINESS_LINES.map((d) => `<option value="${d.id}" ${ui.filters.line === d.id ? 'selected' : ''}>${d.name}</option>`).join('')}</select></div>
 <div class="chips"><button data-level="" class="${ui.filters.level ? '' : 'on'}">Tất cả · ${filtered.length}</button>${book.LEVELS.filter(
   (m) => counts(m.kind) || ui.filters.level === m.kind,
 )
   .map((m) => `<button data-level="${m.kind}" class="${ui.filters.level === m.kind ? 'on' : ''}">${m.text} · ${counts(m.kind)}</button>`)
   .join('')}</div>
 ${
   list
     .slice(0, ui.filters.showAll ? 99 : 8)
     .map(staffRow)
     .join('') || '<div class="cd lb">Không có ai khớp bộ lọc này.</div>'
 }${list.length > 8 ? `<button class="go ghost" style="text-align:center" data-show-all>${ui.filters.showAll ? 'Thu gọn' : 'Xem cả ' + list.length + ' người'}</button>` : ''}
 <div class="lb">Số 4/5 là số dấu hiệu tốt người đó đạt. Sale cũng thấy đúng bảng này.</div>`
 }</div>`;
};

const commissionRulesScreen = () =>
  topBar('Luật hoa hồng') +
  `<div class="body">${commissionRules(true)}<div class="lb">Sale xem được đúng trang này, nên không ai phải hỏi lại.</div></div>`;

const coachingScreen = (n) => {
  const t = book.potentialSigns(n).filter((x) => !x.ok),
    q = book.customersOf(n).filter(book.isOverdue).length;
  return (
    topBar('Giúp ' + n) +
    `<div class="body"><div class="cd sos" style="border:none"><b>Vì sao cần hỗ trợ</b><br>${q} khách trễ hẹn gọi · đạt ${book.potentialScore(n)}/5 dấu hiệu tốt</div>
 <div class="sec">Làm lần lượt</div>
 <div class="cd" style="line-height:1.6"><ol style="margin:0;padding-left:20px">${
   t
     .slice(0, 3)
     .map((x) => `<li style="padding:4px 0">${x.tip}</li>`)
     .join('') || '<li>Đã đạt đủ, chỉ cần giữ nhịp.</li>'
 }</ol></div>
 ${coachingOn(TOMORROW).some(({ name }) => name === n) ? doneNote('Đã hẹn ' + n + ' 9 giờ sáng mai') : taskButton('coaching' + n, 'Hẹn 30 phút, 9 giờ sáng mai', 'Đã hẹn ' + n + ' 9 giờ sáng mai', 'Chủ công ty hẹn ' + n + ' 9 giờ sáng mai, 30 phút', '', `data-coaching="${escapeHtml(n)}"`)}
 <button class="go ghost" style="text-align:center" data-go="agent:${n}">Xem hồ sơ của ${n}</button></div>`
  );
};

const staffDetailScreen = (n) => {
  const p = book.STAFF_BY_NAME[n],
    m = book.levelOf(n),
    list = book.customersOf(n),
    active = list.filter(book.isActive),
    t = [2, 1, 0].map(book.monthStart),
    c3 = [0, 1, 2].map(
      (i) =>
        book.CUSTOMERS.filter((c) => {
          const d = book.signalDate(c, 'signed');
          return d && book.commissionSplit(c)[n] && d >= t[i] && (i === 2 || d < t[i + 1]);
        }).length,
    ),
    limit = Math.max(...c3, 1),
    commissions = book.commissionList(n, THIS_MONTH),
    yearCommissions = book.commissionList(n, new Date(book.TODAY.getFullYear(), 0, 1)),
    sum = (a) => a.reduce((x, y) => x + y.amount, 0);
  const header = `<div style="display:flex;align-items:center;gap:12px"><div class="av ${p.leftOn ? 'warn' : m.tone}">${n[0]}</div><div><div class="h1" style="margin:0">${n}</div><span class="lb">Bán chính: ${book.mainLine(n).name}</span></div></div>`;
  const chart = `<div class="cd"><div class="lb">Căn đã ký, 3 tháng gần nhất</div><div style="display:flex;align-items:flex-end;gap:14px;height:86px;margin-top:6px">${c3.map((v, i) => `<div style="flex:1;text-align:center"><b>${v}</b><div style="height:${Math.max((v / limit) * 46, 3)}px;background:${i === 2 ? 'var(--navy)' : 'var(--track)'};border-radius:5px 5px 0 0"></div><span class="lb">T${t[i].getMonth() + 1}</span></div>`).join('')}</div></div>`;
  if (p.leftOn) {
    const line = book.CUSTOMERS.filter((c) => c.carer !== n && (c.previousAgents || []).includes(n));
    return (
      topBar('Hồ sơ người đã nghỉ') +
      `<div class="body">${header}
 <div class="cd warn" style="border:none"><b>Nghỉ từ ${formatDay(p.leftOn)} · đã làm ${book.daysWorked(p)} ngày</b><br>Lý do: ${escapeHtml(p.leftReason || 'chưa ghi')}. Tài khoản đã khóa, không xem được khách nữa.</div>
 <div class="g2"><div class="cd st"><b>${list.length}</b><span class="lb">khách chờ người nhận</span></div><div class="cd st"><b>${line.length}</b><span class="lb">khách đã giao lại</span></div></div>
 ${list.length ? `<button class="go" data-go="handover">Giao ${list.length} khách cho người khác</button>` + `<div class="cd" style="padding:2px 12px">${list.map((c) => customerRow(c)).join('')}</div>` : ''}
 ${line.length ? `<div class="sec">Khách đã giao lại</div><div class="cd" style="padding:2px 12px">${line.map((c) => customerRow(c)).join('')}</div>` : ''}
 ${homesWithoutAgent().some((home) => home.agent === n) ? `<button class="go" data-go="handover">Giao ${homesWithoutAgent().filter((home) => home.agent === n).length} căn nhà cho người khác</button>` : ''}
 <button class="go ghost" style="text-align:center" data-come-back="${n}">Bấm nhầm? Cho ${n} làm lại</button>
 <div class="sec">Hoa hồng</div><div class="cd"><b style="font-size:19px">${book.formatMoney(sum(yearCommissions))}</b><br><span class="lb">từ ${yearCommissions.filter(({ month }) => !month).length} căn đã ký trong năm. Khách đã giao mà ký sau này: ${n} hưởng một nửa.</span></div>${chart}</div>`
    );
  }
  return (
    topBar('Hồ sơ sale') +
    `<div class="body">${header}
 <div class="sec">Có tiềm năng không?</div>${potentialCard(n, true)}
 ${m.kind === 'help' || m.kind === 'coaching' ? `<button class="go" data-go="coaching:${n}">Xem cách giúp ${n}</button>` : ''}
 <div class="g2"><div class="cd st"><b>${book.daysWorked(p)}</b><span class="lb">ngày làm việc</span></div><div class="cd st"><b style="font-size:19px">${book.formatMoney(sum(commissions))}</b><span class="lb">hoa hồng tháng này</span></div></div>
 ${chart}
 ${agentCheckCard(n)}
 <div class="sec">Căn đang phụ trách · ${book.HOMES.filter((k) => k.agent === n && book.needsAgent(k)).length}</div><div class="cd" style="padding:2px 12px">${
   book.HOMES.filter((k) => k.agent === n && book.needsAgent(k))
     .map(homeRow)
     .join('') || '<div class="lb" style="padding:12px 0">Chưa phụ trách căn nào.</div>'
 }</div>
 <div class="sec">Dặn ${n}</div><div class="cd"><input id="note-input" aria-label="Lời dặn" placeholder="Ví dụ: Sáng mai gọi khách mới trước" style="width:100%;min-height:48px;border:1px solid var(--edge);border-radius:12px;padding:0 12px;font:inherit"><button class="go" style="margin-top:8px;text-align:center" data-note-to="${n}">Gửi lời dặn</button></div>
 <div class="sec">Khách đang chăm · ${active.length}</div><div class="cd" style="padding:2px 12px">${active.map((c) => customerRow(c)).join('') || '<div class="lb" style="padding:12px 0">Chưa có khách.</div>'}</div>
 <button class="go ghost" style="text-align:center;color:var(--redText)" data-go="leaving:${n}">Cho ${n} nghỉ</button></div>`
  );
};

const LEAVING_REASONS = ['Chuyển việc', 'Nghỉ hẳn', 'Không hợp việc', 'Lý do khác'];

/* Says what will happen before anything happens. */
const leavingScreen = (n) => {
  const customers = book.customersOf(n).length,
    homes = book.HOMES.filter((home) => home.agent === n && book.needsAgent(home)).length;
  return (
    topBar('Cho ' + n + ' nghỉ') +
    `<div class="body"><div class="cd" style="line-height:1.6"><b style="font-size:18px">Bấm xong thì</b><ul style="margin:6px 0 0;padding-left:20px"><li>${n} bị khóa, không mở được sổ nữa.</li><li><b>${customers} khách</b> và <b>${homes} căn nhà</b> chờ bạn giao cho người khác.</li><li>Lịch sử chăm còn nguyên, khách không phải kể lại.</li><li>Khách đã giao mà ký sau này: ${n} hưởng một nửa hoa hồng. Khách đã ký: hoa hồng giữ như lúc ký.</li></ul></div>
 <div class="cd"><b>Vì sao nghỉ</b><div class="chips" style="margin-top:8px">${LEAVING_REASONS.map((reason) => `<button data-leaving-reason="${reason}" class="${ui.leavingReason === reason ? 'on' : ''}" aria-pressed="${ui.leavingReason === reason}">${reason}</button>`).join('')}</div></div>
 <button class="go" style="text-align:center;background:#B42318;color:#fff" data-leave="${n}">Cho ${n} nghỉ, khóa ngay</button>
 <button class="go ghost" style="text-align:center" data-back>Chưa, quay lại</button>
 <div class="lb">Bấm nhầm thì mở lại được trong mục Đã nghỉ.</div></div>`
  );
};
export { leavingScreen, coachingScreen, commissionRulesScreen, staffScreen, staffDetailScreen };
