import { readReports, writeReports } from '../../shared/book/after-deposit.js';
import { customersToRemind } from './company-state.js';
import { book } from './format.js';
import { handleHandover } from './handover.js';
import { askForChecks } from './agent-checks.js';
import { TOMORROW } from './morning.js';
import { CUSTOMER_REQUESTS } from './parts.js';
import { pressPrivacy } from './privacy.js';
import { copiesState } from './screens/copies.js';
import { wordsState } from './screens/words.js';
import { coachingMessage } from './reminders.js';
import { dropForm, openForm, readLine } from './screens/prices.js';
import { doneTasks, ui } from './state.js';
import { startTour } from './tour.js';
import { goBack, openScreen, render, switchTab, toast } from './view.js';
import { inbox } from '../../shared/frame.js';
import { changePrices, priceBoxes, whyFixed } from '../../shared/change-prices.js';
import { changeSetting } from '../../shared/display-settings.js';
import { homeGrid } from '../../shared/widgets/home-grid.js';

window.onRateSaved = (m, ok) => {
  toast(m);
  if (ok) {
    const y = scrollY;
    render(ui.view.current);
    scrollTo(0, y);
  }
};

/* An agent leaves, or comes back after a mistake. Nothing moves on screen until the server has it. */
async function changeDeparture(button) {
  const { leave, comeBack } = button.dataset,
    name = leave || comeBack;
  button.disabled = true;
  const problem = await parent.saveDeparture(name, leave ? { reason: ui.leavingReason } : { isBack: true });
  if (problem) {
    button.disabled = false;
    toast(problem);
    return;
  }
  parent.FEED.unshift({ text: leave ? name + ' đã nghỉ' : name + ' làm lại', who: 'Chủ công ty' });
  ui.leavingReason = 'Chuyển việc';
  // Undoing an older hand-over would give customers back to someone who left.
  ui.lastHandover = null;
  if (ui.view.current.startsWith('leaving:')) ui.view.hist.pop();
  render(leave ? 'handover' : 'agent:' + name);
  toast(leave ? 'Đã khóa ' + name + '. Giờ giao khách nhé' : name + ' vào được sổ lại rồi');
}

/* The link for customers, and the nightly copies. */
document.getElementById('shell').addEventListener('click', async ({ target }) => {
  const { copySource, copyAsk, copyRestore } = target.closest('[data-copy-source],[data-copy-ask],[data-copy-restore]')?.dataset ?? {};
  if (copySource) {
    const address = `${parent.location.origin}/start?from=${copySource}`;
    await navigator.clipboard.writeText(address).then(
      () => toast('Đã chép link'),
      () => toast(address),
    );
  }
  if (copyAsk !== undefined) {
    copiesState.sureAbout = copyAsk;
    render('copies');
  }
  if (!copyRestore) return;
  target.closest('button').disabled = true;
  const { error, stillToCheck = [] } = await parent.restoreCopy(copyRestore);
  copiesState.sureAbout = '';
  toast(error || ['Đã khôi phục sổ', ...stillToCheck].join('. '));
  openCopies();
});

async function openCopies() {
  const { copies, error = '' } = await parent.listCopies();
  Object.assign(copiesState, { copies: copies ?? null, error });
  if (ui.view.current === 'copies') render('copies');
}
/** Where a deleted person may still be named. Opened by the owner, or right after a customer was deleted. */
async function openWords() {
  const { places, error = '' } = await parent.listWords();
  Object.assign(wordsState, { places: places ?? null, error });
  if (ui.view.current === 'words') render('words');
}
async function decideWord({ word, same }) {
  if (wordsState.isBusy) return;
  wordsState.isBusy = true;
  render('words');
  const { places, error } = await parent.decideWord(Number(word), same === 'yes');
  wordsState.isBusy = false;
  if (places) wordsState.places = places;
  if (ui.view.current === 'words') render('words');
  toast(error || (same === 'yes' ? 'Đã xóa lời này' : 'Đã giữ lại'));
  if (error) openWords();
}
document.getElementById('shell').addEventListener('click', ({ target }) => {
  if (target.closest('[data-go^="agent:"]')) askForChecks(() => ui.view.current.startsWith('agent:') && render(ui.view.current));
  if (target.closest('[data-go="copies"]')) openCopies();
  if (target.closest('[data-go="words"]')) openWords();
  const wordButton = target.closest('[data-word]');
  if (wordButton) decideWord(wordButton.dataset);
  const privacyButton = target.closest('[data-privacy]');
  if (privacyButton) pressPrivacy(privacyButton);
});

