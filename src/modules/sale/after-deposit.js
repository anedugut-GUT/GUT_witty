/* The agent writes how far everything is after the deposit. The customer and the home owner read it at once on their own screens. */
import * as deals from '../../shared/book/after-deposit.js';
import { escapeHtml, icon } from './format.js';
import { linkPart } from './link-part.js';
import { linkTarget } from './links.js';
import { book, CURRENT_AGENT, currentCustomer, stageOf, state } from './state.js';
import { addToFeed, render, toast } from './view.js';

const { visits } = book;
const todayText = () => visits.dayText(book.TODAY);
const shortDay = (day) => `${day.slice(8)}/${day.slice(5, 7)}`;
const press = (action, text, look = 'w', data = '') => `<button class="btn ${look}" data-visit="${action}" ${data}>${text}</button>`;
const line = (name, value) => `<div class="visit-line"><span>${name}</span><b>${value}</b></div>`;
const PLACES = { water: 'Nước', power: 'Điện', roof: 'Trần, tường', door: 'Cửa, khóa', machine: 'Máy móc', other: 'Chỗ khác' };
const REPAIR_STATES = { sent: 'Chưa nhận', working: 'Đang sửa', done: 'Xong' };
const LEASE_WISHES = { stay: 'Khách muốn ở tiếp', leave: 'Khách sẽ trả nhà', unsure: 'Khách chưa quyết' };

export const hasDeposit = (customer) => stageOf(customer) >= 4;
const isMine = (customer) => customer.carer === CURRENT_AGENT;

/* ---- On the page of a customer ---- */

function stepRow(step, canAct) {
  const about =
    [step.who && deals.DEAL_WHO[step.who], step.day && shortDay(step.day)].filter(Boolean).join(' · ') || 'Chưa ghi ai làm, ngày nào';
  const inside = `<span><b>${step.name}</b><small>${step.state === 'skipped' ? '' : about}</small></span><em class="${step.state}">${deals.DEAL_STATES[step.state]}</em>`;
  return canAct
    ? `<button class="deal-step" data-visit="editStep" data-step="${step.id}">${inside}</button>`
    : `<div class="deal-step">${inside}</div>`;
}

const repairRow = (repair, canAct) =>
  `<div class="deal-repair"><b>${PLACES[repair.place]}: ${escapeHtml(repair.text)}</b><small>Khách báo ngày ${shortDay(repair.day)} · ${REPAIR_STATES[repair.state]}</small>${
    canAct && repair.state !== 'done'
      ? `<div class="row">${repair.state === 'sent' ? press('moveRepair', 'Đang sửa', 'w', `data-repair="${repair.id}" data-next="working"`) : ''}${press('moveRepair', 'Đã sửa xong', 'w', `data-repair="${repair.id}" data-next="done"`)}</div>`
      : ''
  }</div>`;

export function customerDealCard(customer) {
  if (!hasDeposit(customer)) return '';
  const canAct = isMine(customer);
  const steps = deals.readDeal(customer);
  const isLiving = steps.find(({ id }) => id === 'keys').state === 'done';
  const repairs = deals.readRepairs(customer);
  const handover = String(customer.handover ?? '')
    .split('\n')
    .filter(Boolean);
  const isHomestay = customer.line === 'HS';
  const tasks = canAct ? deals.afterDepositTasks(customer, todayText(), book.findHome(customer.homeId)) : [];
  return `<div id="customer-deal" class="card visit-card"><h2>Sau khi cọc</h2>${tasks.length ? `<p class="deal-task">${tasks.join('<br>')}</p>` : ''}
  <p>${isHomestay ? 'Chủ nhà' : 'Khách và chủ nhà'} thấy ngay từng bước trên màn của họ.</p>${steps.map((step) => stepRow(step, canAct)).join('')}
  ${
    isHomestay
      ? ''
      : `${handover.length ? line('Biên bản nhận nhà', customer.handoverSeenOn ? `Khách xác nhận ${shortDay(customer.handoverSeenOn)}` : 'Chờ khách xác nhận') : ''}
  ${canAct ? press('editHandover', handover.length ? 'Sửa biên bản nhận nhà' : 'Ghi biên bản nhận nhà') : ''}`
  }
  ${customer.line === 'CT' ? `${line('Hết hạn thuê', customer.leaseEnd ? `${shortDay(customer.leaseEnd)}/${customer.leaseEnd.slice(0, 4)}${LEASE_WISHES[customer.leaseWish] ? ` · ${LEASE_WISHES[customer.leaseWish]}` : ''}` : 'Chưa ghi')}${canAct ? press('editLease', customer.leaseEnd ? 'Gia hạn: ghi ngày hết hạn mới' : 'Ghi ngày hết hạn thuê') : ''}` : ''}
  ${isLiving || repairs.length ? `<h2>Chỗ khách báo hỏng</h2>${repairs.map((repair) => repairRow(repair, canAct)).join('') || '<p>Chưa có chỗ nào.</p>'}` : ''}
  ${isHomestay ? '' : linkPart(customer, linkTarget(customer, false), 'khách', 'Khách xem đang tới bước nào, báo hỏng, giữ biên bản.')}</div>`;
}

