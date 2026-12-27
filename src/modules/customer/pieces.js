/* The building blocks of every customer page. Each one returns HTML. What the server sent is already safe to show.
   One page holds everything: pictures, the price, the one thing to do now, and lines that open where they are. */
import { escapeHtml } from '../../shared/escape-html.js';
import { standInPictures } from '../../shared/book/stand-in-photos.js';
import { icon } from './icons.js';
import { linkPhoto } from './link-photos.js';
import { formatDate, formatMoment, formatTime, formatWeekday } from './moments.js';
import { exactMoney, monthlyPayment } from './rules.js';

export const NOTHING_YET = 'Chưa có thông tin này';
export const lowerFirst = (text) => String(text).charAt(0).toLowerCase() + String(text).slice(1);
const attributes = (data) =>
  Object.entries(data)
    .map(([name, value]) => `data-${name}="${value}"`)
    .join(' ');

/* ---- Buttons. The data of an action comes from what the server sent, never from typed words. ---- */

const button = (kind, id, text, data, iconName = '') =>
  `<button type="button" class="${kind}-button" id="${id}" ${attributes(data)}>${iconName ? icon(iconName, 22) : ''}${text}</button>`;
export const main = (id, text, data, iconName = 'check') => button('main', id, text, data, iconName);
export const second = (id, text, data, iconName) => button('second', id, text, data, iconName);
export const quiet = (id, text, data) => button('quiet', id, text, data);
export const pair = (...buttons) => `<div class="pair">${buttons.join('')}</div>`;
export const pressed = (id, text, isPressed, data) =>
  `<button type="button" id="${id}" ${attributes(data)} aria-pressed="${Boolean(isPressed)}">${text}</button>`;

/** The second question before a step that cannot be taken back with one press. */
export const sureBox = (id, question, yes, data) =>
  `<div class="sure" role="group" aria-label="${question}"><p>${question}</p>${pair(quiet(id, 'Thôi', { ask: id }), second(`${id}-yes`, yes, data))}</div>`;
export const askTwice = (state, id, text, question, yes, data) =>
  state.asking === id ? sureBox(id, question, yes, data) : quiet(id, text, { ask: id });

/* ---- Lines that open where they are ---- */

export const tone = (kind, text) => `<span class="tone ${kind}">${text}</span>`;
/** value: what stands at the end of the line while it is closed. kind: done, waiting or needed. */
export const part = (state, { id, iconName, title, value = '', kind = '', body }) =>
  `<details id="${id}" ${state.open.has(id) ? 'open' : ''}><summary><span class="round">${icon(iconName, 22)}</span><b>${title}</b><span class="value ${kind}">${value}</span>${icon('next', 18)}</summary><div>${body}</div></details>`;
