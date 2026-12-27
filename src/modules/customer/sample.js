/* Sample of the screens a customer opens from a link. Nothing is sent or saved.
   Testers can open one case directly: #renter or #buyer-after (after the visit). */
import { downloadCalendar, shareVisit } from './calendar.js';
import { createFrame, element, focusOn } from './app-frame.js';
import { stageOf } from './guide-words.js';
import { HOME_BOOK_REPLIES, newHomeBook, pressHomeBook, typeHomeBook, typedDetails } from './after-deposit.js';
import { newQuestion } from './questions.js';
import { isExtra, moveSun, newExtras, pressExtra } from './extras.js';
import { TOP_PHOTOS, describeCard, describeTabs, drawScreen, greet, guidesOf } from './linked-screens.js';
import { moveLoanSlider, toggle } from './parts.js';
import { SAMPLE_VIEWS, pressSample } from './sample-views.js';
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
  guideSteps: [],
  guideStage: '',
  isJourneyOpen: false,
  reply: '',
  ...newExtras(),
  ...newHomeBook(),
  ...newQuestion(),
  asking: '',
  offerPrice: null,
});
const state = { type: 'buyer', moment: 'before', isAfterVisit: false, view: null, textSize: 18, ...newVisitState() };
const TYPE_NAMES = {
  ...Object.fromEntries(Object.entries(CUSTOMER_TYPES).map(([type, { name }]) => [type, name])),
  homestay: 'Chủ homestay',
};
const MOMENTS = { before: 'Trước ngày xem', after: 'Sau khi xem nhà', deposit: 'Đã đặt cọc', moved: 'Đã nhận nhà' };
const momentsOf = (type) =>
  Object.keys(MOMENTS).filter((moment) =>
    ['before', 'after'].includes(moment) ? ['buyer', 'renter'].includes(type) : SAMPLE_VIEWS[type]?.[moment],
  );
/** From the deposit on the sample uses the screens of a real link, with an invented view. */
const startAt = (type, moment) =>
  Object.assign(state, newVisitState(), { type, moment, isAfterVisit: moment === 'after', view: SAMPLE_VIEWS[type]?.[moment] ?? null });

const describeView = (view) => ({
  greeting: greet(view),
  topPhoto: TOP_PHOTOS[view.role],
  tabs: describeTabs(view),
  isFirstTab: state.tab === 'visit',
  screen: drawScreen(state, view),
  guides: guidesOf(view),
});
const frame = createFrame(app, state, () => {
  if (state.view) return describeView(state.view);
  const customer = CUSTOMER_TYPES[state.type];
  return {
    ...customer,
    topPhoto: customer.topPhoto(state),
    isFirstTab: state.tab === 'visit',
    screen: customer[state.tab](state),
    guides: GUIDES,
  };
});

const { showApp, showReply, clearReply, handleFramePress, bringIntoView } = frame;
const welcome = () => frame.welcome(state.type === 'homeOwner' ? 'owner' : stageOf(state.view));

function readAddress() {
  const [type, moment] = location.hash.slice(1).split('-');
  if (!TYPE_NAMES[type]) return;
  startAt(type, momentsOf(type).includes(moment) ? moment : 'before');
}

const choice = (group, value, text, isChosen) =>
  `<button id="${group}-${value}" data-${group}="${value}" aria-pressed="${isChosen}">${text}</button>`;

function showSamplePanel() {
  element('current-type').textContent = TYPE_NAMES[state.type].toLowerCase();
  element('customer-types').innerHTML = Object.entries(TYPE_NAMES)
    .map(([type, name]) => choice('type', type, name, type === state.type))
    .join('');
  element('moments').hidden = !momentsOf(state.type).length;
  element('moments').innerHTML = momentsOf(state.type)
    .map((moment) => choice('moment', moment, MOMENTS[moment], moment === state.moment))
    .join('');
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
  if (type) startAt(type, 'before');
  if (moment) startAt(state.type, moment);
  if (type || moment) history.replaceState(null, '', `#${state.type}${state.moment === 'before' ? '' : `-${state.moment}`}`);
  showSamplePanel();
  showApp();
  focusOn(button.id);
  if (type || moment) welcome();
});

/** A press on one of the screens after the deposit. Returns false when it belongs to the parts every sample shares. */
function pressView(button) {
  const { action, ask, open } = button.dataset;
  if (open) state.open.add(open);
  if (pressHomeBook(button, state, 'sample')) showApp({ keepScroll: true });
  else if (action) {
    const { view, error } = pressSample(state.view, action, { ...button.dataset, ...typedDetails(action, state) });
    if (view) Object.assign(state, { view, asking: '' }, action === 'reportRepair' || action === 'closeDays' ? newHomeBook() : {});
    showReply(error ?? HOME_BOOK_REPLIES[action] ?? 'Bản thật sẽ gửi cho công ty.', { isProblem: Boolean(error) });
  } else if (ask) {
    state.asking = state.asking === ask ? '' : ask;
    showApp({ keepScroll: true });
  } else return false;
  focusOn(button.id);
  return true;
}

app.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { choose: answerId, expand, time, free, match, matchTime, offer, reply } = button.dataset;
  clearReply();
  if (handleFramePress(button.dataset)) return;
  if (state.view && pressView(button)) return;
  if (isExtra(button)) {
    const findPhoto = () => app.querySelector('#gallery img')?.src ?? '';
    pressExtra(button, {
      state,
      frame,
      focusOn,
      getCard: () => (state.view ? describeCard(state.view) : SAMPLE_CARDS[state.type]),
      findPhoto,
    });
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

app.addEventListener('input', (event) => typeHomeBook(event, state) || moveSun(event, state) || moveLoanSlider(event, state.loan));

addEventListener('hashchange', () => {
  readAddress();
  showSamplePanel();
  showApp();
  welcome();
});

element('sample-bar').hidden = false;
element('sample-panel').open = matchMedia('(min-width: 900px)').matches;
readAddress();
showSamplePanel();
showApp();
welcome();
