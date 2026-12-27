import { book, escapeHtml, chevron } from './format.js';
import { ui } from './state.js';
import { toast } from './view.js';
import { inbox } from '../../shared/frame.js';

/* The stronger agents. When there are none, everyone who still works here, so nobody is ever left without a choice. */
const strongAgents = (c) => {
  const others = book
      .activeStaff()
      .map((p) => p.name)
      .filter((n) => n !== (c && c.carer)),
    strong = others.filter((n) => ['high', 'good'].includes(book.levelOf(n).kind));
  return strong.length ? strong : others;
};

const suitableAgents = (c) =>
  strongAgents(c)
    .sort(
      (a, b) =>
        (c ? (book.STAFF_BY_NAME[b].line === c.line) - (book.STAFF_BY_NAME[a].line === c.line) : 0) ||
        book.potentialScore(b) - book.potentialScore(a),
    )
    .slice(0, 6);

const remember = (c) => {
  const x = book.findHome(c.homeId);
  return {
    customer: c,
    carer: c.carer,
    previousAgents: (c.previousAgents || []).slice(),
    finalSplit: c.finalSplit,
    historyLength: c.hist.length,
    home: x,
    agent: x.agent,
    homeHistoryLength: x.history ? x.history.length : 0,
  };
};

/* The link the agent before sent runs out three days after a hand-over. */
const handoverMessage = (c) =>
  'Chủ công ty giao cho bạn: ' +
  c.name +
  (book.wantsNoContact(c) ? '. Đọc lịch sử, đừng gọi hay nhắn vì khách xin vậy.' : '. Đọc lịch sử rồi gọi nhé.') +
  (c.line === 'HS' || book.stageOf(c) >= 4 || book.wantsNoContact(c)
    ? ''
    : ' Khách đang dùng link thì gửi link mới, link cũ hết hạn sau 3 ngày.');

const homeMessage = (home) =>
  `Chủ công ty giao cho bạn căn ${home.name} (${home.id}).${home.line === 'HS' || book.requests.homeOwnerWantsNoContact(home) ? '' : ' Chủ nhà đang dùng link thì gửi link mới, link cũ hết hạn sau 3 ngày.'}`;

function assignCustomers(list, chooseAgent, t) {
  ui.lastHandover = { text: t, messageCount: inbox.sale.length, list: list.map(remember) };
  list.forEach((c, i) => {
    const to = chooseAgent(c, i);
    book.handOver(c, to);
    inbox.sale.push({ to, kind: 'reminder', text: handoverMessage(c), seen: false });
  });
  ui.pickedCustomer = '';
  try {
    parent.FEED.unshift({ text: 'Chủ công ty ' + t, who: 'Chủ công ty' });
  } catch (_) {}
  toast('Đã ' + t);
}

/* Homes whose agent left and that are not closed yet */
const homesWithoutAgent = () => book.HOMES.filter((home) => home.step < 4 && book.STAFF_BY_NAME[home.agent]?.leftOn);

/* Each home goes to the agent of the same line who holds the fewest. */
function assignAllHomes() {
  const homes = homesWithoutAgent(),
    held = (name) => book.HOMES.filter((home) => home.agent === name && home.step < 4).length;
  for (const home of homes) {
    const staff = book.activeStaff(),
      sameLine = staff.filter((person) => person.line === home.line),
      to = (sameLine.length ? sameLine : staff).map((person) => person.name).sort((a, b) => held(a) - held(b))[0];
    home.history.push({ date: book.TODAY, who: 'Chủ công ty', text: 'Giao căn từ ' + home.agent + ' cho ' + to });
    home.agent = to;
    inbox.sale.push({ to, kind: 'reminder', text: homeMessage(home), seen: false });
  }
  parent.FEED.unshift({ text: 'Giao ' + homes.length + ' căn của người đã nghỉ', who: 'Chủ công ty' });
  toast('Đã giao ' + homes.length + ' căn');
}

function handleHandover(b) {
  const d = b.dataset;
  if ('assignAllHomes' in d) {
    assignAllHomes();
    return 1;
  }
  if ('pickAgent' in d) {
    ui.pickedCustomer = d.pickAgent;
    return 1;
  }
  if (d.assign) {
    const [id, n] = d.assign.split('|'),
      c = book.findCustomer(id);
    assignCustomers([c], () => n, 'giao ' + c.name + ' cho ' + n);
    return 1;
  }
  if ('assignAll' in d) {
    const counts = {},
      list = book.CUSTOMERS.filter(book.needsNewAgent);
    assignCustomers(
      list,
      d.assignAll
        ? () => d.assignAll
        : (c) => {
            const r = suitableAgents(c),
              n = r.slice().sort((a, b) => (counts[a] || 0) - (counts[b] || 0))[0];
            counts[n] = (counts[n] || 0) + 1;
            return n;
          },
      'giao hết ' + list.length + ' khách' + (d.assignAll ? ' cho ' + d.assignAll : ', chia đều'),
    );
    return 1;
  }
  if ('undo' in d && ui.lastHandover) {
    ui.lastHandover.list.forEach((o) => {
      const c = o.customer;
      c.carer = o.carer;
      c.previousAgents = o.previousAgents;
      c.finalSplit = o.finalSplit;
      c.hist.length = o.historyLength;
      if (o.home.id) {
        o.home.agent = o.agent;
        o.home.history.length = o.homeHistoryLength;
      }
    });
    inbox.sale.length = ui.lastHandover.messageCount;
    ui.lastHandover = null;
    toast('Đã hoàn tác');
    return 1;
  }
  if (d.ok || d.no) {
    const x = inbox.lead[+(d.ok || d.no) - 1];
    if (!x) return 1;
    x.done = true;
    const id = x.requested || x.transfer;
    if (d.ok && id) {
      const c = book.findCustomer(id);
      assignCustomers([c], () => (x.requested ? x.by : x.to), 'giao ' + c.name + ' cho ' + (x.requested ? x.by : x.to));
      if (x.transfer)
        inbox.sale.push({ to: x.by, kind: 'reminder', text: 'Chủ công ty đồng ý chuyển ' + c.name + ' cho ' + x.to + '.', seen: false });
    } else if (d.no && id) {
      const c = book.findCustomer(id);
      c.requested = false;
      inbox.sale.push({ to: x.by, kind: 'reminder', text: 'Chủ công ty chưa đồng ý chuyển ' + c.name + '.', seen: false });
      toast('Đã giữ nguyên người chăm');
    }
    return 1;
  }
  if (d.noteTo) {
    const i = document.getElementById('note-input'),
      v = i ? i.value.trim() : '';
    if (!v) {
      toast('Ghi lời dặn trước nhé');
      return 1;
    }
    inbox.sale.push({ to: d.noteTo, kind: 'note', text: v, seen: false });
    try {
      parent.FEED.unshift({ text: 'Chủ công ty dặn ' + d.noteTo + ': ' + v.replace(/[&<>]/g, ''), who: 'Chủ công ty' });
    } catch (_) {}
    toast('Đã gửi lời dặn cho ' + d.noteTo);
    return 1;
  }
  return 0;
}

