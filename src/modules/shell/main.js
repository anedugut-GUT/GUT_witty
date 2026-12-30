import '../../shared/shared.css';
import './shell.css';
import { sharedBook } from '../../shared/book/index.js';
import { BOOK_URL } from '../../shared/config.js';
import { watchBackButton } from '../../shared/back-button.js';
import { fitPhone } from '../../shared/fit-phone.js';
import { describePerson, listPeople, openAs } from './try-customer.js';
import { askAgain, isGoogleKnown, rememberGoogle, showSignIn, signOut } from './sign-in.js';
import { houseDrawing } from '../../shared/widgets/house.js';

// Read by the owner and sale frames through window.parent.
Object.assign(window, { book: sharedBook, BOOK_URL, FEED: [], inbox: { sale: [], lead: [] }, person: null, showLogin });

const el = (id) => document.getElementById(id);
const login = el('login');
let ownerSeen = false;

function show(id) {
  el('customer-bar').hidden = id !== 'f-customer' || !el('customer-bar').textContent.trim();
  if (id !== 'f-sale') el('f-sale').contentWindow?.dropListening?.();
  for (const x of ['login', 'f-owner', 'f-sale', 'f-customer']) el(x).style.display = x !== id ? 'none' : x === 'login' ? 'flex' : 'block';
}

const openFrame = (name) =>
  new Promise((done) => {
    const frame = el(`f-${name}`);
    frame.addEventListener('load', done, { once: true });
    frame.src = `/${name}.html`;
  });

/* Actions of the frames that need the server. On sample data they only change what is on screen. */
window.removePhoto = async (home, photo) => {
  if (BOOK_URL) return (await import('./sync.js')).removePhoto(home, photo);
  home.photos = home.photos.filter((other) => other !== photo);
};
const NOT_SAVED_HERE = 'Bản chạy thử trên máy không tạo được link.';
window.makeLink = async (target) => (BOOK_URL ? (await import('./sync.js')).makeLink(target) : { error: NOT_SAVED_HERE });
window.closeLinks = async (target) => (BOOK_URL ? (await import('./sync.js')).closeLinks(target) : NOT_SAVED_HERE);
window.saveDeparture = async (name, change) => {
  if (BOOK_URL) return (await import('./sync.js')).saveDeparture(name, change);
  Object.assign(sharedBook.STAFF_BY_NAME[name], { leftOn: change.isBack ? null : sharedBook.TODAY, leftReason: change.reason || '' });
};

/* Only for the owner who signed in. */
const NEEDS_SERVER = { error: 'Bản chạy thử trên máy chưa có phần này.' };
window.deleteCustomer = async (id) => (BOOK_URL ? (await import('./sync.js')).deleteCustomer(id) : NEEDS_SERVER);
window.listWords = async () => (BOOK_URL ? (await import('./sync.js')).listWords() : NEEDS_SERVER);
window.decideWord = async (id, isSamePerson) => (BOOK_URL ? (await import('./sync.js')).decideWord(id, isSamePerson) : NEEDS_SERVER);
window.agentChecks = async () => (BOOK_URL && window.person ? (await import('./sync.js')).agentChecks() : NEEDS_SERVER);
window.listCopies = async () => (BOOK_URL ? (await import('./sync.js')).listCopies() : NEEDS_SERVER);
window.restoreCopy = async (id) => (BOOK_URL ? (await import('./sync.js')).restoreCopy(id) : NEEDS_SERVER);

/* Only for an agent who signed in: the number of one customer to dial, and asking the owner for a customer. */
window.askPhone = async (customerId) => (await import('./sync.js')).askPhone(customerId);
window.requestCustomer = async (phone) => (await import('./sync.js')).requestCustomer(phone);

/** The button in the corner: back to the choice of screens, or out when someone signed in. */
function showLogin(isCustomerScreen = false) {
  if (window.person && !isCustomerScreen) signOut();
  else show('login');
}

const roleButton = (role) => login.querySelector(`[data-role=${role}]`);

/* Someone who signed in sees only their own screen. A sale works under their own name. */
function welcome(person) {
  el('no-lock').hidden = true;
  window.person = person;
  roleButton('owner').hidden = person.role !== 'owner';
  roleButton('sale').hidden = person.role !== 'sale';
  if (person.role === 'sale') el('f-sale').contentWindow.signInAs(person.name);
  openRole(person.role);
}

