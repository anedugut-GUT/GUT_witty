/* The frame around every customer screen: photo and greeting on top, tabs at the bottom, the guide and the short reply.
   The sample and the real screens both draw through this. */
import { icon } from './icons.js';
import { photo } from './parts.js';

const REPLY_MILLISECONDS = 3500;
const SCREEN_EDGE = 14;
export const element = (id) => document.getElementById(id);
export const focusOn = (id) => element(id)?.focus({ preventScroll: true });

/** `describe(state)` gives { greeting, topPhoto, tabs, screen, guides, tools } for the tab in state.tab. */
export function createFrame(app, state, describe) {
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
    <div><h1>${isFirstTab ? greeting : tabs[state.tab][0]}</h1>${state.company ? `<small>${state.company}</small>` : ''}</div>${tools}
    <button id="guide-open" data-guide="0">${icon('help', 21)}Chỉ tôi</button></header>${screen}</div>
    <nav>${tabButtons.join('')}</nav>${state.reply ? `<div class="reply ${state.isProblem ? 'problem' : ''}" role="${state.isProblem ? 'alert' : 'status'}">${state.isProblem ? icon('alert', 22) : ''}${state.reply}</div>` : ''}`;
    app.querySelector('.content').scrollTop = scrollTop;
    if (state.guideStep >= 0) showGuide();
  }

  function showGuide() {
    const steps = describe(state).guides[state.tab].filter(([id]) => element(id));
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
  function handleFramePress({ tab, guide }) {
    if (tab) {
      Object.assign(state, { tab, guideStep: -1 });
      showApp();
      focusOn(`tab-${tab}`);
      return true;
    }
    if (guide) {
      state.guideStep = +guide;
      showApp({ keepScroll: true });
      if (state.guideStep < 0) focusOn('guide-open');
      return true;
    }
    return false;
  }

  return { showApp, showReply, clearReply, handleFramePress };
}
