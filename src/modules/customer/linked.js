/* Runs the page of a real link: loads the view, sends each press, shows the new view that comes back. */
import { HOME_BOOK_REPLIES, newHomeBook, typeHomeBook, typedDetails } from './after-deposit.js';
import { chatPage, messageList, rememberSeen } from './chat.js';
import { downloadCalendar, shareVisit } from './calendar.js';
import { CHECKS, customerPage, offerStep } from './customer-page.js';
import { listDecisions } from './decisions.js';
import { drawHello, isNewStage, rememberStage, stageOf } from './hello.js';
import { openLink, readLinkCode, sendAction } from './link.js';
import { loadPhotos } from './link-photos.js';
import { MESSAGES } from './messages.js';
import { formatDate, formatMoment, formatTime } from './moments.js';
import { ownerPage } from './owner-page.js';
import { paymentText, pressThumb } from './pieces.js';
import { shareHome } from './share.js';
import { exactMoney } from './rules.js';

const REFRESH_MILLISECONDS = 60_000;
const SHORTEST_REFRESH_GAP = 10_000;
const CHAT_REFRESH_MILLISECONDS = 12_000;
const REPLY_MILLISECONDS = 3500;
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
const element = (id) => document.getElementById(id);
const app = element('app');
const newAnswers = () => ({ asking: '', offerPrice: null });
const state = {
  open: new Set(), // lines that are open
  own: null, // own money tried out in the loan
  pay: '', // how to pay: all at once or with a loan
  compareWith: 0,
  checks: new Set(),
  isChatting: false,
  message: '', // what is being typed to the agent
  ...newAnswers(), // asking: the one question that waits for a second press, such as 'cancel'
  ...newHomeBook(),
};
let view = null;
let isSending = false;
let isClosed = false;
let lastRequest = 0; // an older answer that comes in late is dropped
let refreshedAt = 0;
let replyTimer;

/* ---- What was looked at during a viewing stays on this phone ---- */

const checksName = (homeId) => `viewing-checks-${homeId}`;
function loadChecks(homeId) {
  try {
    return new Set(JSON.parse(localStorage.getItem(checksName(homeId)) ?? '[]').filter((id) => Object.hasOwn(CHECKS, id)));
  } catch {
    return new Set();
  }
}
function saveCheck(id, isChecked) {
  state.checks[isChecked ? 'add' : 'delete'](id);
  element('viewing-checks').querySelector('.value').textContent = `${state.checks.size}/${Object.keys(CHECKS).length}`;
  try {
    localStorage.setItem(checksName(view.home.id), JSON.stringify([...state.checks]));
  } catch {
    // Not kept for later. The marks still show now.
  }
}

/* ---- Drawing ---- */

/** Only the messages change, so what is being typed is never touched. */
function showNewest() {
  const list = element('messages');
  list.innerHTML = messageList(view);
  list.scrollTop = list.scrollHeight;
  rememberSeen(view);
}
function drawChat(focusId) {
  app.innerHTML = chatPage(state, view);
  showNewest();
  if (focusId) element(focusId)?.focus({ preventScroll: true });
}

/** Draws everything again and keeps the place, the pressed button and the pictures where they were. */
function draw(focusId = document.activeElement?.id) {
  if (state.isChatting) return drawChat(focusId);
  const [top, left] = [scrollY, element('gallery')?.scrollLeft ?? 0];
  app.innerHTML = view.role === 'homeOwner' ? ownerPage(state, view) : customerPage(state, view);
  loadPhotos(app, code);
  if (element('gallery')) element('gallery').scrollLeft = left;
  scrollTo(0, top);
  if (focusId) element(focusId)?.focus({ preventScroll: true });
}
const showMessage = (name) => (app.innerHTML = MESSAGES[name]);

function showReply(text, { isProblem = false, isLasting = isProblem } = {}) {
  clearTimeout(replyTimer);
  const box = element('reply');
  box.textContent = text;
  box.className = `reply ${isProblem ? 'problem-reply' : ''}`;
  box.setAttribute('role', isProblem ? 'alert' : 'status');
  box.hidden = !text;
  if (text && !isLasting) replyTimer = setTimeout(() => (box.hidden = true), REPLY_MILLISECONDS);
}