document.getElementById('shell').addEventListener('click', (e) => {
  const b = e.target.closest(
    '[data-go],[data-reopen-month],[data-tab],[data-back],[data-toast],[data-funnel],[data-login],[data-logout],[data-tour],[data-task],[data-show-all],[data-level],[data-staff-view],[data-need-help],[data-pick-agent],[data-assign],[data-assign-all],[data-undo],[data-ok],[data-no],[data-note-to],[data-approve],[data-mortgage],[data-request],[data-home-line],[data-homes],[data-assign-home],[data-assign-all-homes],[data-leaving-reason],[data-leave],[data-come-back],[data-setting]',
  );
  if (!b) return;
  const refresh = () => {
    const y = scrollY;
    render(ui.view.current);
    scrollTo(0, y);
  };
  if ('showAll' in b.dataset) {
    ui.filters.showAll = !ui.filters.showAll;
    refresh();
    return;
  }
  // From the overview: the homes of one line, at one step when the press names it.
  if ('homes' in b.dataset) {
    const [line, step] = b.dataset.homes.split('|');
    switchTab('homes');
    ui.filters.homeLine = line;
    Object.assign(homeGrid, { step, query: '', area: '', showAll: false });
    refresh();
    return;
  }
  if ('homeLine' in b.dataset) {
    ui.filters.homeLine = b.dataset.homeLine;
    homeGrid.showAll = false;
    ui.filters.showAll = false;
    refresh();
    return;
  }
  if (b.dataset.assignHome) {
    const [id, n] = b.dataset.assignHome.split('|'),
      x = book.findHome(id),
      oldAgent = x.agent;
    x.agent = n;
    x.history.push({ date: book.TODAY, who: 'Chủ công ty', text: 'Giao căn từ ' + oldAgent + ' cho ' + n });
    inbox.sale.push({ to: n, kind: 'reminder', text: 'Chủ công ty giao cho bạn căn ' + x.name + ' (' + x.id + ').', seen: false });
    try {
      parent.FEED.unshift({ text: 'Giao căn ' + x.name + ' cho ' + n, who: 'Chủ công ty' });
    } catch (_) {}
    goBack();
    toast('Đã giao căn cho ' + n);
    return;
  }
  if (b.dataset.reopenMonth) {
    const [id, month] = b.dataset.reopenMonth.split('|');
    const home = book.findHome(id);
    const reports = readReports(home);
    const report = reports.find((item) => item.month === month);
    if (!report?.paidOn) return;
    report.paidOn = '';
    home.monthlyReports = writeReports(reports);
    home.history.push({ date: book.TODAY, who: 'Chủ công ty', text: `Mở lại báo cáo ${book.running.monthWords(month)}` });
    inbox.sale.push({
      to: home.agent,
      kind: 'reminder',
      text: `Chủ công ty mở lại báo cáo ${book.running.monthWords(month)} của ${home.name}. Bạn sửa rồi lưu lại nhé.`,
      seen: false,
    });
    refresh();
    toast(`Đã mở lại, ${home.agent} sửa được rồi`);
    return;
  }
  if (b.dataset.setting) {
    changeSetting(...b.dataset.setting.split('|'));
    refresh();
    return;
  }
  if (b.dataset.leavingReason) {
    ui.leavingReason = b.dataset.leavingReason;
    refresh();
    return;
  }
  if (b.dataset.leave || b.dataset.comeBack) {
    changeDeparture(b);
    return;
  }
  if (handleHandover(b)) {
    refresh();
    return;
  }
  if (b.dataset.mortgage) {
    const [id, v] = b.dataset.mortgage.split('|'),
      x = book.findHome(id);
    x.mortgage = v;
    x.history.push({
      date: book.TODAY,
      who: 'Chủ công ty',
      text:
        v === 'Đang thế chấp'
          ? 'Căn đang thế chấp. Tạm dừng, chưa cho chào'
          : v === 'Không'
            ? 'Đã hỏi: căn không thế chấp'
            : 'Đã xem giấy giải chấp của ngân hàng',
    });
    refresh();
    toast(v === 'Đang thế chấp' ? 'Đã dừng căn này' : 'Đã ghi. Giờ kiểm sổ gốc rồi cho chào');
    return;
  }
  if (b.dataset.approve) {
    const x = book.findHome(b.dataset.approve);
    if (!book.isMortgageClear(x)) {
      toast('Căn đang vướng thế chấp, chưa cho chào');
      return;
    }
    x.papersSeen = 'Có';
    book.advanceHome(
      x,
      2,
      'Chủ công ty',
      x.line === 'HS' ? 'Đã xem giấy tờ bản gốc, đủ điều kiện nhận quản lý' : 'Đã xem giấy tờ bản gốc, cho chào',
    );
    inbox.sale.push({
      to: x.agent,
      kind: 'reminder',
      text:
        'Căn ' +
        x.name +
        (x.line === 'HS' ? ' đã kiểm giấy tờ, bạn bàn tiếp với chủ nhà được rồi.' : ' đã kiểm giấy tờ, bạn chào khách được rồi.'),
      seen: false,
    });
    try {
      parent.FEED.unshift({ text: 'Kiểm giấy tờ xong: ' + x.name, who: 'Chủ công ty' });
    } catch (_) {}
    refresh();
    toast(x.line === 'HS' ? 'Nhà này đủ điều kiện nhận quản lý' : 'Căn này được chào khách');
    return;
  }
  if (b.dataset.request) {
    const [id, i] = b.dataset.request.split('|'),
      c = book.findCustomer(id),
      y = CUSTOMER_REQUESTS[+i];
    c.hist.push({ date: book.TODAY, who: 'Hệ thống', channel: 'Tự động', said: '', mood: 0, signals: [], note: 'Khách yêu cầu: ' + y });
    refresh();
    toast('Đã ghi yêu cầu của khách');
    return;
  }
  if ('level' in b.dataset) {
    ui.filters.level = b.dataset.level;
    ui.filters.showAll = false;
    refresh();
    return;
  }
  if (b.dataset.staffView) {
    ui.filters.showLeft = b.dataset.staffView === '1';
    refresh();
    return;
  }
  if ('needHelp' in b.dataset) {
    switchTab('staff');
    ui.filters.level = 'help';
    refresh();
    return;
  }
  if (b.dataset.task) {
    const d = b.dataset;
    if (!d.remindAll && !d.remind && !d.coaching) doneTasks[d.task] = 1;
    try {
      parent.FEED.unshift({ text: d.feed, who: 'Chủ công ty' });
    } catch (_) {}
    if (d.lead) inbox.lead.push({ by: 'Chủ công ty', text: d.lead });
    if (d.remindAll) {
      const q = {};
      customersToRemind(d.remindAll === 'all' ? '' : d.remindAll, +d.limit || undefined).forEach((c) => {
        q[c.carer] = (q[c.carer] || []).concat(c.name);
      });
      Object.keys(q).forEach((n) =>
        inbox.sale.push({
          to: n,
          kind: 'reminder',
          text: 'Chủ công ty nhắc: gọi lại ' + q[n].join(', ') + '. Gọi rồi thì ghi vào sổ nhé.',
          seen: false,
        }),
      );
    }
    if (d.remind)
      inbox.sale.push({
        to: d.remind,
        kind: 'reminder',
        text: d.feed.replace('Chủ công ty nhắc ' + d.remind + ': ', 'Chủ công ty nhắc: gọi lại ') + '. Gọi rồi thì ghi vào sổ nhé.',
        seen: false,
      });
    if (d.coaching) inbox.sale.push({ to: d.coaching, kind: 'reminder', text: coachingMessage(TOMORROW), seen: false });
    const y = scrollY;
    render(ui.view.current);
    scrollTo(0, y);
    toast(d.done);
    return;
  }
  if ('tour' in b.dataset) {
    startTour();
    return;
  }
  if ('login' in b.dataset) {
    ui.view.tab = 'overview';
    ui.view.hist = [];
    render('overview', 'fwd');
    let seen = false;
    try {
      seen = localStorage.getItem('tourSeen') === '1';
    } catch (_) {}
    if (!seen) setTimeout(startTour, 450);
    else toast('Chạm nút ? ở góc trên nếu cần xem lại hướng dẫn');
    return;
  }
  if ('logout' in b.dataset) {
    try {
      parent.showLogin();
    } catch (_) {}
    return;
  }
  // A step chosen from the overview is not kept when the owner opens the tab again.
  if (b.dataset.tab === 'homes') homeGrid.step = '';
  if (b.dataset.go) openScreen(b.dataset.go);
  else if (b.dataset.tab) switchTab(b.dataset.tab);
  else if ('back' in b.dataset) goBack();
  else if (b.dataset.toast) toast(b.dataset.toast);
  else if (b.dataset.funnel !== undefined) {
    const f = +b.dataset.funnel;
    ui.view.filter = ui.view.filter === f ? null : f;
    ui.filters.showAll = false;
    refresh();
  }
});

