import { esc, ic } from './format.js';
import { vAll } from './screens/all-customers.js';
import { vHH } from './screens/commission.js';
import { vCust, vList } from './screens/customers.js';
import { vCan, vCanD } from './screens/homes.js';
import { vTN } from './screens/potential.js';
import { sAdd } from './sheets/add-customer.js';
import { sLog } from './sheets/care-log.js';
import { sChat } from './sheets/chat.js';
import { sHand } from './sheets/hand-over.js';
import { sHelp, sWelcome } from './sheets/help.js';
import { sCan } from './sheets/home-form.js';
import { S, curC, layer, scr, tab } from './state.js';
import { placeTour } from './tour.js';
import { tinhKQ } from '../../shared/widgets/commission-rules.js';

/* ======= Vẽ ======= */
function render() {
  if (!curC()) {
    S.chat = false;
    S.hand = false;
  }
  var sh = layer.querySelector('.sheet'),
    shY = sh ? sh.scrollTop : 0,
    shK = S.log ? 'log' : S.hand ? 'hand' : S.help ? 'help' : S.welcome ? 'w' : '',
    scY = scr.scrollTop,
    scK = S.tab + '|' + (S.cur || '');
  scr.innerHTML =
    S.tab === 'all'
      ? vAll()
      : S.tab === 'can'
        ? S.can
          ? vCanD()
          : vCan()
        : S.tab === 'tn'
          ? vTN()
          : S.tab === 'hh'
            ? vHH()
            : S.cur
              ? vCust()
              : vList();
  tab.innerHTML =
    '<button data-tab="list" class="' +
    (S.tab === 'list' ? 'on' : '') +
    '">' +
    ic('people') +
    '<span>Khách</span></button>' +
    '<button data-tab="can" class="' +
    (S.tab === 'can' ? 'on' : '') +
    '">' +
    ic('home') +
    '<span>Căn nhà</span></button>' +
    '<button data-act="log" class="plus" aria-label="Ghi lần chăm">' +
    ic('plus', 28) +
    '</button>' +
    '<button data-tab="tn" class="' +
    (S.tab === 'tn' ? 'on' : '') +
    '">' +
    ic('star') +
    '<span>Tiềm năng</span></button>' +
    '<button data-tab="hh" class="' +
    (S.tab === 'hh' ? 'on' : '') +
    '">' +
    ic('coin') +
    '<span>Hoa hồng</span></button>';
  tinhKQ();
  layer.innerHTML = S.welcome
    ? sWelcome()
    : S.add
      ? sAdd()
      : S.cf
        ? sCan()
        : S.log
          ? sLog()
          : S.hand
            ? sHand()
            : S.help
              ? sHelp()
              : S.chat
                ? sChat()
                : '';
  var cb = document.getElementById('chatbox');
  if (cb) cb.scrollTop = cb.scrollHeight;
  var sh2 = layer.querySelector('.sheet');
  if (sh2 && shK === render.shK) sh2.scrollTop = shY;
  render.shK = shK;
  if (scK === render.scK) scr.scrollTop = scY;
  render.scK = scK;
  placeTour();
}

function toast(t) {
  render();
  var el = document.getElementById('toastL');
  el.innerHTML = '<div class="toast" role="status">' + esc(t) + '</div>';
  clearTimeout(toast.t);
  toast.t = setTimeout(function () {
    el.innerHTML = '';
  }, 2800);
}

function feedPush(t, w) {
  try {
    parent.FEED.unshift({ t: t, w: w });
  } catch (_) {}
}

function keepText() {
  if (S.cf)
    [].forEach.call(layer.querySelectorAll('[data-cfi]'), function (el) {
      S.cf[el.dataset.cfi] = el.value;
    });
  var ci = document.getElementById('chatin');
  if (ci) S.chatText = ci.value;
  var ap = document.getElementById('aphone'),
    an = document.getElementById('aname');
  if (ap) S.add.phone = ap.value;
  if (an) S.add.name = an.value;
  var ad = document.getElementById('ada');
  if (ad) S.add.da = ad.value;
  if (!S.log) return;
  var cbi = document.getElementById('cb');
  if (cbi) S.log.cb = cbi.value;
  var g = document.getElementById('guess');
  if (g) S.log.guess = g.value;
  var a = document.getElementById('said'),
    w = document.getElementById('when'),
    l = document.getElementById('loan');
  var gi = document.getElementById('gia');
  if (gi) S.log.gia = gi.value;
  if (a) S.log.said = a.value;
  if (w) S.log.when = w.value;
  if (l) S.log.loan = l.value;
  var tr = document.getElementById('tra');
  if (tr) S.log.tra = tr.value;
}
export { feedPush, keepText, render, toast };
