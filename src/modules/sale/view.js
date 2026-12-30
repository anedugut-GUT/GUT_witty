import { escapeHtml, formatDay, icon } from './format.js';
import { overviewScreen } from './screens/all-customers.js';
import { contactBar, customerScreen, customerListScreen } from './screens/customers.js';
import { homesScreen, homeDetailScreen } from './screens/homes.js';
import { meScreen } from './screens/me.js';
import { todayScreen } from './screens/today-list.js';
import { addCustomerSheet, keepAddText } from './sheets/add-customer.js';
import { careLogSheet } from './sheets/care-log.js';
import { chatSheet } from './sheets/chat.js';
import { handoverSheet } from './sheets/hand-over.js';
import { helpSheet, welcomeSheet } from './sheets/help.js';
import { homeFormSheet } from './sheets/home-form.js';
import { inboxSheet, plusSheet } from './sheets/menu.js';
import { visitSheet } from './sheets/visit-sheet.js';
import { book, CURRENT_AGENT, state, currentCustomer, sheetLayer, screenEl, tabBar } from './state.js';
import { placeTour } from './tour.js';
import { agentChoice } from './look-as.js';
import { stopListeningElsewhere } from './voice.js';
import { showCalculation } from '../../shared/widgets/commission-rules.js';

var TABS = [
  ['today', 'today', 'Hôm nay'],
  ['customers', 'people', 'Khách'],
  null, // the button that adds something
  ['homes', 'home', 'Căn nhà'],
  ['me', 'person', 'Của tôi'],
];
function tabButtons() {
  return TABS.map(function (tab) {
    if (!tab) return '<button data-act="plus"><span class="plus">' + icon('plus') + '</span><span>Thêm</span></button>';
    var isOn = state.tab === tab[0] || (tab[0] === 'me' && state.tab === 'overview');
    return (
      '<button data-tab="' +
      tab[0] +
      '"' +
      (isOn ? ' class="on" aria-current="page"' : '') +
      '>' +
      icon(tab[1]) +
      '<span>' +
      tab[2] +
      '</span></button>'
    );
  }).join('');
}

/* Draws the screen again from the state */
function render() {
  stopListeningElsewhere();
  var me = book.STAFF_BY_NAME[CURRENT_AGENT];
  if (me && me.leftOn) {
    sheetLayer.innerHTML = tabBar.innerHTML = '';
    screenEl.innerHTML =
      '<header class="head"><div class="head-text"><h1>Đã khóa</h1><div class="head-about">' +
      escapeHtml(CURRENT_AGENT) +
      ' nghỉ từ ' +
      formatDay(me.leftOn) +
      '</div></div></header><div class="card" style="padding:16px"><b>Bạn không còn quyền xem sổ này</b><div class="sub">Khách và lịch sử chăm ở lại công ty. Cần bảng hoa hồng thì liên hệ công ty.</div></div>' +
      (parent.person ? '' : '<div class="card row look-as-card"><b>Xem thử màn của</b>' + agentChoice() + '</div>') +
      '<button class="btn w" data-act="logout">' +
      (parent.person ? 'Đăng xuất' : 'Đổi vai') +
      '</button>';
    return;
  }
  // The company owner may give this customer to somebody else while the page is open.
  if (!currentCustomer() || currentCustomer().carer !== CURRENT_AGENT) {
    state.current = null;
    state.chat = state.isChatOnly = false;
    state.hand = false;
  }
  var sheet = sheetLayer.querySelector('.sheet'),
    sheetScroll = sheet ? sheet.scrollTop : 0,
    sheetKey = state.log
      ? 'log' + state.log.id
      : state.hand
        ? 'hand'
        : state.help
          ? 'help'
          : state.welcome
            ? 'w'
            : state.visitForm
              ? 'visit'
              : '',
    screenScroll = screenEl.scrollTop,
    screenKey = [state.tab, state.isChatOnly ? null : state.current, state.homeId].join('|');
  // A customer opens over the screen the agent came from, so going back leads there again.
  // The chat opened from a list lies over that list.
  var isPageOpen = state.current && !state.isChatOnly;
  screenEl.innerHTML = isPageOpen
    ? customerScreen()
    : state.tab === 'overview'
      ? overviewScreen()
      : state.tab === 'homes'
        ? state.homeId
          ? homeDetailScreen()
          : homesScreen()
        : state.tab === 'me'
          ? meScreen()
          : state.tab === 'customers'
            ? customerListScreen()
            : todayScreen();
  tabBar.innerHTML = isPageOpen ? contactBar(currentCustomer()) : tabButtons();
  tabBar.classList.toggle('contact-bar', Boolean(isPageOpen));
  showCalculation();
  sheetLayer.innerHTML = state.welcome
    ? welcomeSheet()
    : state.add
      ? addCustomerSheet()
      : state.visitForm
        ? visitSheet()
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
                  : state.sheet === 'plus'
                    ? plusSheet()
                    : state.sheet === 'inbox'
                      ? inboxSheet()
                      : '';
  var chatBox = document.getElementById('chatbox');
  if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;
  var newSheet = sheetLayer.querySelector('.sheet');
  if (newSheet && sheetKey === render.sheetKey) newSheet.scrollTop = sheetScroll;
  render.sheetKey = sheetKey;
  // Another tab or another customer always opens at the top, so the first thing seen is that screen's own headline.
  screenEl.scrollTop = screenKey === render.screenKey ? screenScroll : 0;
  render.screenKey = screenKey;
  placeTour();
}

/* canUndo: the talk that was just saved can be taken back for as long as the words stay. */
function toast(t, canUndo) {
  render();
  var el = document.getElementById('toastL');
  el.innerHTML =
    '<div class="toast" role="status"><span>' +
    escapeHtml(t) +
    '</span>' +
    (canUndo ? '<button data-act="undo">Hoàn tác</button>' : '') +
    '</div>';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(
    function () {
      el.innerHTML = '';
    },
    canUndo ? 7000 : 2800,
  );
}

/* The next press takes the words away, so they never cover the sheet it opens. */
function hideToast() {
  clearTimeout(toast.timer);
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
export { addToFeed, keepText, render, toast, hideToast };