/* An agent wants to stop with a customer, and the owner agrees or opens them again. */
document.getElementById('shell').addEventListener('click', ({ target }) => {
  const { stopAgree, resumeCare } = target.closest('[data-stop-agree],[data-resume-care]')?.dataset ?? {};
  const customer = book.findCustomer(stopAgree ?? resumeCare);
  if (!customer) return;
  customer.hist.push(stopAgree ? book.stopped.agreeLine(book.TODAY) : book.stopped.resumeLine(book.TODAY));
  render(ui.view.current);
  toast(stopAgree ? 'Đã đồng ý thôi chăm' : `Đã mở lại. ${customer.carer} chăm tiếp`);
});

/* A price that was written down wrong */
document.addEventListener('input', ({ target }) => {
  const { priceField } = target.dataset;
  if (!priceField || !openForm()) return;
  openForm()[priceField] = target.value;
  document.getElementById(`price-${priceField}`).innerHTML = readLine(
    priceBoxes(openForm()).find(({ field }) => field === priceField).read,
  );
});
function savePrices(id) {
  const home = book.findHome(id);
  const problem = whyFixed(home, { hasDeposit: Boolean(book.depositHolder(id)), isOwner: true });
  const change = problem ? { problem } : changePrices(home, openForm(), 'Chủ công ty', book.TODAY);
  if (change.problem) return toast(change.problem);
  if (change.note) parent.FEED.unshift({ text: `Chủ công ty sửa giá căn ${home.name}`, who: 'Chủ công ty' });
  goBack();
  toast(change.note ? 'Đã sửa giá' : 'Giá vẫn như cũ');
}
document.getElementById('shell').addEventListener(
  'click',
  ({ target }) => {
    // Somebody who looked and went away starts from the saved price the next time.
    if (target.closest('[data-go^="prices:"]')) dropForm();
    const id = target.closest('[data-save-prices]')?.dataset.savePrices;
    if (id) savePrices(id);
  },
  { capture: true },
);

document.addEventListener('change', (e) => {
  const k = e.target.dataset.listFilter;
  if (!k) return;
  ui.filters[k] = e.target.value;
  ui.filters.showAll = false;
  const y = scrollY;
  render(ui.view.current);
  scrollTo(0, y);
});
