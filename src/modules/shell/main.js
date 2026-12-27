import '../../shared/shared.css';
import './shell.css';
import { sharedBook } from '../../shared/book/index.js';
import { BOOK_URL, FEEDBACK_PAGE } from '../../shared/config.js';
import { houseDrawing } from '../../shared/widgets/house.js';

// Read by the owner and sale frames through window.parent.
Object.assign(window, { book: sharedBook, BOOK_URL, FEED: [], inbox: { sale: [], lead: [] }, showLogin: () => show('login') });

const el = (id) => document.getElementById(id);
const login = el('login');
let ownerSeen = false;

function show(id) {
  for (const x of ['login', 'f-owner', 'f-sale', 'f-customer']) el(x).style.display = x !== id ? 'none' : x === 'login' ? 'flex' : 'block';
}

const openFrame = (name) =>
  new Promise((done) => {
    const frame = el(`f-${name}`);
    frame.addEventListener('load', done, { once: true });
    frame.src = `/${name}.html`;
  });

login.addEventListener('click', (e) => {
  const role = e.target.closest('[data-role]')?.dataset.role;
  if (!role) return;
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
});

el('skyline').innerHTML =
  houseDrawing(4, 9, 3, '') + houseDrawing(11, 15, 3, 'Tòa nhà sáng đèn') + houseDrawing(5, 8, 2, '') + houseDrawing(6, 12, 3, '');
el('feedback').href = FEEDBACK_PAGE;
show('login');

// index.html starts with the role buttons locked (class "locked"). They open when both screens and the book are ready.
await Promise.all([openFrame('owner'), openFrame('sale')]);
// With a saved book, sync opens them once it has arrived. Never before, or people would see sample data.
if (BOOK_URL) (await import('./sync.js')).startSync();
else login.classList.remove('locked');