function help(isOpen) {
  element('hello').innerHTML = isOpen ? drawHello(stageOf(view)) : '';
  app.inert = isOpen; // the keyboard and screen readers stay in the hello
  if (isOpen) return element('sheet').focus();
  rememberStage(stageOf(view));
  element('help')?.focus({ preventScroll: true });
}

/* ---- The view ---- */

/** Returns true when something the person was about to answer is no longer the same. */
function takeView(next) {
  const isChanged = Boolean(view) && listDecisions(view) !== listDecisions(next);
  const isOtherHome = !view || view.home?.id !== next.home?.id;
  const wasAnswering = Boolean(state.asking) || state.offerPrice !== null;
  view = next;
  // A question that was open belongs to the old offer or the old time. It must never be answered for a new one.
  if (isChanged) Object.assign(state, newAnswers());
  if (isOtherHome) {
    Object.assign(state, { open: new Set(), own: null, compareWith: 0, checks: loadChecks(next.home?.id), ...newHomeBook() });
  }
  return isChanged && wasAnswering;
}

function closeLink() {
  view = null;
  isClosed = true;
  element('hello').innerHTML = '';
  app.inert = false;
  showMessage('closed');
}

const isSameView = (one, other) => JSON.stringify({ ...one, now: '' }) === JSON.stringify({ ...other, now: '' });

/** Returns true when the newest view is on the page. */
async function load() {
  const request = ++lastRequest;
  refreshedAt = Date.now();
  const answer = await openLink(code);
  if (request !== lastRequest) return false;
  if (answer.isClosed) closeLink();
  else if (!answer.view) {
    if (!view) showMessage(answer.isOffline ? 'offline' : 'failed');
  } else {
    const isFirst = !view;
    if (!isFirst && isSameView(answer.view, view)) {
      if (element('read-at')) element('read-at').textContent = formatTime(answer.view.now);
      return true;
    }
    const isInterrupted = takeView(answer.view);
    if (state.isChatting) {
      showNewest();
      return true;
    }
    draw();
    if (isFirst && isNewStage(stageOf(view))) help(true);
    if (isInterrupted) showReply('Vừa có thay đổi, bạn xem lại rồi bấm nhé.', { isProblem: true });
    return true;
  }
  return false;
}

/** Someone is typing or choosing a day: drawing now would take the field away from under their hands. */
const isTyping = () => document.activeElement?.matches('textarea, input[type="date"], input[type="range"]');
const isResting = () => view && !document.hidden && !isSending && !isTyping() && !element('help-done');
const refresh = () => isResting() && Date.now() - refreshedAt >= SHORTEST_REFRESH_GAP && load();

async function send(action, details, focusId) {
  isSending = true;
  lastRequest++; // a refresh that started before this press knows nothing about it
  showReply('Đang gửi…', { isLasting: true });
  const answer = await sendAction(code, action, details);
  isSending = false;
  if (answer.view) {
    takeView(answer.view);
    Object.assign(state, newAnswers());
    if (action === 'sendMessage' && state.message === details.text) state.message = '';
    if (action === 'reportRepair' || action === 'closeDays') Object.assign(state, newHomeBook());
    draw(focusId);
    showReply(REPLIES[action] ?? '');
  } else if (answer.isClosed) {
    closeLink();
    showReply('');
  } else if (answer.isOffline) {
    // The server may have saved the press before the network broke, so look before saying anything.
    const isLoaded = await load();
    if (!view) return;
    const text = isLoaded
      ? 'Mạng vừa bị ngắt. Trang này đã cập nhật, chưa thấy đổi thì bấm lại.'
      : 'Mất mạng, chưa chắc đã gửi được. Có mạng thì xem lại.';
    showReply(text, { isProblem: true });
  } else {
    if (answer.isChanged) await load();
    if (view) showReply(answer.error, { isProblem: true });
  }
}

