/* The frame around every customer screen: photo and greeting on top, tabs at the bottom, the guide and the short reply.
   The sample and the real screens both draw through this. */
import { listGuideSteps, welcomeOf } from './guide-words.js';
import { icon } from './icons.js';
import { photo } from './parts.js';
import { pressQuestion } from './questions.js';
import { hasVoice, isReadingNow, readScreen, startReading, stopReading } from './read-aloud.js';

const REPLY_MILLISECONDS = 3500;
const SCREEN_EDGE = 14;
const CLOSED = -1;
const HELLO = 0; // guideStep 0 is the hello, 1 is the first step of the walk
const SEEN = 'customer-guide-seen';
export const element = (id) => document.getElementById(id);
export const focusOn = (id) => element(id)?.focus({ preventScroll: true });

/** `describe(state)` gives { greeting, topPhoto, tabs, screen, guides, company, tools } for the tab in state.tab. */
export function createFrame(app, state, describe, afterDrawing = () => {}) {
  let replyTimer;

  function showApp({ keepScroll = false } = {}) {
    const scrollTop = keepScroll ? (app.querySelector('.content')?.scrollTop ?? 0) : 0;
    const { greeting, topPhoto, tabs, screen, tools = '', isFirstTab } = describe(state);
    const tabButtons = Object.entries(tabs).map(
      ([tab, [name, iconName]]) =>
        `<button id="tab-${tab}" data-tab="${tab}" ${tab === state.tab ? 'aria-current="page"' : ''}>${icon(iconName, 27)}${name}</button>`,
    );
    app.style.setProperty('--text-size', `${state.textSize}px`);
    app.innerHTML = `<div class="content"><header class="${isFirstTab ? 'tall' : ''}">${photo(isFirstTab ? topPhoto : 'city', '')}
    <div><h1>${isFirstTab ? greeting : tabs[state.tab][0]}</h1></div>${tools}
    <button id="guide-open" data-guide="here" aria-label="Cách dùng">${icon('help', 26)}</button></header>${screen}</div>
    <nav aria-label="Các mục">${tabButtons.join('')}</nav>${state.reply ? `<div class="reply ${state.isProblem ? 'problem' : ''}" role="${state.isProblem ? 'alert' : 'status'}">${state.isProblem ? icon('alert', 22) : ''}${state.reply}</div>` : ''}`;
    app.querySelector('.content').scrollTop = scrollTop;
    afterDrawing();
    showReadButton();
    if (state.guideStep === HELLO) showHello();
    else if (state.guideStep > HELLO) showGuide();
  }

  /** In the corner, beside the guide. Phones load their voices late, so it can appear later. */
  function showReadButton() {
    element('read-aloud')?.remove();
    if (!hasVoice()) return;
    const isReading = isReadingNow();
    element('guide-open')?.insertAdjacentHTML(
      'beforebegin',
      `<button id="read-aloud" data-read aria-pressed="${isReading}" aria-label="${isReading ? 'Dừng đọc' : 'Nghe đọc màn này'}">${icon(isReading ? 'stop' : 'sound', 26)}</button>`,
    );
  }
  if (typeof speechSynthesis !== 'undefined')
    speechSynthesis.addEventListener?.('voiceschanged', () => app.querySelector('.content') && showReadButton());
  document.addEventListener('visibilitychange', () => document.hidden && stopReading());

  function pressRead() {
    if (isReadingNow()) stopReading();
    else startReading(readScreen(app.querySelector('.content')), showReadButton);
    showReadButton();
    focusOn('read-aloud');
  }

  /** Until the guide is closed, the keyboard and screen readers stay in it. */
  function keepFocusIn(id) {
    app.querySelector('.content').inert = true;
    app.querySelector('nav').inert = true;
    focusOn(id);
  }

  function showHello() {
    const { title, points } = welcomeOf(state.guideStage);
    app.insertAdjacentHTML(
      'beforeend',
      `<div class="guide hello" role="dialog" aria-modal="true" aria-label="${title}"><div class="bubble"><h2>${title}</h2>
      <ul>${points.map(([iconName, what]) => `<li><i>${icon(iconName, 26)}</i><b>${what}</b></li>`).join('')}</ul>
      <button class="main-button" id="guide-start" data-guide="start">Chỉ tôi cách dùng</button>
      <button class="second-button" id="guide-skip" data-guide="close">Tôi tự xem</button></div></div>`,
    );
    keepFocusIn('guide-start');
  }

  /** Every step of the walk through all the tabs, worked out once when it starts. */
  function listSteps() {
    const { tab } = state;
    const { tabs } = describe(state);
    const draw = (name) => {
      state.tab = name;
      return describe(state);
    };
    const steps = listGuideSteps(tabs, draw, { hasVoice: hasVoice() });
    state.tab = tab;
    return steps;
  }

  function showGuide() {
    const { guideSteps, guideStep } = state;
    const { id, iconName, title, text, isTab } = guideSteps[guideStep - 1];
    // Something can go away while the guide is open, such as a voice. Then the next step is shown.
    if (!element(id)) return moveGuide('next');
    const isLast = guideStep === guideSteps.length;
    const content = app.querySelector('.content');
    if (!isTab) content.scrollTop += element(id).getBoundingClientRect().top - content.getBoundingClientRect().top - SCREEN_EDGE;
    const frame = app.getBoundingClientRect();
    const target = element(id).getBoundingClientRect();
    const top = Math.max(target.top - frame.top - 5, 4);
    const bottom = isTab ? target.bottom - frame.top + 3 : Math.min(target.bottom - frame.top + 5, frame.height - 92);
    const isBubbleBelow = (top + bottom) / 2 < frame.height / 2;
    app.insertAdjacentHTML(
      'beforeend',
      `<div class="guide" role="dialog" aria-modal="true" aria-label="${title}"><div class="spotlight"></div>
    <div class="bubble ${isBubbleBelow ? 'below' : 'above'}"><div class="message"><div class="where"><i>${icon(iconName, 34)}</i><small aria-label="Bước ${guideStep} trên ${guideSteps.length}">${guideStep} / ${guideSteps.length}</small></div><div><b>${title}</b><p class="soft">${text}</p></div></div>
    <div class="buttons"><button class="second-button" id="guide-skip" data-guide="close" ${isLast ? 'hidden' : ''}>Bỏ qua</button>
    <button class="main-button" id="guide-next" data-guide="next">${isLast ? 'Tôi hiểu rồi' : 'Tiếp'}</button></div></div></div>`,
    );
    /* The bubble must never cover the part it points at. */
    const bubble = app.querySelector('.bubble');
    const spotlight = app.querySelector('.spotlight');
    const lightTop = isBubbleBelow ? top : Math.max(top, bubble.offsetTop + bubble.offsetHeight + 10);
    const lightBottom = isBubbleBelow ? Math.min(bottom, bubble.offsetTop - 10) : bottom;
    spotlight.style.top = `${lightTop}px`;
    spotlight.style.height = `${lightBottom - lightTop}px`;
    // A small button gets a small light. A card is lit over the whole width.
    if (target.width < frame.width * 0.6) {
      spotlight.style.left = `${Math.max(target.left - frame.left - 5, 3)}px`;
      spotlight.style.right = `${Math.max(frame.right - target.right - 5, 3)}px`;
    }
    keepFocusIn('guide-next');
  }

  const seenStages = () => {
    try {
      return JSON.parse(localStorage.getItem(SEEN)) ?? [];
    } catch {
      return [];
    }
  };
  function rememberSeen() {
    try {
      localStorage.setItem(SEEN, JSON.stringify([...new Set([...seenStages(), state.guideStage])]));
    } catch {
      // A private window keeps nothing, so the hello comes back next time.
    }
  }

  /** Says hello the first time someone opens this kind of page on this phone. */
  function welcome(stage) {
    state.guideStage = stage;
    if (seenStages().includes(stage)) return;
    state.guideStep = HELLO;
    showApp();
  }

  /** go: "start" from the first tab, "here" from the tab that is open, "next" or "close". */
  function moveGuide(go) {
    if (go === 'start' || go === 'here') {
      state.guideSteps = listSteps();
      const isHere = ({ tab, isTab }) => tab === state.tab && !isTab;
      state.guideStep = go === 'here' ? state.guideSteps.findIndex(isHere) + 1 : 1;
      if (state.guideStage) rememberSeen();
    } else if (go === 'next') state.guideStep += 1;
    if (go === 'close' || state.guideStep > state.guideSteps.length) return closeGuide();
    const isOtherTab = state.tab !== state.guideSteps[state.guideStep - 1].tab;
    state.tab = state.guideSteps[state.guideStep - 1].tab;
    showApp({ keepScroll: !isOtherTab });
  }

  function closeGuide() {
    if (state.guideStage) rememberSeen();
    state.guideStep = CLOSED;
    showApp({ keepScroll: true });
    focusOn('guide-open');
  }

  function clearReply() {
    clearTimeout(replyTimer);
    state.reply = '';
  }

  /** `isProblem` and `isLasting` replies stay until the next press or reply. */
  function showReply(reply, { isProblem = false, isLasting = isProblem } = {}) {
    clearTimeout(replyTimer);
    Object.assign(state, { reply, isProblem });
    showApp({ keepScroll: true });
    if (isLasting) return;
    replyTimer = setTimeout(() => {
      state.reply = '';
      app.querySelector('.reply')?.remove();
    }, REPLY_MILLISECONDS);
  }

  /** The guide and the tabs work the same everywhere. Returns true when this press was one of them. */
  function handleFramePress({ tab, guide, read, topic, question }) {
    if (pressQuestion({ topic, question }, state)) {
      showApp({ keepScroll: true });
      focusOn(topic === undefined ? (question ? 'other-question' : `topic-${state.topic}`) : `topic-${topic}`);
      return true;
    }
    if (read !== undefined) {
      pressRead();
      return true;
    }
    if (tab || guide) stopReading();
    if (tab) {
      Object.assign(state, { tab, guideStep: CLOSED });
      showApp();
      focusOn(`tab-${tab}`);
      return true;
    }
    if (guide) {
      moveGuide(guide);
      return true;
    }
    return false;
  }

  /** An answer that opens under the bottom bar looks like a dead button, so the screen moves up to show it. */
  function bringIntoView(id) {
    const button = element(id);
    const part = button.closest('.expandable, article, .card');
    const content = app.querySelector('.content');
    const frame = content.getBoundingClientRect();
    const hidden = part.getBoundingClientRect().bottom + SCREEN_EDGE - frame.bottom;
    const room = Math.min(button.getBoundingClientRect().top, part.getBoundingClientRect().top) - frame.top - SCREEN_EDGE;
    if (hidden > 0) content.scrollTop += Math.min(hidden, Math.max(room, 0));
  }

  /* Pressing the part that is lit works as well, the way everybody tries it. */
  app.addEventListener('click', ({ target, clientX, clientY }) => {
    if (state.guideStep <= HELLO || !target.closest('.guide') || target.closest('.bubble')) return;
    const light = app.querySelector('.spotlight').getBoundingClientRect();
    if (clientX >= light.left && clientX <= light.right && clientY >= light.top && clientY <= light.bottom) moveGuide('next');
  });

  addEventListener('keydown', (event) => {
    if (event.code === 'Escape' && state.guideStep > CLOSED) closeGuide();
  });

  return { showApp, showReply, clearReply, handleFramePress, bringIntoView, welcome };
}
