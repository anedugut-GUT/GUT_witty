import { SALE_STAGES, book, THIS_MONTH, escapeHtml, formatDay, chevron, formatNumber } from './format.js';
import { compareRisk, daysWithoutAgent, isReminded } from './company-state.js';
import { doneTasks } from './state.js';

const taskButton = (id, label, done, feed, lead, extra = '') =>
  doneTasks[id]
    ? doneNote(done)
    : `<button class="go" ${extra} data-task="${escapeHtml(id)}" data-done="${escapeHtml(done)}" data-feed="${escapeHtml(feed)}" data-lead="${escapeHtml(lead || '')}">${label}</button>`;

/* Whether somebody was reminded comes from the saved messages, never from this screen alone. */
const doneNote = (words) =>
  `<div class="done-note"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>${words}</div>`;
const remindButton = (c, label) =>
  isReminded(c)
    ? doneNote('Đã nhắc ' + escapeHtml(c.carer))
    : `<button class="go" data-remind="${escapeHtml(c.carer)}" data-task="${c.id}" data-done="Đã nhắc ${escapeHtml(c.carer)}" data-feed="${escapeHtml('Chủ công ty nhắc ' + c.carer + ': ' + c.name)}" data-lead="">${escapeHtml(label)}</button>`;

/* Without a line it reminds about every late customer. */
const remindAllButton = (lineId, count, limit = '') =>
  count
    ? taskButton(
        'remindAll',
        `Nhắc sale gọi ${count} khách`,
        'Đã nhắc sale',
        `Chủ công ty nhắc sale gọi ${count} khách trễ hẹn`,
        '',
        `data-remind-all="${lineId || 'all'}" data-limit="${limit}"`,
      )
    : '<div class="done-note">Đã nhắc sale</div>';

/* Whoever has a share in it. A signed customer may since have gone to somebody else, who did not close anything. */
const signedThisMonth = (n) => book.signedSince(THIS_MONTH).filter((c) => book.commissionSplit(c)[n]).length;

const staffRow = (n) => {
  const p = book.STAFF_BY_NAME[n],
    m = book.levelOf(n);
  if (p.leftOn) {
    const w = book.customersOf(n).length;
    return `<button class="row rs" data-go="agent:${n}"><span><b style="font-size:16px">${n}</b><br><span class="lb">Nghỉ từ ${formatDay(p.leftOn)}</span></span><span style="display:flex;align-items:center;gap:6px;flex:none"><span class="pill ${w ? 'sos' : 'inf'}">${w ? w + ' khách chờ giao' : 'Đã giao hết khách'}</span>${chevron}</span></button>`;
  }
  return `<button class="row rs" data-go="agent:${n}"><span><b style="font-size:16px">${n}</b><br><span class="lb">${book.lineOf(p.line).name} · giữ ${book.HOMES.filter((k) => k.agent === n && book.needsAgent(k)).length} căn · chốt ${signedThisMonth(n)} T${book.TODAY.getMonth() + 1}</span></span><span style="display:flex;align-items:center;gap:6px;flex:none"><span class="pill ${m.tone}">${m.text} · ${book.potentialScore(n)}/5</span>${chevron}</span></button>`;
};

const customerStatus = (c) =>
  book.needsNewAgent(c)
    ? ['sos', `Chờ bạn giao ${daysWithoutAgent(c.carer)} ngày`]
    : book.stopped.careStateOf(c) !== 'active'
      ? ['inf', book.stopped.careStateOf(c) === 'closed' ? 'Đã thôi chăm' : 'Sale xin thôi']
      : book.justReceived(c)
        ? ['warn', 'Vừa nhận']
        : book.stageOf(c) >= 5
          ? ['inf', 'Đã ký']
          : !book.lastContact(c)
            ? book.isOverdue(c)
              ? ['sos', 'Chưa ghi lần nào']
              : ['warn', 'Khách mới']
            : book.isOverdue(c)
              ? ['sos', book.quietDays(c) + ' ngày chưa ghi']
              : ['inf', 'Đang chăm tốt'];

/* `detail` replaces the stage, for example with a price. */
const customerRow = (c, detail = '') => {
  const z = customerStatus(c);
  return `<button class="customer-row" data-go="customer:${c.id}"><span style="min-width:0"><b>${escapeHtml(c.name)}</b><br><span class="lb">${detail || book.stageName(c, book.stageOf(c))} · ${c.carer} chăm${isReminded(c) && book.isOverdue(c) ? ' · đã nhắc' : ''}</span></span><span style="display:flex;align-items:center;gap:6px;flex:none"><span class="pill ${z[0]}">${z[1]}</span>${chevron}</span></button>`;
};