function sendMessage() {
  const text = state.message;
  if (text.trim() && !isSending) send('sendMessage', { homeId: view.home?.id ?? '', text }, 'message');
}
function chat(isOpen) {
  state.isChatting = isOpen;
  draw(null);
  scrollTo(0, 0);
  element(isOpen ? 'message' : 'open-chat')?.focus({ preventScroll: true });
}

function stepPrice(direction) {
  const asked = view.home.price;
  const next = (state.offerPrice ?? asked) + direction * offerStep(asked);
  state.offerPrice = Math.round(Math.min(asked * 1.5, Math.max(asked * 0.5, next)) * 100) / 100;
  draw();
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

/** For the calendar and the family. The place is read back from the page, where it is plain text again. */
const chosenVisit = () => ({
  title: 'Lịch xem nhà',
  time: formatMoment(view.viewing.at),
  date: formatDate(view.viewing.at),
  startsAt: view.viewing.at,
  place: element('visit-place')?.textContent ?? '',
});

function openLine(id) {
  state.open.add(id);
  draw(null);
  element(id).scrollIntoView({ block: 'start' });
  element(id).querySelector('summary').focus({ preventScroll: true });
}

function askAgain(ask) {
  Object.assign(state, { asking: state.asking === ask ? '' : ask, offerPrice: null });
  draw(ask);
  app.querySelector('.sure')?.scrollIntoView({ block: 'nearest' }); // it may stand further up than the pressed button
}

/* ---- Presses ---- */

document.addEventListener('click', async ({ target }) => {
  const isInsideSheet = target.closest('.sheet') && !target.closest('button');
  const helpWord = isInsideSheet ? '' : target.closest('[data-help]')?.dataset.help;
  if (helpWord) return help(helpWord === 'open');
  const button = target.closest('#app button');
  if (!button || isSending) return; // while a press is on its way everything else waits
  if ('retry' in button.dataset) {
    showMessage('loading');
    return load();
  }
  if (pressThumb(button)) return;
  showReply('');
  if ('sendMessage' in button.dataset) return sendMessage();
  if (button.dataset.chat) return chat(button.dataset.chat === 'open');
  if ('share' in button.dataset) return showReply(await shareHome(view.home.id));
  const { action, ask, open, step, repairPlace, compare, pay } = button.dataset;
  if (action) return send(action, readDetails(button.dataset), button.id);
  if (open) return openLine(open);
  if (step) return stepPrice(+step);
  if (ask) return askAgain(ask);
  if ('calendar' in button.dataset) return showReply(downloadCalendar(chosenVisit()));
  if ('family' in button.dataset) return showReply((await shareVisit(chosenVisit())) ?? '');
  if (repairPlace) state.repair.place = repairPlace;
  if (compare) state.compareWith = +compare;
  if (pay) state.pay = pay;
  draw();
});

/* A line that opens or closes tells nobody but itself, so this listens on the way down. */
app.addEventListener(
  'toggle',
  ({ target }) => {
    if (target.isConnected) state.open[target.open ? 'add' : 'delete'](target.id);
  },
  true,
);

app.addEventListener('input', (event) => {
  const { target } = event;
  if (typeHomeBook(event, state)) return;
  if (target.id === 'message') state.message = target.value;
  else if (target.id === 'own') {
    state.own = +target.value;
    element('own-text').textContent = exactMoney(state.own);
    element('payment').textContent = paymentText(view.costs.price, state.own);
  } else if (target.dataset.check) saveCheck(target.dataset.check, target.checked);
});

addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && element('help-done')) help(false);
  // Enter also ends a word on a Vietnamese keyboard. Then nothing is sent yet.
  if (event.key === 'Enter' && event.target.id === 'message' && !event.isComposing && !event.repeat) sendMessage();
  // Holding Enter on a button repeats the press many times a second. Only the first one counts.
  if (event.repeat && event.key === 'Enter' && event.target.closest?.('button')) event.preventDefault();
});

showMessage('loading');
load();
setInterval(refresh, REFRESH_MILLISECONDS);
setInterval(() => state.isChatting && refresh(), CHAT_REFRESH_MILLISECONDS);
document.addEventListener('visibilitychange', refresh);
addEventListener('online', () => {
  if (view) refresh();
  else if (!isClosed) load();
});