/* ---- On the page of a home ---- */

const money = (millions) => `${String(millions).replace('.', ',')} triệu`;
export function homeDealCard(home) {
  const isHomestay = home.line === 'HS';
  if (home.step < 4) return '';
  const isMyHome = home.agent === CURRENT_AGENT;
  const kept = deals.readClosedDays(home).filter(([, to]) => to >= todayText());
  const reports = isHomestay ? deals.readReports(home) : [];
  const owner = book.customersOfHome(home.id).find((customer) => customer.line === 'HS' && hasDeposit(customer));
  const open = isHomestay && isMyHome && owner ? book.running.openMonths(home, owner, todayText()) : [];
  return `<div id="home-deal" class="card visit-card"><h2>${isHomestay ? 'Chủ homestay đang thấy gì' : 'Chủ nhà đang thấy gì'}</h2>${
    isHomestay
      ? `${open.length ? `<p class="deal-task">${open.map(book.running.openMonthWords).join('<br>')}</p>` : ''}${line('Ngày chủ nhà giữ', kept.map(([from, to]) => `${shortDay(from)} tới ${shortDay(to)}`).join(', ') || 'Không có')}
  ${reports.map((report) => `<button class="deal-step" ${isMyHome ? `data-visit="editReport" data-month="${report.month}"` : 'disabled'}><span><b>Tháng ${+report.month.slice(5)}/${report.month.slice(0, 4)}</b><small>${report.nights} đêm · thu ${money(report.income)} · chi ${money(report.costs)}</small></span><em class="${report.paidOn ? 'done' : 'working'}">${report.paidOn ? 'Đã chuyển tiền' : 'Chưa chuyển'}</em></button>`).join('') || '<p>Chưa có báo cáo tháng nào.</p>'}
  ${isMyHome ? press('editReport', `${icon('plus', 20)}Ghi báo cáo tháng`, 'y') : ''}`
      : '<p>Các bước sau khi cọc, và chỗ hỏng nếu là nhà cho thuê.</p>'
  }${linkPart(home, linkTarget(home, true), 'chủ nhà', isHomestay ? 'Chủ nhà xem báo cáo tháng, tự giữ ngày về ở.' : 'Chủ nhà xem đang tới bước nào.')}</div>`;
}

/* ---- Sheets ---- */

const field = (name, label, attributes) =>
  `<label class="lbl" for="visit-${name}">${label}</label><input class="inp" id="visit-${name}" data-visit-field="${name}" value="${escapeHtml(state.visitForm[name])}" ${attributes}>`;
const pills = (name, options) =>
  `<div class="pills" role="group">${Object.entries(options)
    .map(
      ([value, text]) =>
        `<button data-visit="choose" data-name="${name}" data-value="${value}" aria-pressed="${state.visitForm[name] === value}" class="${state.visitForm[name] === value ? 'on' : ''}">${text}</button>`,
    )
    .join('')}</div>`;
const save = (action) => press(action, 'Lưu, họ thấy ngay', 'y');
const customerOfForm = () => book.findCustomer(state.visitForm.customerId);

