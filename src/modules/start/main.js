/* Someone new looks at homes, picks one and says when they can come. No account. The part after # says which screen is open,
   so the back button of the phone goes back one screen. */
import { shareHome } from '../customer/share.js';
import { isMine, readMyHomes, rememberSent, toggleMyHome } from './my-homes.js';
import { callServer, loadHomes } from './homes.js';
import { renewProof, startRobotCheck, takeProof } from './robot-check.js';
import { findProblems, readScreen, showPhone } from './form.js';
import {
  HAS_SERVER,
  OTHER_TIME,
  TRIAL_NOTE,
  drawAsk,
  drawDone,
  drawFailed,
  drawGone,
  drawHello,
  drawHome,
  drawList,
  drawMine,
  drawTime,
  drawWaiting,
  sendText,
} from './screens.js';
import { firstOwn, payChoice, paymentText, pressThumb } from '../customer/pieces.js';
import { exactMoney } from '../customer/rules.js';

const page = document.getElementById('start');
const state = {
  homes: null,
  hasFailed: false,
  filter: { area: '', budget: '', rooms: '' },
  own: {}, // own money tried out, by the number of a home
  pay: '', // how to pay: all at once or with a loan
  time: '',
  budget: '',
  budgetFor: '',
  listPlace: { wish: '', top: 0 },
  name: '',
  phone: '',
  channel: '',
  isAgreed: false,
  website: '',
  problems: {},
  failure: '',
  reply: '',
  isSending: false,
  isTrial: false,
  sent: null,
};
let screen = readScreen(location.hash);
let leftAt = 0; // how far down the page was when the address changed
addEventListener('scroll', () => (leftAt = scrollY), { passive: true });

/** On the first page, while the book holds made-up people only, it lends some of them to look as. */
function listTryPeople() {
  try {
    return (window.parent !== window && window.parent.listTryPeople?.()) || [];
  } catch {
    return []; // another website holds this page in a frame
  }
}
async function openPerson(button) {
  if (state.isSending) return;
  state.isSending = true;
  button.setAttribute('aria-busy', 'true');
  const isOpened = await window.parent.openPerson(button.dataset.person).catch(() => false);
  state.isSending = false;
  if (isOpened || !button.isConnected) return;
  button.removeAttribute('aria-busy');
  document.getElementById('try-problem').hidden = false;
}
const findHome = (id) => state.homes?.find((home) => home.id === id);
const ownFor = (home) => state.own[home.id] ?? firstOwn(home.price);

function drawScreen() {
  const { name, wish, homeId } = screen;
  if (name === 'done' && state.sent) return drawDone(state);
  if (name === 'ask') return drawAsk(state, wish);
  if (!['list', 'home', 'time', 'mine'].includes(name)) return drawHello();
  if (!state.homes) return state.hasFailed ? drawFailed() : drawWaiting();
  if (name === 'list') return drawList({ ...state, wish });
  if (name === 'mine') return drawMine({ homes: state.homes, mine: readMyHomes(), people: listTryPeople() });
  const home = findHome(homeId);
  if (!home) return drawGone(wish);
  if (name === 'time' && !home.freeTimes.length) state.time = OTHER_TIME; // the only answer there is
  return name === 'home'
    ? drawHome({ home, homes: state.homes, isSaved: isMine(homeId), own: ownFor(home), pay: state.pay, reply: state.reply })
    : drawTime(state, home);
}

function draw(focusId) {
  page.innerHTML = drawScreen();
  page.dataset.screen = screen.name;
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
}

function openScreen() {
  const last = screen;
  screen = readScreen(location.hash);
  if (last.name === 'list') state.listPlace = { wish: last.wish, top: leftAt };
  if (screen.homeId !== last.homeId && screen.name !== 'done' && last.name !== 'done') state.time = '';
  if (screen.name === 'ask' && screen.wish !== state.budgetFor) Object.assign(state, { budget: '', budgetFor: screen.wish });
  if (screen.name === 'list' && screen.wish !== last.wish) state.filter = { area: '', budget: '', rooms: '' };
  Object.assign(state, { problems: {}, failure: '', reply: '' });
  draw();
  const isBackOnList = screen.name === 'list' && last.name === 'home' && state.listPlace.wish === screen.wish;
  scrollTo(0, isBackOnList ? state.listPlace.top : 0);
  leftAt = scrollY;
  page.querySelector('h1')?.focus({ preventScroll: true });
}

async function fetchHomes() {
  state.hasFailed = false;
  try {
    state.homes = await loadHomes();
  } catch {
    state.hasFailed = !state.homes; // an older list is better than none
  }
}

/** What goes to the server for the open screen. */
/* Where this link stood, "?from=fanpage", or whose link it is, "?agent=Minh". The server knows which words count and passes over the rest. */
const cameFrom = new URLSearchParams(location.search);

const readRequest = () => {
  const { budget, name, phone, channel, isAgreed, website, time } = state;
  const person = {
    ...{ wish: screen.wish, name, phone, channel, isAgreed, website },
    source: cameFrom.get('from') ?? '',
    agent: cameFrom.get('agent') ?? '',
  };
  if (screen.name === 'ask') return { ...person, budget };
  return { ...person, homeId: screen.homeId, viewingAt: time === OTHER_TIME ? '' : time, pay: screen.wish === 'buy' ? state.pay : '' };
};

function showFirstProblem() {
  draw();
  const [first] = Object.keys(state.problems);
  const target = document.getElementById(first) ?? page.querySelector(`[data-field="${first}"]`);
  target.focus({ preventScroll: true });
  target.closest('section').scrollIntoView({ block: 'start' });
}

