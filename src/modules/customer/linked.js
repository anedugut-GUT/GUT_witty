/* Runs the screens for a real link: loads the view, sends each press, shows the new view that comes back. */
import { downloadCalendar, shareVisit } from './calendar.js';
import { createFrame, element, focusOn } from './app-frame.js';
import { formatDate, formatMoment, formatTime } from './moments.js';
import { openLink, readLinkCode, sendAction } from './link.js';
import { stageOf } from './guide-words.js';
import { HOME_BOOK_REPLIES, loadChecks, newHomeBook, pressHomeBook, typeHomeBook, typedDetails } from './after-deposit.js';
import { newQuestion } from './questions.js';
import { isExtra, moveSun, newExtras, pressExtra } from './extras.js';
import { loadPhotos, photoAddress } from './link-photos.js';
import { maxOwn, moveLoanSlider, toggle } from './parts.js';
import {
  BROKEN_SCREEN,
  MESSAGE_SCREENS,
  TOP_PHOTOS,
  describeCard,
  describeTabs,
  drawScreen,
  greet,
  guidesOf,
  listDecisions,
  offerStep,
} from './linked-screens.js';

const REFRESH_MILLISECONDS = 60_000;
const SHORTEST_REFRESH_GAP = 10_000;
const TEXT_SIZES = [18, 21, 24];
const TEXT_SIZE_NAMES = { 18: 'vừa', 21: 'lớn', 24: 'rất lớn' };
const TEXT_SIZE_KEY = 'customer-text-size';
const REPLIES = {
  bookViewing: 'Đã đặt giờ xem nhà.',
  cancelViewing: 'Đã hủy lịch xem.',
  sendOpinion: 'Đã lưu ý kiến của bạn.',
  sendOffer: 'Đã gửi chủ nhà. Trả lời sẽ hiện tại đây.',
  withdrawOffer: 'Đã rút lại mức giá.',
  acceptReply: 'Đã báo chủ nhà là bạn đồng ý.',
  chooseHome: 'Đã chuyển sang căn này.',
  openTime: 'Đã mở giờ. Khách thấy ngay.',
  closeTime: 'Đã đóng giờ.',
  answerOffer: 'Đã trả lời khách.',
  askAboutMyData: 'Công ty đã nhận yêu cầu.',
  ...HOME_BOOK_REPLIES,
};

const code = readLinkCode();
const app = element('app');
const savedTextSize = () => {
  try {
    return +localStorage.getItem(TEXT_SIZE_KEY);
  } catch {
    return 0; // the browser keeps nothing in a private window
  }
};
const state = {
  tab: 'visit',
  open: new Set(), // lines that are unfolded
  asking: '', // the one question that waits for a second press, such as 'cancel'
  loan: null,
  guideStep: -1, // -1 closed, 0 the hello, then the steps
  guideSteps: [],
  guideStage: '',
  isJourneyOpen: false,
  reply: '',
  textSize: TEXT_SIZES.includes(savedTextSize()) ? savedTextSize() : TEXT_SIZES[0],
  offerPrice: null,
  ...newExtras(),
  ...newHomeBook(),
  ...newQuestion(),
};
let view = null;
let isSending = false;
let isClosed = false;
let lastRequest = 0; // an older answer that comes in late is dropped
let refreshedAt = 0;

/** For the calendar and the family. The place is read back from the screen, where it is plain text again. */
const chosenVisit = () => ({
  title: 'Lịch xem nhà',
  time: formatMoment(view.viewing.at),
  date: formatDate(view.viewing.at),
  startsAt: view.viewing.at,
  place: view.viewing.place ? element('visit-place').textContent : '',
});

const frame = createFrame(
  app,
  state,
  () => ({
    greeting: greet(view),
    topPhoto: TOP_PHOTOS[view.role],
    tabs: describeTabs(view),
    isFirstTab: state.tab === 'visit',
    screen: drawSafely(),
    guides: guidesOf(view),
    tools: `<button id="text-size" data-text-size aria-label="Cỡ chữ đang ${TEXT_SIZE_NAMES[state.textSize]}. Bấm để đổi"><span aria-hidden="true">Aa</span></button>`,
  }),
  () => loadPhotos(app, code),
);

