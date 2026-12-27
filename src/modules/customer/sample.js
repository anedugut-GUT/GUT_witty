/* Sample of the screens a customer opens from a link. Nothing is sent or saved.
   Testers can open one case directly: #renter or #buyer-after (after the visit). */
import { downloadCalendar, shareVisit } from './calendar.js';
import { createFrame, element, focusOn } from './app-frame.js';
import { isExtra, moveSun, newExtras, pressExtra } from './extras.js';
import { moveLoanSlider, toggle } from './parts.js';
import { readOffer } from './rules.js';
import { ANSWER_GROUPS, CUSTOMER_TYPES, SAMPLE_CARDS, GUIDES, HOME_PRICE, VISITS } from './screens.js';

const TEXT_SIZES = { 18: 'Vừa', 21: 'Lớn', 24: 'Rất lớn' };
const app = element('app');

const newVisitState = () => ({
  tab: 'visit',
  chosen: new Set(),
  open: new Set(),
  visitTime: 0,
  freeTimes: new Set([0, 2]),
  loan: { own: 1500, years: 20, rate: 9 },
  offer: { step: 'edit', text: '', millions: 0, hasError: false },
  matchTimes: new Map(),
  guideStep: -1,
  isJourneyOpen: false,
  reply: '',
  ...newExtras(),
});
const state = { type: 'buyer', isAfterVisit: false, textSize: 18, ...newVisitState() };
const frame = createFrame(app, state, () => {
  const customer = CUSTOMER_TYPES[state.type];
  return {
    ...customer,
    topPhoto: customer.topPhoto(state),
    company: 'Nhà đất Đà Nẵng',
    isFirstTab: state.tab === 'visit',
    screen: customer[state.tab](state),
    guides: GUIDES,
  };
});

const { showApp, showReply, clearReply, handleFramePress, bringIntoView } = frame;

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

function chosenVisit() {
  const visit = VISITS[state.type];
  const [time, date, startsAt] = visit.times[state.visitTime];
  return { title: visit.title, place: visit.place, time, date, startsAt };
}

function choose(id, reply) {
  for (const other of ANSWER_GROUPS.find((group) => group.includes(id)) ?? []) state.chosen.delete(other);
  state.chosen.add(id);
  showReply(reply);
}

/* Inside the first page this goes back to the choice of roles. Opened on its own, it goes to the first page. */
element('change-role').addEventListener('click', () => {
  if (window.parent !== window) window.parent.showLogin(true);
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
  const { choose: answerId, expand, time, free, match, matchTime, offer, reply } = button.dataset;
  clearReply();
  if (handleFramePress(button.dataset)) return;
  if (isExtra(button)) {
    const findPhoto = () => app.querySelector('#gallery img')?.src ?? '';
    pressExtra(button, { state, frame, focusOn, getCard: () => SAMPLE_CARDS[state.type], findPhoto });
    return;
  }
  if (answerId === 'send-offer') {
    state.offer.step = 'sent';
    showReply(reply);
    focusOn('withdraw-offer');
    return;
  } else if (offer) {
    state.offer = offer === 'edit' ? { ...state.offer, step: 'edit' } : newVisitState().offer;
    if (offer === 'withdraw') showReply('Đã rút lại mức giá.');
    else showApp({ keepScroll: true });
    focusOn('offer-text');
    return;
  } else if (match) {
    state.matchTimes.set(+match, +matchTime);
    state.open.delete(`match-${match}`);
    showReply(reply);
    focusOn(`match-${match}`);
    return;
  } else if (answerId) {
    choose(answerId, reply);
    if (answerId === 'cannot-come') {
      state.open.delete('other-time');
      showApp({ keepScroll: true });
      focusOn('other-time');
      return;
    }
  } else if ('undo' in button.dataset) {
    for (const answer of ANSWER_GROUPS.find((group) => group.includes(button.dataset.undo))) state.chosen.delete(answer);
    showApp({ keepScroll: true });
    focusOn(button.dataset.undo);
    return;
  } else if ('calendar' in button.dataset) {
    showReply(downloadCalendar(chosenVisit()));
  } else if ('family' in button.dataset) {
    shareVisit(chosenVisit()).then((reply) => reply && showReply(reply));
    return;
  } else if (time) {
    state.visitTime = +time;
    state.open.delete('other-time');
    const isInvitation = VISITS[state.type].isHomeOwner && state.visitTime > 0;
    choose(isInvitation ? 'invite' : 'accept', reply);
    focusOn(element('directions') ? 'directions' : 'other-time');
    return;
  } else if (expand) {
    toggle(state.open, expand);
    showApp({ keepScroll: true });
    if (state.open.has(expand)) bringIntoView(expand);
  } else if (free) {
    toggle(state.freeTimes, +free);
    showReply(state.freeTimes.size ? 'Đã lưu giờ mở cửa. Khách thấy ngay.' : 'Đã tắt hết giờ. Khách chưa đặt được giờ nào.');
  } else if ('journey' in button.dataset) {
    state.isJourneyOpen = !state.isJourneyOpen;
    showApp({ keepScroll: true });
  }
  focusOn(button.id);
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = event.target.elements.offer.value;
  const millions = readOffer(text, HOME_PRICE);
  state.offer = { step: millions ? 'review' : 'edit', text, millions, hasError: !millions };
  showApp({ keepScroll: true });
  bringIntoView('price-offer');
  focusOn(millions ? 'send-offer' : 'offer-text');
});

app.addEventListener('input', (event) => moveSun(event, state) || moveLoanSlider(event, state.loan));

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