/** [title, content] of each sheet. */
export const DEAL_SHEETS = {
  step() {
    const form = state.visitForm;
    const { skipped, ...needed } = deals.DEAL_STATES;
    return [
      deals.DEAL_STEPS[customerOfForm().line][form.step],
      `<div class="lbl">Tới đâu rồi?</div>${pills('dealState', deals.canSkip(form.step) ? { ...needed, skipped } : needed)}
      ${form.dealState === 'skipped' ? '' : `<div class="lbl">Ai đang lo?</div>${pills('who', deals.DEAL_WHO)}${field('day', form.dealState === 'done' ? 'Xong ngày nào' : 'Dự kiến ngày nào', 'type="date" max="2099-12-31"')}`}${save('saveStep')}`,
    ];
  },
  handover: () => [
    'Biên bản nhận nhà',
    `<p>Ghi cùng khách ngay tại nhà. Khách xem lại rồi bấm xác nhận trên màn của họ.</p>
    ${field('power', 'Số điện', 'inputmode="numeric" maxlength="20" placeholder="Ví dụ: 1204"')}${field('water', 'Số nước', 'inputmode="numeric" maxlength="20" placeholder="Ví dụ: 86"')}
    ${field('keys', 'Chìa khóa, thẻ', 'maxlength="60" placeholder="Ví dụ: 3 chìa, 1 điều khiển cổng"')}${field('furniture', 'Đồ để lại', 'maxlength="140" placeholder="Ví dụ: 2 máy lạnh, tủ bếp"')}
    ${field('flaws', 'Chỗ xước, hỏng có sẵn', 'maxlength="140" placeholder="Ví dụ: vết xước cửa phòng ngủ"')}${save('saveHandover')}`,
  ],
  lease: () => [
    'Hết hạn thuê',
    `<p>Trước đó 90 ngày, khách được hỏi ở tiếp hay trả nhà.</p>${field('day', 'Ngày hết hạn', 'type="date" max="2099-12-31"')}${save('saveLease')}`,
  ],
  report: () => [
    'Báo cáo tháng',
    `${field('month', 'Tháng', 'type="month" max="2099-12"')}${field('nights', 'Số đêm có khách', 'inputmode="numeric" maxlength="2" placeholder="18"')}
    ${field('income', 'Tiền thu (triệu)', 'inputmode="decimal" maxlength="9" placeholder="14,2"')}${field('costs', 'Tiền chi (triệu)', 'inputmode="decimal" maxlength="9" placeholder="3,15"')}
    ${field('paidOn', 'Đã chuyển tiền ngày (để trống nếu chưa)', 'type="date" max="2099-12-31"')}${save('saveReport')}`,
  ],
};

/* ---- Presses ---- */

const HANDOVER_NAMES = { power: 'Số điện', water: 'Số nước', keys: 'Chìa khóa', furniture: 'Đồ để lại', flaws: 'Chỗ hỏng có sẵn' };
const PAID_MONTH = 'Tháng này đã chuyển tiền cho chủ nhà nên không sửa được. Ghi nhầm thì nhờ chủ công ty mở lại.';
const isDay = (day) => /^20\d\d-\d\d-\d\d$/.test(day);

const openForm = (form) => {
  state.visitForm = form;
  render();
};
const close = (message) => {
  state.visitForm = null;
  toast(message);
};
/** The customer of the open sheet, as long as this agent still looks after them. */
function checkedCustomer() {
  const customer = customerOfForm();
  if (customer && isMine(customer) && hasDeposit(customer)) return customer;
  close('Khách này vừa được giao cho người khác.');
  return null;
}
const tell = (customer, text) => {
  customer.hist.push({ date: book.TODAY, who: CURRENT_AGENT, channel: 'Tự động', said: '', mood: 0, signals: [], note: text });
  addToFeed(`${CURRENT_AGENT} cập nhật ${customer.name}: ${text}`, `Sale ${CURRENT_AGENT}`);
};

