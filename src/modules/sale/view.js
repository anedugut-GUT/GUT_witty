import { escapeHtml, formatDay, icon } from './format.js';
import { overviewScreen } from './screens/all-customers.js';
import { commissionScreen } from './screens/commission.js';
import { customerScreen, customerListScreen } from './screens/customers.js';
import { homesScreen, homeDetailScreen } from './screens/homes.js';
import { potentialScreen } from './screens/potential.js';
import { addCustomerSheet, keepAddText } from './sheets/add-customer.js';
import { careLogSheet } from './sheets/care-log.js';
import { chatLines, chatSheet } from './sheets/chat.js';
import { handoverSheet } from './sheets/hand-over.js';
import { stopSheet } from './sheets/stop-care.js';
import { priceSheet } from './sheets/price-sheet.js';
import { helpSheet, welcomeSheet } from './sheets/help.js';
import { homeFormSheet } from './sheets/home-form.js';
import { visitSheet } from './sheets/visit-sheet.js';
import { book, CURRENT_AGENT, state, currentCustomer, sheetLayer, screenEl, tabBar } from './state.js';
import { placeTour } from './tour.js';
import { agentChoice } from './look-as.js';
import { stopListeningElsewhere } from './voice.js';
import { showCalculation } from '../../shared/widgets/commission-rules.js';

var CLOSED_FOR_MILLISECONDS = 400;
var closedAt = -Infinity;
/* A sheet closed a moment ago. */
function isJustClosed() {
  return performance.now() - closedAt < CLOSED_FOR_MILLISECONDS;
}

/* A new message while the window is open. What the agent is typing below stays untouched. */
function refreshChat() {
  var box = document.getElementById('chatbox'),
    customer = currentCustomer();
  if (!box || !customer || customer.carer !== CURRENT_AGENT) {
    render();
    return;
  }
  var isAtEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
  box.innerHTML = chatLines(customer);
  if (isAtEnd) box.scrollTop = box.scrollHeight;
}

/* Draws the screen again from the state */
function render() {
  stopListeningElsewhere();
  var me = book.STAFF_BY_NAME[CURRENT_AGENT];
  if (me && me.leftOn) {
    sheetLayer.innerHTML = tabBar.innerHTML = '';
    screenEl.innerHTML =
      '<div class="hero" style="padding-bottom:18px"><h1>Đã khóa</h1><p>' +
      escapeHtml(CURRENT_AGENT) +
      ' nghỉ từ ' +
      formatDay(me.leftOn) +
      '</p></div><div class="card" style="padding:16px"><b>Bạn không còn quyền xem sổ này</b><div class="sub">Khách và lịch sử chăm ở lại công ty. Cần bảng hoa hồng thì liên hệ công ty.</div></div>' +
      (parent.person ? '' : '<div class="card row look-as-card"><b>Xem thử màn của</b>' + agentChoice() + '</div>') +
      '<button class="btn w" data-act="logout">' +
      (parent.person ? 'Đăng xuất' : 'Đổi vai') +
      '</button>';
    return;
  }
  // The company owner may give this customer to somebody else while the page is open.
  if (!currentCustomer() || currentCustomer().carer !== CURRENT_AGENT) {
    state.current = null;
    state.chat = false;
    state.hand = false;
  }
  if (state.call && state.call.id !== state.current) state.call = null;
  if (
    state.refusedDrafts.length &&
    !(state.add || state.log || state.homeForm || state.visitForm || state.chat || state.hand || state.help || state.welcome)
  )
    state.add = state.refusedDrafts.shift();
  var sheet = sheetLayer.querySelector('.sheet'),
    sheetScroll = sheet ? sheet.scrollTop : 0,
    sheetKey = state.log ? 'log' : state.hand ? 'hand' : state.help ? 'help' : state.welcome ? 'w' : state.visitForm ? 'visit' : '',
    screenScroll = screenEl.scrollTop,
    screenKey = state.tab + '|' + (state.current || '');
  screenEl.innerHTML =
    state.tab === 'overview'
      ? overviewScreen()
      : state.tab === 'homes'
        ? state.homeId
          ? homeDetailScreen()
          : homesScreen()
        : state.tab === 'potential'
          ? potentialScreen()
          : state.tab === 'commission'
            ? commissionScreen()
            : state.current
              ? customerScreen()
              : customerListScreen();
  tabBar.innerHTML =
    '<button data-tab="customers" class="' +
    (state.tab === 'customers' ? 'on' : '') +
    '">' +
    icon('people') +
    '<span>Khách</span></button>' +
    '<button data-tab="homes" class="' +
    (state.tab === 'homes' ? 'on' : '') +
    '">' +
    icon('home') +
    '<span>Căn nhà</span></button>' +
    '<button data-act="log" class="plus" aria-label="Ghi lần chăm">' +
    icon('plus', 28) +
    '</button>' +
    '<button data-tab="potential" class="' +
    (state.tab === 'potential' ? 'on' : '') +
    '">' +
    icon('star') +
    '<span>Tiềm năng</span></button>' +
    '<button data-tab="commission" class="' +
    (state.tab === 'commission' ? 'on' : '') +
    '">' +
    icon('coin') +
    '<span>Hoa hồng</span></button>';
  showCalculation();
  sheetLayer.innerHTML = state.welcome
    ? welcomeSheet()
    : state.add
      ? addCustomerSheet()
      : state.visitForm
        ? visitSheet()
        : state.stop
          ? stopSheet()
          : state.priceForm
            ? priceSheet()
            : state.homeForm
              ? homeFormSheet()
              : state.log
                ? careLogSheet()
                : state.hand
                  ? handoverSheet()
                  : state.help
                    ? helpSheet()
                    : state.chat
                      ? chatSheet()
                      : '';
  var chatBox = document.getElementById('chatbox');
  if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;
  var newSheet = sheetLayer.querySelector('.sheet');
  if (sheet && !newSheet) closedAt = performance.now();
  if (newSheet && sheetKey === render.sheetKey) newSheet.scrollTop = sheetScroll;
  render.sheetKey = sheetKey;
  // Another tab or another customer always opens at the top, so the first thing seen is that screen's own headline.
  screenEl.scrollTop = screenKey === render.screenKey ? screenScroll : 0;
  render.screenKey = screenKey;
  placeTour();
}

