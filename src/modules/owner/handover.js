import { book, escapeHtml } from './format.js';
import { ui } from './state.js';
import { toast } from './view.js';
import { inbox } from '../../shared/frame.js';
import { readAskedPrice } from '../../shared/price-request.js';

const countHeld = (name) => book.customersOf(name).filter(book.isActive).length;

/* Agents of the customer's own line. Those who need help come last, then whoever holds the fewest customers comes first.
   When the line has nobody, everyone who still works here, so nobody is ever left without a choice. */
const suitableAgents = (c) => {
  const others = book.activeStaff().filter((person) => person.name !== c.carer),
    sameLine = others.filter((person) => person.line === c.line),
    needsHelp = (name) => book.levelOf(name).kind === 'help';
  return (sameLine.length ? sameLine : others)
    .map((person) => person.name)
    .sort((a, b) => needsHelp(a) - needsHelp(b) || countHeld(a) - countHeld(b) || book.potentialScore(b) - book.potentialScore(a));
};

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

function assignCustomers(list, chooseAgent, t) {
  ui.lastHandover = { text: t, messageCount: inbox.sale.length, list: list.map(remember) };
  list.forEach((c, i) => {
    const to = chooseAgent(c, i);
    book.handOver(c, to);
    inbox.sale.push({ to, kind: 'reminder', text: 'Chủ công ty giao cho bạn: ' + c.name + '. Đọc lịch sử rồi gọi nhé.', seen: false });
  });
  ui.pickedCustomer = '';
  try {
    parent.FEED.unshift({ text: 'Chủ công ty ' + t, who: 'Chủ công ty' });
  } catch (_) {}
  toast('Đã ' + t);
}

/* Homes whose agent left while there is still work to do */
const homesWithoutAgent = () => book.HOMES.filter((home) => book.needsAgent(home) && book.STAFF_BY_NAME[home.agent]?.leftOn);

/* Each home goes to the agent of the same line who holds the fewest. */
function assignAllHomes() {
  const homes = homesWithoutAgent(),
    held = (name) => book.HOMES.filter((home) => home.agent === name && book.needsAgent(home)).length;
  for (const home of homes) {
    const staff = book.activeStaff(),
      sameLine = staff.filter((person) => person.line === home.line),
      to = (sameLine.length ? sameLine : staff).map((person) => person.name).sort((a, b) => held(a) - held(b))[0];
    home.history.push({ date: book.TODAY, who: 'Chủ công ty', text: 'Giao căn từ ' + home.agent + ' cho ' + to });
    home.agent = to;
    inbox.sale.push({ to, kind: 'reminder', text: 'Chủ công ty giao cho bạn căn ' + home.name + ' (' + home.id + ').', seen: false });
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
    const list = book.CUSTOMERS.filter(book.needsNewAgent);
    // Counted again for every customer, so each hand-over makes that agent less likely to get the next one.
    assignCustomers(
      list,
      d.assignAll ? () => d.assignAll : (c) => suitableAgents(c)[0],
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
    if (x.priceFor) {
      answerPrice(x, Boolean(d.ok));
      return 1;
    }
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

/* A price below the floor: the yes is written on the home, and the agent hears the answer. */
function answerPrice(request, isYes) {
  const home = book.findHome(request.to),
    customer = book.findCustomer(request.priceFor),
    price = readAskedPrice(request.text);
  if (isYes && home.id && price) book.approvePrice(home, customer.id, price);
  const answer = isYes ? 'đã duyệt' : 'chưa duyệt';
  inbox.sale.push({
    to: request.by,
    kind: 'reminder',
    text: `Chủ công ty ${answer} giá căn ${home.id} cho ${customer.name}.`,
    seen: false,
  });
  parent.FEED.unshift({ text: `Chủ công ty ${answer} giá căn ${home.id}`, who: 'Chủ công ty' });
  toast(isYes ? 'Đã duyệt giá' : 'Chưa duyệt, giữ giá sàn');
}

const undoBar = () =>
  ui.lastHandover
    ? `<div class="done-note" style="justify-content:space-between"><span>Đã ${escapeHtml(ui.lastHandover.text)}</span><button data-undo style="font-weight:800;min-height:44px;padding:0 8px;text-decoration:underline">Hoàn tác</button></div>`
    : '';

const agentChoices = (c) =>
  `<div class="agent-choices"><div class="lb">Chọn người nhận</div>${suitableAgents(c)
    .map((name) => {
      const person = book.STAFF_BY_NAME[name],
        level = book.levelOf(name);
      return `<button data-assign="${c.id}|${escapeHtml(name)}"><span><b>${escapeHtml(name)}</b>${person.line === c.line ? '' : `<br><span class="lb">${book.lineOf(person.line).name}</span>`}</span><span class="held"><b>${countHeld(name)}</b> khách</span><span class="pill ${level.tone}">${level.text}</span></button>`;
    })
    .join('')}</div>`;

const approvalButtons = (x) => {
  const ok = x.line === 'HS' ? 'Đã xem bản gốc, cho nhận quản lý' : 'Đã xem bản gốc, cho chào';
  if (book.isMortgageClear(x)) return `<button class="go" style="margin-top:8px;text-align:center" data-approve="${x.id}">${ok}</button>`;
  const isMortgaged = x.mortgage === 'Đang thế chấp';
  return (
    `<div style="background:var(--redBg);color:var(--redInk);border:2px solid var(--red);border-radius:14px;padding:12px 14px;font-size:15px;line-height:1.45;margin-top:8px"><b>${isMortgaged ? 'Căn đang thế chấp ngân hàng' : 'Chưa rõ căn có thế chấp không'}</b><br>${isMortgaged ? 'Dừng lại: chưa cho chào, không nhận cọc.' : 'Hỏi chủ nhà rồi bấm một nút dưới đây.'}</div>` +
    (isMortgaged
      ? `<button class="go ghost" style="margin-top:8px;text-align:center" data-mortgage="${x.id}|Đã giải chấp">Ngân hàng đã giải chấp, tôi đã xem giấy</button>`
      : `<button class="go ghost" style="margin-top:8px;text-align:center" data-mortgage="${x.id}|Không">Không thế chấp</button><button class="go ghost" style="margin-top:8px;text-align:center" data-mortgage="${x.id}|Đang thế chấp">Đang thế chấp</button>`)
  );
};
export { agentChoices, approvalButtons, undoBar, suitableAgents, handleHandover, homesWithoutAgent };