/** One cell nobody expected must not take the other tabs down with it. */
function drawSafely() {
  try {
    return drawScreen(state, view);
  } catch {
    return BROKEN_SCREEN;
  }
}

function showMessage(name) {
  app.style.setProperty('--text-size', `${state.textSize}px`);
  app.innerHTML = MESSAGE_SCREENS[name];
}

/** Returns true when something the person was about to answer is no longer the same. */
function takeView(next) {
  const isChanged = Boolean(view) && listDecisions(view) !== listDecisions(next);
  const isOtherHome = view && view.home?.id !== next.home?.id;
  view = next;
  if (!state.checks.size && view.home?.id) state.checks = loadChecks(view.home.id);
  const wasAnswering = Boolean(state.asking) || state.offerPrice !== null;
  // A question that was open belongs to the old offer or the old time. It must never be answered for a new one.
  if (isChanged) Object.assign(state, { asking: '', offerPrice: null });
  if (isOtherHome)
    Object.assign(state, { open: new Set(), loan: null, compareWith: 0, ...newHomeBook(), checks: loadChecks(next.home?.id) });
  const price = view.costs?.price ?? 0;
  state.loan ??= { own: Math.min(maxOwn(price), Math.max(500, Math.round(price / 300) * 100)), years: 20, rate: 9 }; // about a third
  return isChanged && wasAnswering;
}

function closeLink() {
  view = null;
  isClosed = true;
  showMessage('closed');
}

/** Returns true when the newest view is on the screen. */
async function load() {
  const request = ++lastRequest;
  refreshedAt = Date.now();
  const answer = await openLink(code);
  if (request !== lastRequest) return false;
  if (answer.isClosed) closeLink();
  else if (!answer.view) {
    if (!view) showMessage(answer.isOffline ? 'offline' : 'failed');
  } else if (state.guideStep < 0) {
    const isFirst = !view;
    const isNew = isFirst || JSON.stringify({ ...answer.view, now: '' }) !== JSON.stringify({ ...view, now: '' });
    const isInterrupted = takeView(answer.view);
    if (isNew) frame.showApp({ keepScroll: !isFirst });
    if (isNew) frame.welcome(stageOf(view));
    else if (element('read-at')) element('read-at').textContent = formatTime(view.now);
    if (isInterrupted) frame.showReply('Vừa có thay đổi, bạn xem lại rồi bấm nhé.', { isProblem: true });
    return true;
  }
  return false;
}

const isBusy = () => isSending || state.guideStep >= 0;
/** Someone else may have answered in the meantime. Never while a press is on its way or the guide is open. */
const refresh = () => view && !document.hidden && !isBusy() && Date.now() - refreshedAt >= SHORTEST_REFRESH_GAP && load();

async function send(action, details) {
  isSending = true;
  lastRequest++; // a refresh that started before this press knows nothing about it
  frame.showReply('Đang gửi…', { isLasting: true });
  const answer = await sendAction(code, action, details);
  isSending = false;
  if (answer.view) {
    takeView(answer.view);
    Object.assign(state, { asking: '', offerPrice: null });
    if (action === 'reportRepair' || action === 'closeDays') Object.assign(state, { ...newHomeBook(), checks: state.checks });
    frame.showReply(REPLIES[action]);
  } else if (answer.isClosed) closeLink();
  else if (answer.isOffline) {
    // The server may have saved the press before the network broke, so look before saying anything.
    const isLoaded = await load();
    if (!view) return;
    const text = isLoaded
      ? 'Mạng vừa bị ngắt. Màn này đã cập nhật, chưa thấy đổi thì bấm lại.'
      : 'Mất mạng, chưa chắc đã gửi được. Có mạng thì xem lại.';
    frame.showReply(text, { isProblem: true });
  } else {
    if (answer.isChanged) await load();
    if (view) frame.showReply(answer.error, { isProblem: true });
  }
}

