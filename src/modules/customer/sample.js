/* Sample of the screens a customer opens from a link. Nothing is sent or saved.
   Testers can open one case directly: #renter or #buyer-after (after the visit). */
import { createFrame, element, focusOn } from './app-frame.js';
import { loanFieldText, loanResult } from './parts.js';
import { ANSWER_GROUPS, CUSTOMER_TYPES, GUIDES } from './screens.js';

const TEXT_SIZES = { 18: 'Vừa', 21: 'Lớn', 24: 'Rất lớn' };
const app = element('app');

const newVisitState = () => ({
  tab: 'visit',
  chosen: new Set(),
  open: new Set(),
  visitTime: 0,
  freeTimes: new Set([0, 2]),
  loan: { own: 1500, years: 20, rate: 9 },
  guideStep: -1,
  isJourneyOpen: false,
  reply: '',
});
const state = { type: 'buyer', isAfterVisit: false, textSize: 18, company: 'Nhà đất Đà Nẵng', ...newVisitState() };
const { showApp, showReply, clearReply, handleFramePress } = createFrame(app, state, () => {
  const customer = CUSTOMER_TYPES[state.type];
  return {
    ...customer,
    topPhoto: customer.topPhoto(state),
    isFirstTab: state.tab === 'visit',
    screen: customer[state.tab](state),
    guides: GUIDES,
  };
});

function readAddress() {
  const [type, moment] = location.hash.slice(1).split('-');
  if (!CUSTOMER_TYPES[type]) return;
  Object.assign(state, newVisitState(), { type, isAfterVisit: moment === 'after' && type !== 'homeOwner' });
}

const choice = (group, value, text, isChosen) =>
  `<button id="${group}-${value}" data-${group}="${value}" aria-pressed="${isChosen}">${text}</button>`;

function showSamplePanel() {
  element('current-type').textContent = CUSTOMER_TYPES[state.type].name.toLowerCase();
  element('customer-types').innerHTML = Object.entries(CUSTOMER_TYPES)
    .map(([type, customer]) => choice('type', type, customer.name, type === state.type))
    .join('');
  element('moments').hidden = state.type === 'homeOwner';
  element('moments').innerHTML =
    choice('moment', 'before', 'Trước ngày xem', !state.isAfterVisit) + choice('moment', 'after', 'Sau khi xem nhà', state.isAfterVisit);
  element('text-sizes').innerHTML = Object.entries(TEXT_SIZES)
    .map(([size, name]) => choice('size', size, `Chữ ${name.toLowerCase()}`, +size === state.textSize))
    .join('');
}

const toggle = (set, value) => (set.has(value) ? set.delete(value) : set.add(value));

function choose(id, reply) {
  for (const other of ANSWER_GROUPS.find((group) => group.includes(id)) ?? []) state.chosen.delete(other);
  state.chosen.add(id);
  showReply(reply);
}

/* Inside the first page this goes back to the choice of roles. Opened on its own, it goes to the first page. */
element('change-role').addEventListener('click', () => {
  if (window.parent !== window) window.parent.showLogin();
  else location.assign('/');
});

element('sample-panel').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { type, moment, size } = button.dataset;
  if (size) state.textSize = +size;
  if (type) Object.assign(state, newVisitState(), { type, isAfterVisit: false });
  if (moment) Object.assign(state, newVisitState(), { isAfterVisit: moment === 'after' });
  if (type || moment) history.replaceState(null, '', `#${state.type}${state.isAfterVisit ? '-after' : ''}`);
  showSamplePanel();
  showApp();
  focusOn(button.id);
});

app.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { choose: answerId, expand, time, free, reply } = button.dataset;
  clearReply();
  if (handleFramePress(button.dataset)) return;
  if (answerId) {
    choose(answerId, reply);
  } else if (time) {
    state.visitTime = +time;
    state.open.delete('other-time');
    choose('accept', reply);
    focusOn('directions');
    return;
  } else if (expand) {
    toggle(state.open, expand);
    showApp({ keepScroll: true });
  } else if (free) {
    toggle(state.freeTimes, +free);
    showReply('Đã lưu giờ mở cửa. Khách thấy ngay.');
  } else if ('journey' in button.dataset) {
    state.isJourneyOpen = !state.isJourneyOpen;
    showApp({ keepScroll: true });
  }
  focusOn(button.id);
});

/* The slider keeps its place while it is dragged, so only the numbers change. */
app.addEventListener('input', (event) => {
  const field = event.target.dataset.loan;
  if (!field) return;
  state.loan[field] = +event.target.value;
  element(`loan-${field}-text`).textContent = loanFieldText(field, state.loan[field]);
  element('loan-result').innerHTML = loanResult(+element('loan').dataset.price, state.loan);
});

addEventListener('hashchange', () => {
  readAddress();
  showSamplePanel();
  showApp();
});

element('sample-bar').hidden = false;
element('sample-panel').open = matchMedia('(min-width: 900px)').matches;
readAddress();
showSamplePanel();
showApp();