export const DEAL_ACTIONS = {
  editStep({ step: id }) {
    const customer = currentCustomer();
    const step = deals.readDeal(customer).find((item) => item.id === id);
    openForm({ kind: 'step', customerId: customer.id, step: id, dealState: step.state, day: step.day, who: step.who });
  },
  saveStep() {
    const form = state.visitForm;
    const customer = checkedCustomer();
    if (!customer) return;
    if (form.day && !isDay(form.day)) return toast('Ngày chưa đúng. Chọn lại nhé.');
    const isDone = form.dealState === 'done';
    if (isDone && form.day > todayText()) return toast('Xong rồi thì ngày không thể ở phía trước.');
    const isSkipped = form.dealState === 'skipped';
    const next = { state: form.dealState, day: isSkipped ? '' : form.day || (isDone ? todayText() : ''), who: isSkipped ? '' : form.who };
    const steps = deals.readDeal(customer).map((step) => (step.id === form.step ? { ...step, ...next } : step));
    const written = deals.writeDeal(steps);
    if (written === String(customer.dealSteps ?? '')) return close('Chưa có gì đổi.');
    customer.dealSteps = written;
    tell(customer, `${deals.DEAL_STEPS[customer.line][form.step]}: ${deals.DEAL_STATES[form.dealState].toLowerCase()}`);
    close(
      isDone && form.step === 'keys' && customer.line !== 'HS'
        ? 'Đã lưu. Giờ ghi biên bản nhận nhà để khách xác nhận.'
        : 'Đã lưu. Khách và chủ nhà thấy ngay.',
    );
  },
  editHandover() {
    const customer = currentCustomer();
    const saved = Object.fromEntries(
      String(customer.handover ?? '')
        .split('\n')
        .map((text) => [text.split(': ')[0], text.split(': ').slice(1).join(': ')]),
    );
    openForm({
      kind: 'handover',
      customerId: customer.id,
      ...Object.fromEntries(Object.entries(HANDOVER_NAMES).map(([name, label]) => [name, saved[label] ?? ''])),
    });
  },
  saveHandover() {
    const form = state.visitForm;
    const customer = checkedCustomer();
    if (!customer) return;
    const written = Object.entries(HANDOVER_NAMES)
      .filter(([name]) => form[name].trim())
      .map(([name, label]) => `${label}: ${form[name].trim().replace(/\s+/g, ' ')}`)
      .join('\n');
    if (!written) return toast('Ghi ít nhất một dòng nhé.');
    if (written === customer.handover) return close('Chưa có gì đổi.');
    Object.assign(customer, { handover: written, handoverSeenOn: '' });
    tell(customer, 'Ghi biên bản nhận nhà');
    close('Đã lưu. Khách mở link là thấy, rồi bấm xác nhận.');
  },
  editLease: () => openForm({ kind: 'lease', customerId: currentCustomer().id, day: currentCustomer().leaseEnd ?? '' }),
  saveLease() {
    const { day } = state.visitForm;
    const customer = checkedCustomer();
    if (!customer) return;
    if (!isDay(day)) return toast('Chọn ngày hết hạn thuê nhé.');
    if (day === customer.leaseEnd) return close('Chưa có gì đổi.');
    Object.assign(customer, { leaseEnd: day, leaseWish: '' });
    tell(customer, `Hợp đồng thuê hết ngày ${shortDay(day)}/${day.slice(0, 4)}`);
    close('Đã lưu. Gần hết hạn sổ sẽ nhắc bạn.');
  },
  moveRepair({ repair: id, next }) {
    const customer = currentCustomer();
    if (!isMine(customer)) return;
    const repairs = deals.readRepairs(customer);
    const repair = repairs.find((item) => item.id === id);
    if (!repair) return toast('Chỗ này vừa đổi. Xem lại nhé.');
    Object.assign(repair, { state: next, doneOn: next === 'done' ? todayText() : '' });
    customer.repairs = deals.writeRepairs(repairs);
    tell(customer, `${PLACES[repair.place]}: ${REPAIR_STATES[next].toLowerCase()}`);
    toast('Đã lưu. Khách thấy ngay.');
  },
  editReport({ month = '' }) {
    const home = book.findHome(state.homeId);
    const saved = deals.readReports(home).find((report) => report.month === month);
    if (saved?.paidOn) return toast(PAID_MONTH);
    const text = (number) => (saved ? String(number).replace('.', ',') : '');
    openForm({
      kind: 'report',
      homeId: home.id,
      month,
      nights: text(saved?.nights),
      income: text(saved?.income),
      costs: text(saved?.costs),
      paidOn: saved?.paidOn ?? '',
    });
  },
  saveReport() {
    const form = state.visitForm;
    const home = book.findHome(form.homeId);
    if (home.agent !== CURRENT_AGENT) return close('Căn này vừa được giao cho người khác.');
    const number = (text) => (/^\d{1,5}([.,]\d{1,3})?$/.test(text.trim()) ? +text.trim().replace(',', '.') : NaN);
    const [nights, income, costs] = [number(form.nights), number(form.income), number(form.costs)];
    if (!/^20\d\d-\d\d$/.test(form.month)) return toast('Chọn tháng nhé.');
    if (form.month >= todayText().slice(0, 7)) return toast('Hết tháng rồi hãy ghi báo cáo.');
    const longest = new Date(+form.month.slice(0, 4), +form.month.slice(5), 0).getDate();
    if (!Number.isInteger(nights) || nights > longest) return toast(`Số đêm từ 0 đến ${longest}.`);
    if (Number.isNaN(income) || Number.isNaN(costs)) return toast('Ghi tiền bằng triệu, ví dụ 14,2.');
    if (form.paidOn && !isDay(form.paidOn)) return toast('Ngày chuyển tiền chưa đúng.');
    if (form.paidOn > todayText()) return toast('Ngày chuyển tiền chưa tới. Chuyển xong rồi hãy ghi.');
    const reports = deals.readReports(home);
    const saved = reports.find(({ month }) => month === form.month);
    if (saved?.paidOn) return close(PAID_MONTH);
    const words = deals.reportWords({ month: form.month, nights, income, costs, paidOn: form.paidOn });
    if (saved && deals.reportWords(saved) === words) return close('Chưa có gì đổi.');
    const others = reports.filter(({ month }) => month !== form.month);
    home.monthlyReports = deals.writeReports([...others, { month: form.month, nights, income, costs, paidOn: form.paidOn }]);
    home.history.push({
      date: book.TODAY,
      who: CURRENT_AGENT,
      text: words,
    });
    addToFeed(`${CURRENT_AGENT} ghi báo cáo tháng của ${home.name}`, `Sale ${CURRENT_AGENT}`);
    close('Đã lưu. Chủ nhà mở link là thấy.');
  },
};
