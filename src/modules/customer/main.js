/* Sample of the screens a customer opens from a link. Nothing is sent or saved.
   Testers can open one case directly: #renter or #buyer-after (after the visit). */
import './customer.css';
import { icon } from './icons.js';
import { loanFieldText, loanResult, photo } from './parts.js';
import { ANSWER_GROUPS, CUSTOMER_TYPES, GUIDES } from './screens.js';

const REPLY_MILLISECONDS = 3500;
const SCREEN_EDGE = 14;
const TEXT_SIZES = { 18: 'Vừa', 21: 'Lớn', 24: 'Rất lớn' };
const element = (id) => document.getElementById(id);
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
const state = { type: 'buyer', isAfterVisit: false, textSize: 18, ...newVisitState() };
let replyTimer;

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

function showApp({ keepScroll = false } = {}) {
  const scrollTop = keepScroll ? (app.querySelector('.content')?.scrollTop ?? 0) : 0;
  const customer = CUSTOMER_TYPES[state.type];
  const isFirstTab = state.tab === 'visit';
  const tabs = Object.entries(customer.tabs).map(
    ([tab, [name, iconName]]) =>
      `<button id="tab-${tab}" data-tab="${tab}" ${tab === state.tab ? 'aria-current="page"' : ''}>${icon(iconName, 27)}${name}</button>`,
  );
  app.style.setProperty('--text-size', `${state.textSize}px`);
  app.innerHTML = `<div class="content"><header class="${isFirstTab ? 'tall' : ''}">${photo(isFirstTab ? customer.topPhoto(state) : 'city', '')}
    <div><h1>${isFirstTab ? customer.greeting : customer.tabs[state.tab][0]}</h1><small>Nhà đất Đà Nẵng</small></div>
    <button id="guide-open" data-guide="0">${icon('help', 21)}Chỉ tôi</button></header>${customer[state.tab](state)}</div>
    <nav>${tabs.join('')}</nav>${state.reply ? `<div class="reply" role="status">${state.reply}</div>` : ''}`;
  app.querySelector('.content').scrollTop = scrollTop;
  if (state.guideStep >= 0) showGuide();
}

function showGuide() {
  const steps = GUIDES[state.tab].filter(([id]) => element(id));
  const [id, iconName, title, text] = steps[state.guideStep];
  const isLast = state.guideStep === steps.length - 1;
  const content = app.querySelector('.content');
  content.scrollTop += element(id).getBoundingClientRect().top - content.getBoundingClientRect().top - SCREEN_EDGE;
  const frame = app.getBoundingClientRect();
  const target = element(id).getBoundingClientRect();
  const top = Math.max(target.top - frame.top - 5, 4);
  const bottom = Math.min(target.bottom - frame.top + 5, frame.height - 92);
  const isBubbleBelow = (top + bottom) / 2 < frame.height / 2;
  app.insertAdjacentHTML(
    'beforeend',
    `<div class="guide" role="dialog" aria-modal="true" aria-label="${title}"><div class="spotlight"></div>
    <div class="bubble ${isBubbleBelow ? 'below' : 'above'}"><div class="message"><i>${icon(iconName, 38)}</i><div><b>${title}</b><p class="soft">${text}</p></div></div>
    <div class="buttons"><button class="second-button" id="guide-skip" data-guide="-1">Bỏ qua</button>
    <button class="main-button" id="guide-next" data-guide="${isLast ? -1 : state.guideStep + 1}">${isLast ? 'Tôi hiểu rồi' : 'Tiếp'}</button></div></div></div>`,
  );
  /* The bubble must never cover the part it points at. */
  const bubble = app.querySelector('.bubble');
  const spotlight = app.querySelector('.spotlight');
  const lightTop = isBubbleBelow ? top : Math.max(top, bubble.offsetTop + bubble.offsetHeight + 10);
  const lightBottom = isBubbleBelow ? Math.min(bottom, bubble.offsetTop - 10) : bottom;
  spotlight.style.top = `${lightTop}px`;
  spotlight.style.height = `${lightBottom - lightTop}px`;
  focusOn('guide-next');
}

const focusOn = (id) => element(id)?.focus({ preventScroll: true });

const toggle = (set, value) => (set.has(value) ? set.delete(value) : set.add(value));

function choose(id, reply) {
  for (const other of ANSWER_GROUPS.find((group) => group.includes(id)) ?? []) state.chosen.delete(other);
  state.chosen.add(id);
  showReply(reply);
}

function showReply(reply) {
  state.reply = reply;
  showApp({ keepScroll: true });
  replyTimer = setTimeout(() => {
    state.reply = '';
    app.querySelector('.reply')?.remove();
  }, REPLY_MILLISECONDS);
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
  const { tab, guide, choose: answerId, expand, time, free, reply } = button.dataset;
  clearTimeout(replyTimer);
  state.reply = '';
  if (tab) {
    Object.assign(state, { tab, guideStep: -1 });
    showApp();
  } else if (guide) {
    state.guideStep = +guide;
    showApp({ keepScroll: true });
    if (state.guideStep < 0) focusOn('guide-open');
    return;
  } else if (answerId) {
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

element('sample-panel').open = matchMedia('(min-width: 900px)').matches;
readAddress();
showSamplePanel();
showApp();