function decisionsCard() {
  const n = book.CUSTOMERS.filter(book.needsNewAgent).length,
    k = book.HOMES.filter((x) => x.step === 1).length,
    asked = book.requests.listOpenRequests(book.CUSTOMERS, book.HOMES).length,
    list = inbox.lead.map((x, i) => [x, i + 1]).filter((a) => !a[0].done && (a[0].requested || a[0].transfer));
  if (!n && !k && !asked && !list.length) return '<div class="done-note">Không còn việc nào chờ quyết định.</div>';
  return `<div class="sec" style="margin-top:0">Chờ chủ công ty quyết định</div>${list.map(([x, i]) => `<div class="cd"><b>${escapeHtml(x.text)}</b><div class="lb">Đồng ý thì hoa hồng chia 50/50.</div><button class="go" style="margin-top:8px;text-align:center" data-ok="${i}">Đồng ý</button><button class="go ghost" style="margin-top:8px;text-align:center" data-no="${i}">Giữ nguyên</button></div>`).join('')}
 ${asked ? `<button class="row rs" data-go="customerScreens"><span><b>${asked} yêu cầu sửa hoặc xóa thông tin</b><br><span class="lb">Khách và chủ nhà tự bấm trên link. Xem rồi ghi đã xử lý.</span></span>${chevron}</button>` : ''}
 ${n ? `<button class="row rs" data-go="handover"><span><b>${n} khách chưa có người chăm</b><br><span class="lb">Sale cũ đã nghỉ. Bấm để giao.</span></span>${chevron}</button>` : ''}
 ${k ? `<button class="row rs" data-go="paperCheck"><span><b>${k} căn chờ kiểm giấy tờ</b><br><span class="lb">Xem sổ hồng bản gốc rồi mới cho chào</span></span>${chevron}</button>` : ''}`;
}

const undoBar = () =>
  ui.lastHandover
    ? `<div class="done-note" style="justify-content:space-between"><span>Đã ${escapeHtml(ui.lastHandover.text)}</span><button data-undo style="font-weight:800;min-height:44px;padding:0 8px;text-decoration:underline">Hoàn tác</button></div>`
    : '';

const agentChoices = (c) =>
  `<div class="chips" style="margin-top:8px">${suitableAgents(c)
    .map((n) => `<button data-assign="${c.id}|${n}">${n} · ${book.lineOf(book.STAFF_BY_NAME[n].line).name}</button>`)
    .join('')}</div>`;

const approvalButtons = (x) => {
  const ok = x.line === 'HS' ? 'Đã xem bản gốc, cho nhận quản lý' : 'Đã xem bản gốc, cho chào';
  if (book.isMortgageClear(x)) return `<button class="go" style="margin-top:8px;text-align:center" data-approve="${x.id}">${ok}</button>`;
  const isMortgaged = x.mortgage === 'Đang thế chấp';
  return (
    `<div style="background:#FDECEA;color:#7A1F1F;border:2px solid #B42318;border-radius:14px;padding:12px 14px;font-size:15px;line-height:1.45;margin-top:8px"><b>${isMortgaged ? 'Căn đang thế chấp ngân hàng' : 'Chưa rõ căn có thế chấp không'}</b><br>${isMortgaged ? 'Dừng lại: chưa cho chào, không nhận cọc.' : 'Hỏi chủ nhà rồi bấm một nút dưới đây.'}</div>` +
    (isMortgaged
      ? `<button class="go ghost" style="margin-top:8px;text-align:center" data-mortgage="${x.id}|Đã giải chấp">Ngân hàng đã giải chấp, tôi đã xem giấy</button>`
      : `<button class="go ghost" style="margin-top:8px;text-align:center" data-mortgage="${x.id}|Không">Không thế chấp</button><button class="go ghost" style="margin-top:8px;text-align:center" data-mortgage="${x.id}|Đang thế chấp">Đang thế chấp</button>`)
  );
};
export { homeMessage, decisionsCard, agentChoices, approvalButtons, undoBar, suitableAgents, handleHandover, homesWithoutAgent };
