import { sharedBook } from '../../shared/frame.js';

/* Short names for the shared book. There is no second copy of the data here. */
var book = sharedBook,
  TODAY = book.TODAY,
  STAGES = book.STAGES,
  phaseOf = book.phaseOf,
  PHASE_COLORS = book.PHASE_COLORS,
  SIGNAL_STAGE = book.SIGNAL_STAGE,
  MOODS = book.MOODS,
  CUSTOMERS = book.CUSTOMERS,
  daysBetween = book.daysBetween,
  hasSignal = book.hasSignal,
  stageOf = book.stageOf,
  lastContact = book.lastContact,
  warmth = book.warmth,
  blockerOf = book.blockerOf,
  BLOCKER_COLORS = book.BLOCKER_COLORS,
  nextTask = book.nextTask,
  priority = book.priority;

/* What the sale screen is showing now */
var CURRENT_AGENT = 'Minh';

var state = { tab: 'customers', current: null, filter: 'mine', log: null, toast: '', welcome: true };

var screenEl = document.getElementById('scr'),
  tabBar = document.getElementById('tab'),
  sheetLayer = document.getElementById('layer');

/* When connected, new ids use random numbers so two phones adding at the same time never clash. */
function isConnected() {
  try {
    return !!parent.BOOK_URL;
  } catch (_) {
    return false;
  }
}

function currentCustomer() {
  return CUSTOMERS.filter(function (x) {
    return x.id === state.current;
  })[0];
}
export {
  book,
  CUSTOMERS,
  CURRENT_AGENT,
  MOODS,
  PHASE_COLORS,
  phaseOf,
  state,
  SIGNAL_STAGE,
  STAGES,
  TODAY,
  BLOCKER_COLORS,
  currentCustomer,
  daysBetween,
  hasSignal,
  warmth,
  lastContact,
  sheetLayer,
  nextTask,
  isConnected,
  priority,
  screenEl,
  stageOf,
  tabBar,
  blockerOf,
};
