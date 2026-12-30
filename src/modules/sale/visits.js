/* Presses on the two sheets and cards about viewings, papers and offers. */
import { DEAL_ACTIONS } from './after-deposit.js';
import { readPrice, readSavedPrice } from '../../shared/price.js';
import { askForPrice } from './price-approval.js';
import { book, CURRENT_AGENT, currentCustomer, state } from './state.js';
import { addToFeed, render, toast } from './view.js';

const { visits } = book;
const HOME_FORM_FIELDS = [
  'meetingPlace',
  'monthlyCosts',
  'planningStatus',
  'planningCheckedOn',
  'papersSeen',
  'papersCheckedOn',
  'mortgage',
  'mortgageCheckedOn',
];
const DAY_OF = { planningStatus: 'planningCheckedOn', papersSeen: 'papersCheckedOn', mortgage: 'mortgageCheckedOn' };
const NAMES = {
  meetingPlace: 'chỗ gặp',
  monthlyCosts: 'chi phí',
  planningStatus: 'quy hoạch',
  papersSeen: 'sổ hồng',
  mortgage: 'thế chấp',
};
const NOT_CHECKED = ['Chưa', 'Chưa hỏi', 'Chưa rõ', 'Đang chờ kết quả'];

const LAST_YEAR = 2100; // a slip such as 20277 is caught here, with the sheet still open
const isDay = (day) => /^20\d\d-\d\d-\d\d$/.test(day);
const isMoment = (moment) => isDay(moment.slice(0, 10)) && +moment.slice(0, 4) < LAST_YEAR;

const close = (message) => {
  state.visitForm = null;
  toast(message);
};

function openHomeForm() {
  const home = book.findHome(state.homeId);
  const before = Object.fromEntries(HOME_FORM_FIELDS.map((name) => [name, String(home[name] ?? '')]));
  state.visitForm = { kind: 'home', homeId: home.id, ...before, before, newTime: '', added: [], removed: [] };
  render();
}

/** A sheet about a customer. It remembers what the agent saw, because the customer can press something meanwhile. */
function openCustomerForm(kind, more) {
  const customer = currentCustomer();
  state.visitForm = { kind, customerId: customer.id, seen: visits.visitKey(customer), ...more };
  render();
}

/** The customer of the open sheet, or null when something changed since. The sheet then closes, so the agent looks again. */
function sameCustomer() {
  const { customerId, seen } = state.visitForm;
  const customer = book.findCustomer(customerId);
  if (customer && customer.carer !== CURRENT_AGENT) close('Khách này vừa được giao cho người khác.');
  else if (!customer || visits.visitKey(customer) !== seen) close('Khách hoặc chủ nhà vừa bấm trên màn của họ. Xem lại rồi làm lại nhé.');
  else if (!visits.isOnOffer(book.findHome(customer.homeId), customer)) close('Căn này chưa nhận khách, hoặc đã có người cọc.');
  else return customer;
  return null;
}

/** Returns false when there was a time that could not be added. */
function addTime() {
  const form = state.visitForm;
  const moment = form.newTime.slice(0, 16);
  if (!isMoment(moment) || visits.isPast(moment)) {
    toast(isMoment(moment) ? 'Giờ này đã qua. Chọn giờ khác nhé.' : 'Chọn ngày và giờ trước nhé.');
    return false;
  }
  form.removed = form.removed.filter((other) => other !== moment);
  const isOpen = visits.openTimesOf(book.findHome(form.homeId)).includes(moment);
  if (!isOpen && !form.added.includes(moment)) form.added.push(moment);
  form.newTime = '';
  return true;
}

function saveHome() {
  const form = state.visitForm;
  if (form.newTime && !addTime()) return; // a time that was typed but not added yet still counts
  const home = book.findHome(form.homeId);
  const today = visits.dayText(book.TODAY);
  const isWrongDay = (name) => form[name] !== form.before[name] && form[name] && (!isDay(form[name]) || form[name] > today);
  if (Object.values(DAY_OF).some(isWrongDay)) {
    toast('Ngày kiểm giấy chưa đúng. Chọn hôm nay hoặc một ngày trước đó.');
    return;
  }
  if (home.agent !== CURRENT_AGENT) return close('Căn này vừa được giao cho người khác.');
  const booked = form.removed.find((moment) => visits.visitorAt(home, moment));
  if (booked) {
    form.removed = form.removed.filter((moment) => moment !== booked);
    toast(`${visits.visitorAt(home, booked).name} vừa hẹn ${visits.formatMoment(booked)}. Đổi giờ với khách trước rồi mới đóng.`);
    return render();
  }
  const changed = HOME_FORM_FIELDS.filter((name) => form[name].trim() !== form.before[name]);
  const newer = changed.filter((name) => String(home[name] ?? '') !== form.before[name] && String(home[name] ?? '') !== form[name].trim());
  if (newer.length) {
    for (const name of newer) form[name] = form.before[name] = String(home[name] ?? '');
    toast('Có người vừa sửa căn này. Màn này đã theo bản mới, xem lại rồi lưu.');
    return render();
  }
  for (const name of changed) home[name] = form[name].trim();
  if (form.added.length || form.removed.length) visits.changeOpenTimes(home, form.added, form.removed);
  const words = [
    ...changed.filter((name) => NAMES[name]).map((name) => NAMES[name] + (DAY_OF[name] ? ` (${form[name]})` : '')),
    ...(form.added.length || form.removed.length ? ['giờ mở cửa'] : []),
  ];
  if (!changed.length && !words.length) return close('Chưa có gì đổi.');
  home.history.push({ date: book.TODAY, who: CURRENT_AGENT, text: `Cập nhật ${words.join(', ') || 'ngày kiểm giấy'} cho khách xem` });
  addToFeed(`${CURRENT_AGENT} cập nhật căn ${home.name}`, `Sale ${CURRENT_AGENT}`);
  close('Đã lưu. Khách mở link là thấy ngay.');
}

