import '../../shared/shared.css';
import './shell.css';
import { sharedBook } from '../../shared/book/index.js';
import { BOOK_URL } from '../../shared/config.js';
import { fitPhone } from '../../shared/fit-phone.js';
import { listPeople, openAs } from './try-customer.js';
import { houseDrawing } from '../../shared/widgets/house.js';

// Read by the owner and sale frames through window.parent.
Object.assign(window, { book: sharedBook, BOOK_URL, FEED: [], inbox: { sale: [], lead: [] }, person: null, showLogin });

const el = (id) => document.getElementById(id);
const login = el('login');
let ownerSeen = false;

function show(id) {
  // Someone new has pages for a computer as well. The other customer screens stay a phone.
  const isNewCustomer = id === 'f-customer' && el(id).src.includes('/start');
  document.querySelector('.phone').classList.toggle('wide', id === 'login' || isNewCustomer);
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

/** The button in the corner: back to the choice of screens, or out when someone signed in. */
function showLogin(isCustomerScreen = false) {
  if (window.person && !isCustomerScreen) location.assign('/cdn-cgi/access/logout');
  else show('login');
}

const roleButton = (role) => login.querySelector(`[data-role=${role}]`);

/* Someone who signed in sees only their own screen. A sale works under their own name. */
function welcome(person) {
  window.person = person;
  roleButton('owner').hidden = person.role !== 'owner';
  roleButton('sale').hidden = person.role !== 'sale';
  if (person.role === 'sale') el('f-sale').contentWindow.signInAs(person.name);
  openRole(person.role);
}

/* Nobody signed in, or this person may not come in. The customer sample stays open to all. */
function askToSignIn(reason, message) {
  for (const role of ['owner', 'sale']) roleButton(role).hidden = true;
  el('sign-in-reason').textContent = message;
  // Locked or not on the list: signing in again with the same email would not help, so offer another one.
  if (reason !== 'needed') {
    el('sign-in-link').href = '/cdn-cgi/access/logout';
    el('sign-in-link').querySelector('b').textContent = 'Dùng email khác';
  }
  el('sign-in').hidden = false;
  login.classList.remove('locked');
}

login.addEventListener('click', (e) => {
  const { role, person } = e.target.closest('[data-role], [data-person]')?.dataset ?? {};
  if (person) openPerson(person);
  else if (role === 'customer' && isTrial()) choosePerson(true);
  else if (role) openRole(role);
});

/* While nobody has to sign in, the role "Khách" is a person from the book. */
const isTrial = () => Boolean(BOOK_URL) && !window.person && el('sign-in').hidden;
let people = [];

function choosePerson(isChoosing) {
  people = isChoosing ? listPeople(sharedBook) : [];
  const rows = people.map(({ id, text }) => `<button data-person="${id}">${text}</button>`);
  el('people').innerHTML = rows.join('');
  for (const id of ['people', 'people-back']) el(id).hidden = !isChoosing;
  login.classList.toggle('choosing', isChoosing);
  el('title').textContent = isChoosing ? 'Bạn là khách nào?' : 'Sổ khách chung';
  (isChoosing ? el('people').querySelector('button') : roleButton('customer')).focus();
}

async function openPerson(id) {
  const person = people.find((other) => other.id === id);
  el('people').setAttribute('aria-busy', true);
  const address = await openAs(person);
  el('people').removeAttribute('aria-busy');
  const bar = el('customer-bar');
  bar.querySelector('span').textContent = address ? person.text : 'Bản mẫu';
  // A new code in the same address does not load the page again, so every person gets a frame of their own.
  const frame = el('f-customer').cloneNode();
  frame.src = address || '/customer.html';
  el('f-customer').replaceWith(frame);
  choosePerson(false);
  show('f-customer');
}
el('people-back').addEventListener('click', () => choosePerson(false));
el('customer-bar')
  .querySelector('button')
  .addEventListener('click', async () => {
    show('login');
    if (BOOK_URL) (await import('./sync.js')).refreshBook();
  });

function openRole(role) {
  show(`f-${role}`);
  if (role === 'customer') {
    // This sample does not use the book, so it loads only when someone opens it.
    if (!el('f-customer').src) openFrame('customer');
    return;
  }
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
fitPhone();
show('login');

// index.html starts with the role buttons locked (class "locked"). They open when both screens and the book are ready.
await Promise.all([openFrame('owner'), openFrame('sale')]);
// With a saved book, sync opens them once it has arrived. Never before, or people would see sample data.
if (BOOK_URL) (await import('./sync.js')).startSync({ welcome, askToSignIn });
else login.classList.remove('locked');