/* Nobody signed in, or this person may not come in. The customer sample stays open to all. */
async function askToSignIn(reason, message, email) {
  if (!el('sign-in').hidden) return; // the book is asked for again now and then; the button must stay as it is under a finger
  el('no-lock').hidden = true;
  for (const role of ['owner', 'sale']) roleButton(role).hidden = true;
  el('sign-in').hidden = false;
  el('sign-in-link').hidden = true;
  if (await showSignIn({ place: el('google-part'), message: el('sign-in-reason'), who: el('who') }, reason, message, email)) return;
  // No Google: the way through Cloudflare Access.
  el('sign-in-reason').textContent = message;
  // Locked or not on the list: signing in again with the same email would not help, so offer another one.
  if (reason !== 'needed') {
    el('sign-in-link').href = '/cdn-cgi/access/logout';
    el('sign-in-link').querySelector('b').textContent = 'Dùng email khác';
  }
  el('sign-in-link').hidden = false;
  login.classList.remove('locked');
}

login.addEventListener('click', (e) => {
  const { role } = e.target.closest('[data-role]')?.dataset ?? {};
  if (role === 'customer') openCustomer('/start.html', 'Khách');
  else if (role) openRole(role);
});

/** The customer pages, always from the start: a new code in the same address would not load the page again. */
function openCustomer(address, title) {
  el('customer-bar').querySelector('span').textContent = title;
  const frame = el('f-customer').cloneNode();
  frame.src = address;
  el('f-customer').replaceWith(frame);
  show('f-customer');
}

/* While nobody has to sign in, "Nhà của tôi" also lends people from the book to look as. The customer page asks for them. */
const isTrial = () => Boolean(BOOK_URL) && !window.person && el('sign-in').hidden;
window.listTryPeople = () => (isTrial() ? listPeople(sharedBook).map((person) => describePerson(sharedBook, person)) : []);
window.openPerson = async (id) => {
  const person = isTrial() && listPeople(sharedBook).find((other) => other.id === id);
  const address = person && (await openAs(person));
  // Somebody who went back to the choice of roles while waiting stays there.
  if (address && el('f-customer').style.display !== 'none') openCustomer(address, person.text);
  return Boolean(address);
};
el('customer-bar')
  .querySelector('button')
  .addEventListener('click', async () => {
    show('login');
    if (BOOK_URL) (await import('./sync.js')).refreshBook();
  });

const isOpen = (id) => el(id).style.display !== 'none';
const backButton = watchBackButton({
  askScreen: () => ['f-owner', 'f-sale'].some((id) => isOpen(id) && el(id).contentWindow.goBackOneStep?.()),
  // From the first tab back to the choice of roles. Somebody who signed in has only one role, so for them the next press leaves.
  leave: () => window.person || show('login'),
});
// A press on the screen is what lets a browser keep the extra step.
for (const id of ['f-owner', 'f-sale'])
  el(id).addEventListener('load', () => el(id).contentWindow.addEventListener('click', backButton.arm, { capture: true }));

function openRole(role) {
  backButton.arm();
  show(`f-${role}`);
  const frame = el(`f-${role}`).contentWindow;
  if (role === 'sale') {
    frame.refresh();
    return;
  }
  frame.switchTab('overview');
  if (!ownerSeen) {
    ownerSeen = true;
    setTimeout(() => frame.startTour(), 450);
  }
}

el('skyline').innerHTML =
  houseDrawing(4, 9, 3, '') + houseDrawing(11, 15, 3, 'Tòa nhà sáng đèn') + houseDrawing(5, 8, 2, '') + houseDrawing(6, 12, 3, '');
// Somebody signed in with Google here before: no choice of roles while the book is on its way.
if (BOOK_URL && isGoogleKnown()) document.body.classList.add('google');
fitPhone();
show('login');

// index.html starts with the role buttons locked (class "locked"). They open when both screens and the book are ready.
await Promise.all([openFrame('owner'), openFrame('sale')]);
// With a saved book, sync opens them once it has arrived. Never before, or people would see sample data.
if (BOOK_URL) (await import('./sync.js')).startSync({ welcome, askToSignIn, askAgain, onOpenBook: () => rememberGoogle(false) });
else login.classList.remove('locked');