/** Planning is the only paper open, nobody wrote an answer yet, and this agent looks after the home: it can be written right here. */
export function needsPlanningAnswer(home) {
  const open = visits.openPapers(home);
  const isUnasked = ['', 'Chưa hỏi'].includes(home.planningStatus || '');
  return home.agent === CURRENT_AGENT && home.step >= 2 && isUnasked && open.length === 1 && open[0].name === 'Quy hoạch';
}

/** The agent asked the planning office and it is clear. Written with the day and the name, like on the sheet of the home. */
export function writePlanningClear(home) {
  if (!needsPlanningAnswer(home)) return;
  home.planningStatus = 'Không vướng';
  home.planningCheckedOn = visits.dayText(book.TODAY);
  home.history.push({ date: book.TODAY, who: CURRENT_AGENT, text: 'Cập nhật quy hoạch (Không vướng) cho khách xem' });
  addToFeed(`${CURRENT_AGENT} cập nhật căn ${home.name}`, `Sale ${CURRENT_AGENT}`);
}

function saveViewing() {
  const at = state.visitForm.at.slice(0, 16);
  if (!isMoment(at) || visits.isPast(at)) return toast(isMoment(at) ? 'Giờ này đã qua. Chọn giờ khác nhé.' : 'Chọn một giờ trước nhé.');
  const customer = sameCustomer();
  if (!customer) return;
  const visitor = visits.visitorAt(book.findHome(customer.homeId), at);
  if (visitor && visitor !== customer) return toast(`${visitor.name} đã hẹn giờ này rồi. Chọn giờ khác nhé.`);
  if (at === customer.viewingAt && visits.hasViewing(customer)) return close('Vẫn là giờ cũ, không đổi gì.');
  visits.setViewing(customer, at, CURRENT_AGENT);
  close('Đã lưu. Khách bấm nhận trên màn của họ.');
}

/** The price the customer would read as a yes: their own, or the one the home owner answers with. */
const priceOfAnswer = (customer, { answer, reply }) =>
  answer === 'countered' ? reply : readSavedPrice(customer.offerPrice, customer.line);

function saveAnswer() {
  const { answer, reply = '' } = state.visitForm;
  const customer = sameCustomer();
  if (!customer) return;
  if (answer !== 'refused') {
    const home = book.findHome(customer.homeId);
    const check = book.checkPrice(customer, home, priceOfAnswer(customer, state.visitForm));
    if (!check.ok) {
      if (!check.priceToApprove) return toast(`${check.text}. ${check.hint}`);
      const isSent = askForPrice(customer, home, check);
      return close(isSent ? 'Đã gửi chủ công ty duyệt. Khách chưa được báo gì.' : 'Đã gửi rồi, đang chờ chủ công ty duyệt.');
    }
  }
  visits.answerOffer(customer, answer, reply, CURRENT_AGENT);
  close('Đã lưu. Khách thấy câu trả lời ngay.');
}

function saveCounter() {
  const form = state.visitForm;
  const customer = book.findCustomer(form.customerId);
  const reply = readPrice(form.typed, customer?.line);
  if (!customer || !(reply > 0) || !visits.isLikelyPrice(book.findHome(customer.homeId), reply))
    return toast('Chưa đọc được, hoặc lệch quá nhiều so với giá đang chào. Ghi số, ví dụ 3,35.');
  if (reply <= +customer.offerPrice) return toast('Mức này không cao hơn mức khách trả. Bấm "Chủ nhà đồng ý" thì đúng hơn.');
  Object.assign(form, { kind: 'sure', answer: 'countered', reply });
  render();
}

const ACTIONS = {
  editHome: openHomeForm,
  saveHome,
  saveViewing,
  saveCounter,
  addTime: () => addTime() && render(),
  removeTime({ at }) {
    const form = state.visitForm;
    if (form.added.includes(at)) form.added = form.added.filter((moment) => moment !== at);
    else form.removed.push(at);
    render();
  },
  choose({ name, value }) {
    const form = state.visitForm;
    if (form[name] === value) return; // pressed again: the day of the check stays
    form[name] = value;
    // The day of the check goes with the state: today for a new result, none while nothing is known.
    if (DAY_OF[name]) form[DAY_OF[name]] = NOT_CHECKED.includes(value) ? '' : visits.dayText(book.TODAY);
    render();
  },
  editViewing() {
    const { viewingAt } = currentCustomer();
    openCustomerForm('viewing', { at: visits.isPast(viewingAt || '') ? '' : viewingAt });
  },
  counterOffer: () => openCustomerForm('counter', { typed: '' }),
  acceptOffer: () => openCustomerForm('sure', { answer: 'accepted' }),
  refuseOffer: () => openCustomerForm('sure', { answer: 'refused' }),
  saveAnswer,
};

export const pressVisit = (data) => (ACTIONS[data.visit] ?? DEAL_ACTIONS[data.visit])(data);