export const parts = (state, items) => (items.length ? `<div class="parts">${items.map((item) => part(state, item)).join('')}</div>` : '');
export const bill = (rows) =>
  `<dl>${rows
    .filter(([, value]) => value)
    .map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`)
    .join('')}</dl>`;

/* ---- The one thing to do now ---- */

/** kind: "gold" when it is the person's turn, otherwise plain. */
export const nowCard = ({ kind = '', label = '', title, text = '', more = '' }) =>
  `<section class="now ${kind}" id="now">${label}<h2>${title}</h2>${text ? `<p>${text}</p>` : ''}${more}</section>`;
export const actionBar = (action) => (action ? `<div class="action-bar">${action}</div>` : '');

/* ---- Pictures and the price ---- */

/** Real photos when the agent took some. Until then borrowed ones, which say so and name the author. */
export function gallery(home) {
  const real = home.photos ?? [];
  const borrowed = real.length ? [] : standInPictures(home);
  const figures = real.length
    ? real.map((id, index) => [linkPhoto(id, 'full', `Ảnh nhà ${index + 1}`), 'Ảnh'])
    : borrowed.map(({ address, name }) => [`<img src="${address}" alt="${name}">`, name]);
  return `<div class="gallery-box"><div class="pictures" id="gallery" tabindex="0" aria-label="Ảnh nhà, vuốt ngang">${figures
    .map(([image, name], index) => `<figure>${image}<figcaption>${name} · ${index + 1}/${figures.length}</figcaption></figure>`)
    .join('')}</div></div>`;
}
/** Small pictures: a press shows that one big. list: { image, name }. */
export const thumbs = (list) =>
  list.length > 1
    ? `<div class="thumbs">${list.map(({ image, name }, index) => `<button type="button" data-picture="${index}" aria-label="Xem ${name}">${image}</button>`).join('')}</div>`
    : '';
export const homeThumbs = (home) =>
  thumbs(
    home.photos?.length
      ? home.photos.map((id, index) => ({ image: linkPhoto(id, 'small', ''), name: `ảnh ${index + 1}` }))
      : standInPictures(home).map(({ address, name }) => ({ image: `<img src="${address}" alt="">`, name: name.toLowerCase() })),
  );
/** Shows the picture that was pressed. Returns false when the press was for something else. */
export function pressThumb(button) {
  if (button.dataset.picture === undefined) return false;
  const pictures = document.querySelector('.pictures');
  pictures.scrollTo({ left: pictures.children[+button.dataset.picture].offsetLeft, behavior: 'smooth' });
  pictures.scrollIntoView({ block: 'nearest' });
  return true;
}

const COMPARED = [
  ['Giá', ({ price }) => (price ? exactMoney(price) : '')],
  ['Diện tích', ({ area }) => area && `${area} m²`],
  ['Phòng ngủ', ({ rooms }) => rooms],
  ['Hướng', ({ direction }) => direction],
  ['Đường vào', ({ frontage }) => frontage],
];
/** Two homes side by side, only by what the book really holds. */
export const compareTable = (mine, other) =>
  `<table><thead><tr><th scope="col"><span class="unseen">So gì</span></th><th scope="col">Căn này</th><th scope="col">${other.district || 'Căn kia'}</th></tr></thead><tbody>${COMPARED.map(
    ([name, read]) => [name, read(mine), read(other)],
  )
    .filter(([, one, two]) => one || two)
    .map(([name, one, two]) => `<tr><th scope="row">${name}</th><td>${one || 'Chưa ghi'}</td><td>${two || 'Chưa ghi'}</td></tr>`)
    .join('')}</tbody></table>`;

/** One short line. A press shows who took the pictures: their licence asks for the name. */
export function creditLine(pictures) {
  const authors = new Map(pictures.map(({ credit, page }) => [credit, page]));
  return `<details class="credit" id="picture-credits"><summary>Ảnh minh họa, chưa phải căn này</summary><p>Nguồn: ${[...authors].map(([credit, page]) => `<a href="${escapeHtml(page)}" target="_blank" rel="noopener">${escapeHtml(credit)}</a>`).join('; ')}</p></details>`;
}
export function photoCredits(home) {
  if (home.photos?.length) return '';
  return creditLine(standInPictures(home));
}

const STEPS = ['Tìm nhà', 'Xem nhà', 'Đặt cọc', 'Giấy tờ', 'Nhận nhà'];
export const stepLine = (current) =>
  `<ol class="steps" aria-label="Bước ${Math.min(current + 1, STEPS.length)} trên ${STEPS.length}">${STEPS.map((name, index) => `<li class="${index < current ? 'done' : index === current ? 'now' : ''}">${name}</li>`).join('')}</ol>`;
export const factsOf = (home) =>
  [home.area && `${home.area} m²`, home.rooms && `${home.rooms} phòng ngủ`, home.toilet && `${home.toilet} nhà vệ sinh`]
    .filter(Boolean)
    .join(' · ');
export const priceText = (price, isRental) => (price ? `${exactMoney(price)}${isRental ? '/tháng' : ''}` : 'Chưa ghi giá');
export const priceCard = ({ price, name, facts, steps = '' }) =>
  `<section class="price-card"><p class="price">${price}</p><p><b>${name}</b></p><p class="soft">${facts}</p>${steps}</section>`;

/* ---- Times ---- */

export const dayTimes = (moments, draw) => {
  const days = new Map();
  for (const moment of moments) days.set(moment.slice(0, 10), [...(days.get(moment.slice(0, 10)) ?? []), moment]);
  return [...days]
    .map(([day, times]) => `<h3>${formatWeekday(day)}, ${formatDate(day)}</h3><div class="times">${times.map(draw).join('')}</div>`)
    .join('');
};
export const momentId = (name, moment) => `${name}-${moment.replace(/\D/g, '')}`;
export const pickTime = (moments, name) =>
  dayTimes(moments, (at) => pressed(momentId(name, at), formatTime(at), false, { action: 'bookViewing', at }));
/** "9:30, Chủ nhật 03/01" */
export const whenText = (at) => {
  const [day, time] = formatMoment(at).split(', ');
  return `${time}, ${day} ${formatDate(at)}`;
};

/* ---- Papers ---- */

const PAPERS = {
  planning: ['Quy hoạch', 'Có vướng đất làm đường không'],
  title: ['Sổ hồng', 'Ai là chủ thật của căn nhà'],
  mortgage: ['Thế chấp ngân hàng', 'Nhà có đang vướng nợ không'],
};
const PAPER_STATES = { done: ['done', 'Xong'], waiting: ['waiting', 'Đang chờ'], problem: ['needed', 'Đang vướng'] };
export function papersPart(papers, advice = '') {
  const left = papers.filter(({ state }) => state !== 'done').length;
  const isStuck = papers.some(({ state }) => state === 'problem');
  const [kind, value] = isStuck
    ? ['needed', 'Đang vướng']
    : left
      ? ['waiting', `Còn chờ ${left} giấy`]
      : ['done', `Đủ ${papers.length} giấy`];
  const lines = papers.map(({ id, state, checkedOn }) => {
    const [tint, word] = PAPER_STATES[state];
    return `<li><span><b>${PAPERS[id][0]}</b><span class="soft">${checkedOn ? `Kiểm ngày ${formatDate(checkedOn)}` : PAPERS[id][1]}</span></span>${tone(tint, word)}</li>`;
  });
  return { id: 'papers', iconName: 'paper', title: 'Giấy tờ', value, kind, body: `${advice}<ul class="papers">${lines.join('')}</ul>` };
}

/* ---- How to pay: all at once, or with a loan tried out with one slider ---- */

const LOAN = { years: 20, rate: 9 };
const mostOwn = (price) => Math.floor(price / 100) * 100;
export const firstOwn = (price) => Math.min(mostOwn(price), Math.max(100, Math.round(price / 300) * 100)); // about a third
export const paymentText = (price, own) => exactMoney(Math.round(monthlyPayment(price - own, LOAN.years, LOAN.rate) * 10) / 10);
const PAY_NAMES = { once: 'Trả một lần', loan: 'Vay ngân hàng' };
/** pay: "once", "loan" or "" while nobody chose. Nobody is taken for someone who needs a loan. */
export function payChoice({ price, total, pay, own }) {
  const buttons = Object.entries(PAY_NAMES).map(([way, name]) => pressed(`pay-${way}`, name, pay === way, { pay: way }));
  const once = `<p>Bạn cần sẵn <b>${exactMoney(total)}</b>.</p><p class="soft">Không tốn lãi, và bớt được bước chờ ngân hàng.</p>`;
  const loan = `<label for="own">Bạn có sẵn <output id="own-text" for="own">${exactMoney(own)}</output></label>
  <input type="range" id="own" min="0" max="${mostOwn(price)}" step="100" value="${own}"><p class="monthly">Mỗi tháng trả khoảng <b id="payment">${paymentText(price, own)}</b></p>
  <p class="soft">Ước tính, vay ${LOAN.years} năm, lãi ${LOAN.rate}% một năm.</p>`;
  return `<div id="pay"><h3>Bạn trả thế nào?</h3><div class="times two">${buttons.join('')}</div>${pay === 'once' ? once : pay === 'loan' ? loan : ''}</div>`;
}

/* ---- The page itself ---- */

/** top: pictures. side: the price and the one thing to do. rest: everything that opens. */
export const page = ({ greeting, pictures, side, action = '', rest }) =>
  `<header class="person-bar"><h1>${greeting}</h1><button type="button" id="help" data-help="open" aria-label="Cách dùng">${icon('help', 25)}</button></header>
  <div class="page person-page">${pictures}<div class="side">${side}${actionBar(action)}</div><div class="rest">${rest}</div></div>`;
