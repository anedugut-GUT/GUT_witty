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
/* Minh is the example until someone signs in. */
var CURRENT_AGENT = 'Minh';
function workAs(name) {
  CURRENT_AGENT = name;
}
/* The people a customer can be passed to: the same line first, never someone who left. */
function colleagues(carer) {
  var line = book.STAFF_BY_NAME[carer] && book.STAFF_BY_NAME[carer].line;
  return book.STAFF.filter(function (person) {
    return !person.leftOn && person.name !== carer && person.line === line;
  })
    .concat(
      book.STAFF.filter(function (person) {
        return !person.leftOn && person.name !== carer && person.line !== line;
      }),
    )
    .map(function (person) {
      return person.name;
    });
}

var state = {
  tab: 'today',
  current: null,
  group: 'all',
  query: '',
  showAll: false,
  link: null,
  reminder: '',
  card: null,
  log: null,
  sheet: '', // 'plus' or 'inbox'
  homeQuery: '',
  homeFilters: {}, // line, step, area, sort: only what the agent chose
  wholeHomeList: '', // 'mine' or 'others': the list that is shown to the end
  isChatOnly: false, // the chat was opened from a list, so closing it leads back there
  homeFrom: null, // where the open home was opened, so going back leads there
  toast: '',
  welcome: true,
};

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
  workAs,
  colleagues,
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