const needsAttention = (list) => list.filter((c) => book.isOverdue(c) || book.needsNewAgent(c)).sort(compareRisk);

const staffOfLine = (id) =>
  book
    .activeStaff()
    .filter((p) => book.mainLine(p.name).id === id)
    .map((p) => p.name);

const linesByStaff = () =>
  book.BUSINESS_LINES.map((d) => {
    const customers = book.CUSTOMERS.filter((c) => c.line === d.id),
      k = book.signedSince(THIS_MONTH, customers);
    return { line: d, customers, signed: k, staff: staffOfLine(d.id) };
  }).sort((a, b) => b.staff.length - a.staff.length);

const lineCard = (x, i) =>
  `<button class="line-card${i ? '' : ' ch'}" data-go="line:${x.line.id}"><span class="d1"><span><b style="font-size:17px">${x.line.name}</b> <span class="lb">${x.line.description}</span></span>${i ? chevron : '<span class="pill inf">Đông người bán nhất</span>'}</span><span class="d3"><span><b>${x.staff.length}</b>người bán</span><span><b>${x.customers.filter(book.isActive).length}</b>đang chăm</span><span><b>${x.signed.length}</b>căn T${book.TODAY.getMonth() + 1}</span></span></button>`;

const homestayQuestion = `<div class="cd warn"><b>Cần chủ công ty trả lời</b><br>${book.HOMESTAY_OPEN_QUESTION}</div>`;

const funnel = (list, sel) => {
  const oneLine = list.length && list.every((c) => c.line === list[0].line) ? list[0].line : '';
  const stageNames = SALE_STAGES.map((s, i) => (oneLine ? book.stageName({ line: oneLine }, i) : s));
  const v = SALE_STAGES.map((_, i) => list.filter((c) => book.stageOf(c) >= i).length);
  let w = 1;
  v.forEach((x, i) => {
    if (i && v[i - 1] - x > v[w - 1] - v[w]) w = i;
  });
  return {
    counts: v,
    worst: w,
    html: SALE_STAGES.map(
      (s, i) =>
        `<button class="fb ${sel === i ? 'sel' : ''}" data-funnel="${i}"><span style="width:62px">${stageNames[i]}</span><span class="track"><span class="fill" style="display:block;width:${Math.max((v[i] / (v[0] || 1)) * 100, 2)}%;background:${i === w ? 'var(--red)' : 'var(--good)'}"></span></span><span style="width:36px;text-align:right">${formatNumber(v[i])}</span></button>`,
    ).join(''),
  };
};

const byPotential = (ns) =>
  ns.slice().sort((a, b) => book.potentialScore(b) - book.potentialScore(a) || signedThisMonth(b) - signedThisMonth(a));

function feedCard() {
  let f = [];
  try {
    // At most three of the customers, so what the company did keeps its place.
    f = [...book.visits.customerNews(book.CUSTOMERS).slice(0, 3), ...(parent.FEED || [])];
  } catch (_) {}
  return `<div class="sec">Vừa xảy ra</div><div class="cd">${
    f.length
      ? f
          .slice(0, 4)
          .map(
            (x) =>
              `<div style="padding:6px 0;border-bottom:1px solid var(--line)">${String(x.text).replace(/[&<>]/g, '')} <span class="lb">· ${escapeHtml(x.who)}</span></div>`,
          )
          .join('')
      : '<div class="lb">Chưa có gì mới</div>'
  }</div>`;
}

const homeRow = (k) => {
  const z = book.homeStatus(k.id);
  return `<button class="customer-row" data-go="home:${k.id}"><span style="flex:0 0 64px;height:56px;border-radius:10px;overflow:hidden">${book.homePicture(k, 0, true)}</span><span style="min-width:0;flex:1;padding:0 4px 0 10px;text-align:left"><b>${escapeHtml(k.name)}</b><br><span class="lb">${k.id} · ${book.homePrice(k)} · ${k.agent} phụ trách</span></span><span style="display:flex;align-items:center;gap:6px;flex:none"><span class="pill ${z[0]}">${z[1]}</span>${chevron}</span></button>`;
};

const CUSTOMER_REQUESTS = ['Xem dữ liệu của mình', 'Sửa thông tin', 'Ngừng nhận tin', 'Xóa dữ liệu'];
export {
  CUSTOMER_REQUESTS,
  homeRow,
  linesByStaff,
  lineCard,
  feedCard,
  needsAttention,
  remindAllButton,
  remindButton,
  homestayQuestion,
  customerRow,
  customerStatus,
  funnel,
  staffRow,
  byPotential,
  doneNote,
  taskButton,
};