function toast(t) {
  render();
  var el = document.getElementById('toastL');
  el.innerHTML = '<div class="toast" role="status">' + escapeHtml(t) + '</div>';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(function () {
    el.innerHTML = '';
  }, 2800);
}

function hideToast() {
  document.getElementById('toastL').innerHTML = '';
}

function addToFeed(t, who) {
  try {
    parent.FEED.unshift({ text: t, who: who });
  } catch (_) {}
}

function keepText() {
  if (state.homeForm)
    [].forEach.call(sheetLayer.querySelectorAll('[data-field]'), function (el) {
      state.homeForm[el.dataset.field] = el.value;
    });
  if (state.visitForm)
    [].forEach.call(sheetLayer.querySelectorAll('[data-visit-field]'), function (el) {
      state.visitForm[el.dataset.visitField] = el.value;
    });
  if (state.priceForm)
    [].forEach.call(sheetLayer.querySelectorAll('[data-price-field]'), function (el) {
      state.priceForm[el.dataset.priceField] = el.value;
    });
  var chatInput = document.getElementById('chatin');
  if (chatInput) state.chatText = chatInput.value;
  var phoneInput = document.getElementById('add-phone'),
    nameInput = document.getElementById('add-name');
  if (phoneInput) state.add.phone = phoneInput.value;
  if (nameInput) state.add.name = nameInput.value;
  if (state.add) keepAddText();
  if (!state.log) return;
  var callbackInput = document.getElementById('callback-input');
  if (callbackInput) state.log.callbackAt = callbackInput.value;
  var guessInput = document.getElementById('guess');
  if (guessInput) state.log.guess = guessInput.value;
  var quoteInput = document.getElementById('said'),
    whenInput = document.getElementById('when'),
    loanInput = document.getElementById('loan');
  var priceInput = document.getElementById('price-input');
  if (priceInput) state.log.price = priceInput.value;
  if (quoteInput) state.log.said = quoteInput.value;
  if (whenInput) state.log.when = whenInput.value;
  if (loanInput) state.log.loan = loanInput.value;
  var offerBox = document.getElementById('offer-input');
  if (offerBox) state.log.offer = offerBox.value;
}
export { addToFeed, keepText, render, toast, hideToast, isJustClosed, refreshChat };