function changeTextSize() {
  state.textSize = TEXT_SIZES[(TEXT_SIZES.indexOf(state.textSize) + 1) % TEXT_SIZES.length];
  try {
    localStorage.setItem(TEXT_SIZE_KEY, state.textSize);
  } catch {
    // Not kept for next time. The size still changes now.
  }
  frame.showReply(`Cỡ chữ ${TEXT_SIZE_NAMES[state.textSize]}`);
}

function stepPrice(direction) {
  const asked = view.home.price;
  const step = offerStep(asked);
  const next = (state.offerPrice ?? asked) + direction * step;
  state.offerPrice = Math.round(Math.min(asked * 1.5, Math.max(asked * 0.5, next)) * 100) / 100;
  frame.showApp({ keepScroll: true });
}

/** The details an action needs, read from the button that was pressed. */
function readDetails({ action, at, opinion, price, offer, answer, nextHome, sure, request, wish, handoverMark, from, to }) {
  const details = {
    homeId: view.home?.id ?? '',
    at,
    opinion,
    offer,
    answer,
    nextHomeId: nextHome,
    request,
    wish,
    handoverMark,
    from,
    to,
    isSure: sure === 'true',
    ...typedDetails(action, state),
  };
  if (price) details.price = +price;
  return details;
}

const findPhoto = () =>
  (view.home.photos?.length ? photoAddress(view.home.photos[0], 'full') : app.querySelector('#gallery img')?.src) || '';

app.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  // While a press is on its way the tabs still work. Everything else waits.
  if (isSending) {
    if (button.dataset.tab) frame.handleFramePress({ tab: button.dataset.tab });
    return;
  }
  const { retry, action, ask, expand, open, step } = button.dataset;
  const { id } = button;
  if (retry) {
    showMessage('loading');
    await load();
    return;
  }
  frame.clearReply();
  if (open) state.open.add(open);
  if (frame.handleFramePress(button.dataset)) {
    if (open) element(open)?.scrollIntoView({ block: 'start' });
    return;
  }
  if (isExtra(button)) {
    await pressExtra(button, { state, frame, focusOn, getCard: () => describeCard(view), findPhoto });
    return;
  }
  if (pressHomeBook(button, state, view.home?.id)) frame.showApp({ keepScroll: true });
  else if (action) await send(action, readDetails(button.dataset));
  else if (step) stepPrice(+step);
  else if (expand) {
    toggle(state.open, expand);
    frame.showApp({ keepScroll: true });
    if (state.open.has(expand)) frame.bringIntoView(expand);
  } else if (ask) {
    Object.assign(state, { asking: state.asking === ask ? '' : ask, offerPrice: null });
    frame.showApp({ keepScroll: true });
    if (state.asking && element(`${ask}-yes`)) frame.bringIntoView(ask);
  } else if ('calendar' in button.dataset) frame.showReply(downloadCalendar(chosenVisit()));
  else if ('family' in button.dataset) {
    const reply = await shareVisit(chosenVisit());
    if (reply) frame.showReply(reply);
  } else if ('textSize' in button.dataset) changeTextSize();
  else if ('journey' in button.dataset) {
    state.isJourneyOpen = !state.isJourneyOpen;
    frame.showApp({ keepScroll: true });
  } else frame.showApp({ keepScroll: true });
  focusOn(id);
});

app.addEventListener('input', (event) => typeHomeBook(event, state) || moveSun(event, state) || moveLoanSlider(event, state.loan));

/* Holding Enter on a button repeats the press many times a second. Only the first one counts. */
app.addEventListener('keydown', (event) => {
  if (event.repeat && event.key === 'Enter') event.preventDefault();
});

document.title = 'Nhà của bạn: lịch xem, giá, giấy tờ';
showMessage('loading');
load();
setInterval(refresh, REFRESH_MILLISECONDS);
document.addEventListener('visibilitychange', refresh);
addEventListener('online', () => {
  if (view) refresh();
  else if (!isClosed) load();
});
