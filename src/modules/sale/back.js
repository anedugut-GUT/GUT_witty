/* One step back on the agent's screen: the button of the phone, and Escape on a keyboard. */
import { state } from './state.js';
import { tour, placeTour } from './tour.js';
import { hideToast, keepText, render, toast } from './view.js';

const SURE_FOR_MILLISECONDS = 4000;
let askedAt = -Infinity;

const HOME_WORDS = ['rooms', 'toilet', 'direction', 'district', 'location', 'titleHolder', 'ownerPrice', 'floorPrice', 'rent', 'name'];
const has = (value) => String(value ?? '').trim() !== '';

/** Something the agent wrote in the open sheet would be lost. */
export function hasTyped({ homeForm, log, add, chat, chatText, visitForm, priceForm }) {
  if (homeForm) return homeForm.photos.length > 0 || HOME_WORDS.some((field) => has(homeForm[field]));
  if (log) return log.signals.length > 0 || [log.said, log.offer, log.callbackAt].some(has);
  if (add) return [add.phone, add.name, add.message].some(has);
  if (chat) return has(chatText);
  return Boolean(visitForm || priceForm);
}

/** Closes the sheet on top. The form of a new home can lie over a talk that is being written down, and that talk stays. */
export function closeSheet() {
  if (state.homeForm) state.homeForm = null;
  else
    Object.assign(state, {
      add: null,
      chat: false,
      log: null,
      hand: false,
      help: false,
      welcome: false,
      visitForm: null,
      priceForm: null,
      stop: null,
    });
}

const SHEETS = ['homeForm', 'add', 'chat', 'log', 'hand', 'help', 'welcome', 'visitForm', 'priceForm', 'stop'];

/** True when there was something to go back from. */
export function goBack(now = performance.now()) {
  if (tour.step >= 0) {
    tour.step = -1;
    placeTour();
    return true;
  }
  if (SHEETS.some((name) => state[name])) {
    keepText();
    if (hasTyped(state) && now - askedAt > SURE_FOR_MILLISECONDS) {
      askedAt = now;
      toast('Phần đang ghi chưa lưu. Bấm Back lần nữa để bỏ');
      return true;
    }
    askedAt = -Infinity;
    closeSheet();
    hideToast();
  } else if (state.homeId || state.current) state.homeId = state.current = null;
  else if (state.tab !== 'customers') state.tab = 'customers';
  else return false;
  render();
  return true;
}
