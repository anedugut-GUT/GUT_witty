/* Presses on the two sheets and cards about viewings, papers and offers. */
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

/** Returns false when there was a time that could not be added. */
function addTime() {
  const form = state.visitForm;
  const moment = form.newTime.slice(0, 16);
  if (!moment || visits.isPast(moment)) {
    toast(moment ? 'Giờ này đã qua. Chọn giờ khác nhé.' : 'Chọn ngày và giờ trước nhé.');
    return false;
  }
  form.removed = form.removed.filter((other) => other !== moment);
  if (!form.added.includes(moment)) form.added.push(moment);
  form.newTime = '';
  return true;
}

function saveHome() {
  const form = state.visitForm;
  if (form.newTime && !addTime()) return; // a time that was typed but not added yet still counts
  const home = book.findHome(form.homeId);
  const today = visits.dayText(book.TODAY);
  if (Object.values(DAY_OF).some((name) => form[name] > today)) {
    toast('Ngày kiểm giấy không thể sau hôm nay.');
    return;
  }
  const changed = HOME_FORM_FIELDS.filter((name) => form[name].trim() !== form.before[name]);
  for (const name of changed) home[name] = form[name].trim();
  if (form.added.length || form.removed.length) visits.changeOpenTimes(home, form.added, form.removed);
  const words = [
    ...changed.map((name) => NAMES[name]).filter(Boolean),
    ...(form.added.length || form.removed.length ? ['giờ mở cửa'] : []),
  ];
  if (!changed.length && !words.length) return close('Chưa có gì đổi.');
  home.history.push({ date: book.TODAY, who: CURRENT_AGENT, text: `Cập nhật ${words.join(', ') || 'ngày kiểm giấy'} cho khách xem` });
  addToFeed(`${CURRENT_AGENT} cập nhật căn ${home.name}`, `Sale ${CURRENT_AGENT}`);
  close('Đã lưu. Khách mở link là thấy ngay.');
}

function saveViewing() {
  const { customerId } = state.visitForm;
  const at = state.visitForm.at.slice(0, 16);
  const customer = book.findCustomer(customerId);
  const home = book.findHome(customer.homeId);
  if (!at || visits.isPast(at)) return toast(at ? 'Giờ này đã qua. Chọn giờ khác nhé.' : 'Chọn một giờ trước nhé.');
  const visitor = visits.visitorAt(home, at);
  if (visitor && visitor !== customer) return toast(`${visitor.name} đã hẹn giờ này rồi. Chọn giờ khác nhé.`);
  if (at === customer.viewingAt && visits.hasViewing(customer)) return close('Vẫn là giờ cũ, không đổi gì.');
  visits.setViewing(customer, at, CURRENT_AGENT);
  addToFeed(`${CURRENT_AGENT} hẹn ${customer.name} xem nhà ${visits.formatMoment(at)}`, `Sale ${CURRENT_AGENT}`);
  close('Đã lưu. Khách bấm nhận trên màn của họ.');
}

function answer(customer, offerState, reply = '') {
  visits.answerOffer(customer, offerState, reply, CURRENT_AGENT);
  addToFeed(`${CURRENT_AGENT} ghi chủ nhà trả lời mức giá của ${customer.name}`, `Sale ${CURRENT_AGENT}`);
  close('Đã lưu. Khách thấy câu trả lời ngay.');
}

function saveCounter() {
  const customer = book.findCustomer(state.visitForm.customerId);
  const reply = Math.round(book.parsePrice(state.visitForm.reply, customer.line) * 1000) / 1000;
  const offered = +customer.offerPrice;
  if (!(reply > 0) || reply > offered * 3 || reply < offered / 3) return toast('Chưa đọc được mức này. Ghi số, ví dụ 3,35.');
  answer(customer, 'countered', reply);
}

function askSure(offerState) {
  state.visitForm = { kind: 'sure', customerId: currentCustomer().id, answer: offerState };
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
    form.added = form.added.filter((moment) => moment !== at);
    form.removed.push(at);
    render();
  },
  choose({ name, value }) {
    const form = state.visitForm;
    form[name] = value;
    // The day of the check goes with the state: today for a new result, none while nothing is known.
    if (DAY_OF[name]) form[DAY_OF[name]] = NOT_CHECKED.includes(value) ? '' : visits.dayText(book.TODAY);
    render();
  },
  editViewing() {
    const customer = currentCustomer();
    state.visitForm = { kind: 'viewing', customerId: customer.id, at: visits.isPast(customer.viewingAt || '') ? '' : customer.viewingAt };
    render();
  },
  counterOffer() {
    state.visitForm = { kind: 'counter', customerId: currentCustomer().id, reply: '' };
    render();
  },
  acceptOffer: () => askSure('accepted'),
  refuseOffer: () => askSure('refused'),
  saveAnswer: () => answer(book.findCustomer(state.visitForm.customerId), state.visitForm.answer),
};

export const pressVisit = (data) => ACTIONS[data.visit](data);