async function send() {
  const needsTime = screen.name === 'time' && !state.time;
  state.problems = { ...(needsTime && { time: 'Chọn một giờ, hoặc để sale hẹn giúp' }), ...findProblems({ ...state, wish: screen.wish }) };
  state.failure = '';
  if (Object.keys(state.problems).length) return showFirstProblem();
  if (!HAS_SERVER) {
    state.failure = 'Bản chạy thử trên máy không gửi được.';
    return draw('send');
  }
  const from = location.hash;
  const sent = {
    home: findHome(screen.homeId),
    time: screen.name === 'time' ? state.time : '',
    phone: state.phone,
    channel: state.channel,
    wish: screen.wish,
  };
  state.isSending = true;
  const button = document.getElementById('send'); // stays on the page, so the keyboard keeps its place
  button.setAttribute('aria-disabled', 'true');
  button.textContent = 'Đang gửi…';
  const request = readRequest(); // before waiting: what they saw when they pressed
  const answer = await callServer('/contact', { ...request, robotProof: await takeProof() }).catch(() => ({
    error: 'Mất mạng, chưa gửi được. Những gì bạn ghi vẫn còn, bấm gửi lại nhé.',
  }));
  renewProof();
  state.isSending = false;
  if (answer.ok === true) {
    Object.assign(state, { sent, from });
    if (sent.home) rememberSent(sent.home.id, sent.time);
    location.hash = '#done';
    return;
  }
  // Somebody was faster. The newest list shows what is still free, and nothing that was typed is lost.
  if (answer.isTimeGone || answer.isHomeGone) {
    state.time = '';
    await fetchHomes();
  }
  if (location.hash !== from) return draw(document.activeElement?.id); // went back while it was on its way
  state.failure = answer.error || 'Máy chủ đang bận. Chờ một phút rồi bấm lại.';
  draw('send');
  page.querySelector('.problem.big')?.scrollIntoView({ block: 'center' });
}

async function sendHome() {
  state.reply = await shareHome(screen.homeId);
  const opened = [...page.querySelectorAll('details[open]')].map(({ id }) => id);
  draw('share-home');
  for (const id of opened) document.getElementById(id).open = true;
}

page.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.id === 'share-home') return sendHome();
  if (pressThumb(button)) return;
  if (button.id === 'save-home') {
    toggleMyHome(screen.homeId);
    button.setAttribute('aria-pressed', String(isMine(screen.homeId)));
    return;
  }
  if (button.dataset.person) return openPerson(button);
  if (button.id === 'clear-filter') {
    state.filter = { area: '', budget: '', rooms: '' };
    return draw('pick-area');
  }
  if (button.id === 'again') {
    addEventListener(
      'hashchange',
      () => {
        document.getElementById('phone').focus({ preventScroll: true });
        document.getElementById('phone').scrollIntoView({ block: 'center' });
      },
      { once: true },
    );
    location.hash = state.from;
    return;
  }
  if (button.id === 'retry') {
    state.hasFailed = false;
    draw();
    await fetchHomes();
    return draw();
  }
  const { field, value, pay } = button.dataset;
  if (pay) {
    const { price, costs } = findHome(screen.homeId);
    state.pay = pay;
    document.getElementById('pay').outerHTML = payChoice({ price, total: costs.total, pay, own: ownFor(findHome(screen.homeId)) });
    document.getElementById(`pay-${pay}`).focus({ preventScroll: true });
    return;
  }
  if (!field) return;
  state[field] = field === 'budget' && state.budget === value ? '' : value;
  // Only the pressed group changes, so the page stays where it is.
  for (const other of page.querySelectorAll(`[data-field="${field}"]`))
    other.setAttribute('aria-pressed', String(other.dataset.value === state[field]));
  if (field === 'time') document.getElementById('send').textContent = sendText(state);
  clearProblem(field);
});

/** The red line goes as soon as someone corrects the field. Sending checks it again. */
function clearProblem(field) {
  delete state.problems[field];
  document.getElementById(field)?.removeAttribute('aria-invalid');
  document.getElementById(`${field}-problem`)?.remove();
}

page.addEventListener('input', ({ target }) => {
  if (target.id === 'own') {
    const home = findHome(screen.homeId);
    state.own[home.id] = +target.value;
    document.getElementById('own-text').textContent = exactMoney(+target.value);
    document.getElementById('payment').textContent = paymentText(home.price, +target.value);
    return;
  }
  if (target.dataset.filter) return;
  if (target.type === 'checkbox') state.isAgreed = target.checked;
  else state[target.name] = target.value;
  clearProblem(target.id);
});
page.addEventListener('change', ({ target }) => {
  if (target.dataset.filter) {
    state.filter[target.dataset.filter] = target.value;
    draw(target.id);
  } else if (target.name === 'phone') target.value = state.phone = showPhone(target.value);
});
page.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!state.isSending) send();
});
addEventListener('hashchange', openScreen);

draw();
if (HAS_SERVER)
  callServer('/contact')
    .then(({ isTrial, robotCheck }) => {
      startRobotCheck(robotCheck, document.getElementById('robot-check'));
      if (!isTrial) return;
      state.isTrial = true;
      // Only the warning is added. Whoever is already typing keeps their place.
      document.getElementById('trial-place')?.insertAdjacentHTML('beforeend', TRIAL_NOTE);
    })
    .catch(() => {}); // the server says it again when something is sent
await fetchHomes();
if (['list', 'home', 'time', 'mine'].includes(screen.name)) draw();
