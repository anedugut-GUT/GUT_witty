/* Runs the screens for a real link: loads the view, sends each press, shows the new view that comes back. */
import { createFrame, element, focusOn } from './app-frame.js';
import { openLink, readLinkCode, sendAction } from './link.js';
import { loanFieldText, loanResult } from './parts.js';
import { MESSAGE_SCREENS, TOP_PHOTOS, describeTabs, drawScreen, greet, guidesOf, offerStep } from './linked-screens.js';

const REFRESH_MILLISECONDS = 60_000;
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
  open: new Set(),
  loan: null,
  guideStep: -1,
  isJourneyOpen: false,
  reply: '',
  company: '',
  textSize: TEXT_SIZES.includes(savedTextSize()) ? savedTextSize() : TEXT_SIZES[0],
  offerPrice: null,
};
let view = null;
let isSending = false;

const frame = createFrame(app, state, () => ({
  greeting: greet(view),
  topPhoto: TOP_PHOTOS[view.role],
  tabs: describeTabs(view),
  isFirstTab: state.tab === 'visit',
  screen: drawScreen(state, view),
  guides: guidesOf(view),
  tools: `<button id="text-size" data-text-size aria-label="Cỡ chữ đang ${TEXT_SIZE_NAMES[state.textSize]}. Bấm để đổi"><span aria-hidden="true">Aa</span></button>`,
}));

function showMessage(name) {
  app.style.setProperty('--text-size', `${state.textSize}px`);
  app.innerHTML = MESSAGE_SCREENS[name];
}

function takeView(next) {
  const isOtherHome = view && view.home?.id !== next.home?.id;
  view = next;
  if (isOtherHome) Object.assign(state, { open: new Set(), offerPrice: null, loan: null });
  // Start the loan at about a third of the price, inside the range of the slider.
  state.loan ??= { own: Math.min(3500, Math.max(500, Math.round((view.costs?.price ?? 0) / 300) * 100)), years: 20, rate: 9 };
}

async function load() {
  const answer = await openLink(code);
  if (answer.view) {
    const isNew = JSON.stringify({ ...answer.view, now: '' }) !== JSON.stringify({ ...view, now: '' });
    const isFirst = !view;
    if (isFirst || isNew) {
      takeView(answer.view);
      frame.showApp({ keepScroll: !isFirst });
    }
  } else if (answer.isClosed) {
    view = null;
    showMessage('closed');
  } else if (!view) showMessage(answer.isOffline ? 'offline' : 'failed');
}

const isBusy = () => isSending || state.guideStep >= 0;
/** Someone else may have answered in the meantime. Never while a press is on its way or the guide is open. */
const refresh = () => view && !document.hidden && !isBusy() && load();

async function send(action, details) {
  isSending = true;
  frame.showReply('Đang gửi…');
  const answer = await sendAction(code, action, details);
  isSending = false;
  if (answer.view) {
    takeView(answer.view);
    Object.assign(state, { offerPrice: null });
    for (const id of ['other-time', 'cancel', 'busy', 'counter', 'refuse-offer', 'visit-again']) state.open.delete(id);
    frame.showReply(REPLIES[action]);
  } else if (answer.isClosed) {
    view = null;
    showMessage('closed');
  } else {
    if (answer.isChanged) await load();
    if (view) frame.showReply(answer.error);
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

const toggle = (set, value) => (set.has(value) ? set.delete(value) : set.add(value));

/** The details an action needs, read from the button that was pressed. */
function readDetails({ at, opinion, price, offer, answer, nextHome, sure }) {
  const details = { homeId: view.home?.id ?? '', at, opinion, offer, answer, nextHomeId: nextHome, isSure: sure === 'true' };
  if (price) details.price = +price;
  return details;
}

app.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button || isSending) return;
  const { retry, action, expand, open, step, booked } = button.dataset;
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
  if (action) await send(action, readDetails(button.dataset));
  else if (step) stepPrice(+step);
  else if (expand) {
    toggle(state.open, expand);
    frame.showApp({ keepScroll: true });
  } else if (booked) {
    Object.assign(state, { tab: 'visit' });
    frame.showApp();
    frame.showReply('Giờ này có khách hẹn. Muốn báo bận thì bấm ở đây.');
  } else if ('textSize' in button.dataset) changeTextSize();
  else if ('journey' in button.dataset) {
    state.isJourneyOpen = !state.isJourneyOpen;
    frame.showApp({ keepScroll: true });
  } else frame.showApp({ keepScroll: true });
  focusOn(id);
});

/* The slider keeps its place while it is dragged, so only the numbers change. */
app.addEventListener('input', (event) => {
  const field = event.target.dataset.loan;
  if (!field) return;
  state.loan[field] = +event.target.value;
  element(`loan-${field}-text`).textContent = loanFieldText(field, state.loan[field]);
  element('loan-result').innerHTML = loanResult(+element('loan').dataset.price, state.loan);
});

document.title = 'Nhà của bạn: lịch xem, giá, giấy tờ';
showMessage('loading');
load();
setInterval(refresh, REFRESH_MILLISECONDS);
document.addEventListener('visibilitychange', refresh);
addEventListener('online', () => (view ? refresh() : load()));
