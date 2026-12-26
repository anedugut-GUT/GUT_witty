import '../../shared/shared.css';
import './shell.css';
import { CTY } from '../../shared/book/index.js';
import { CAU_NOI, FEEDBACK_PAGE } from '../../shared/config.js';
import { nha } from '../../shared/widgets/house.js';

// Read by the owner and sale frames through window.parent.
Object.assign(window, { CTY, CAU_NOI, FEED: [], HOP: { sale: [], lead: [] }, showLogin: () => show('login') });

const el = (id) => document.getElementById(id);
const login = el('login');
let ownerSeen = false;

function show(id) {
  for (const x of ['login', 'f-owner', 'f-sale']) el(x).style.display = x !== id ? 'none' : x === 'login' ? 'flex' : 'block';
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
  const frame = el(`f-${role}`).contentWindow;
  if (role === 'sale') {
    frame.refresh();
    return;
  }
  frame.switchTab('home');
  if (!ownerSeen) {
    ownerSeen = true;
    setTimeout(() => frame.startTour(), 450);
  }
});

el('toa').innerHTML = nha(4, 9, 3, '') + nha(11, 15, 3, 'Tòa nhà sáng đèn') + nha(5, 8, 2, '') + nha(6, 12, 3, '');
el('feedback').href = FEEDBACK_PAGE;
show('login');

// index.html starts with the role buttons locked (class "cho"). They open when both screens and the book are ready.
await Promise.all([openFrame('owner'), openFrame('sale')]);
// With a saved book, sync opens them once it has arrived. Never before, or people would see sample data.
if (CAU_NOI) (await import('./sync.js')).NOI.batDau();
else login.classList.remove('cho');
