/* The screens of someone new: hello, the list of homes, one home, and the time to see it. Each returns HTML.
   One screen, one main button. Everything about a home stands on its own page and opens where it is. */
import { CUSTOMER_API } from '../../shared/config.js';
import { escapeHtml } from '../../shared/escape-html.js';
import { icon } from '../customer/icons.js';
import { formatDate, formatTime, formatWeekday } from '../customer/moments.js';
import { photo } from '../customer/parts.js';
import { compareTable, payChoice, thumbs, tone } from '../customer/pieces.js';
import { exactMoney } from '../customer/rules.js';
import { findHomes, groupByDay, listChoices, picturesOf } from './homes.js';
import { bottomBar } from './new-customer.js';
import { CHANNELS, WISHES, showPhone } from './form.js';

const NOTHING_YET = 'Chưa có thông tin này';
const priceText = (home) => `${exactMoney(home.price)}${home.wish === 'rent' ? '/tháng' : ''}`;
const nameOf = (home) => escapeHtml(home.name || home.district || home.id);
const factsOf = (home) =>
  [home.area && `${home.area} m²`, home.rooms && `${home.rooms} phòng ngủ`, home.toilet && `${home.toilet} nhà vệ sinh`]
    .filter(Boolean)
    .map(escapeHtml)
    .join(' · ');
const backTo = (address, text) => `<a class="back" href="${address}" aria-label="${text}">${icon('back', 24)}</a>`;
const topBar = (title, address) => `<div class="top-bar">${backTo(address, 'Quay lại')}<h1 tabindex="-1">${title}</h1><span></span></div>`;
const lines = (rows) =>
  `<dl>${rows
    .filter(([, value]) => value)
    .map(([name, value]) => `<div><dt>${escapeHtml(name)}</dt><dd>${escapeHtml(value)}</dd></div>`)
    .join('')}</dl>`;
export const momentText = (moment) => `${formatTime(moment)}, ${formatWeekday(moment)} ${formatDate(moment)}`;

/* ---- Hello: what this is and how it goes ---- */

const WAYS = [
  ['house', 'Xem ảnh, giá và giấy tờ'],
  ['living', 'Tự chọn giờ đi xem'],
  ['bedroom', 'Một sale lo cho bạn tới khi nhận nhà'],
];
export const drawHello = () => `<div class="hello"><div class="cover">${photo('city', 'Thành phố bên sông')}</div>
  <div class="hello-text"><h1 tabindex="-1">Tìm nhà, có người lo cùng bạn</h1><ul>${WAYS.map(([name, text]) => `<li>${photo(name, '')}<b>${text}</b></li>`).join('')}</ul>
  <a class="main-button" id="go-buy" href="#buy">Mua nhà</a><a class="second-button" id="go-rent" href="#rent">Thuê nhà</a>
  <a class="quiet-button" id="go-homestay" href="#homestay">${WISHES.homestay.title}</a></div></div>${bottomBar('/start')}`;

/* ---- The list ---- */

const CHOICE_NAMES = { area: 'Khu nào', budget: 'Tầm giá', rooms: 'Phòng' };
const picker = (field, options, chosen) =>
  `<label class="picker ${chosen ? 'chosen' : ''}"><span class="unseen">${CHOICE_NAMES[field]}</span><select id="pick-${field}" data-filter="${field}"><option value="">${CHOICE_NAMES[field]}</option>${options
    .map(([value, text]) => `<option value="${escapeHtml(value)}" ${value === chosen ? 'selected' : ''}>${escapeHtml(text)}</option>`)
    .join('')}</select></label>`;

const homeCard = (home) => {
  const [first] = picturesOf(home, 'small');
  return `<a class="home-card" href="#home=${home.id}"><span class="picture"><img src="${first.address}" alt="" loading="lazy">${first.credit ? `<small>Ảnh minh họa · ${escapeHtml(first.credit)}</small>` : ''}</span>
  <span class="words"><b>${priceText(home)}</b><strong>${nameOf(home)}</strong><span class="soft">${factsOf(home)}</span></span></a>`;
};
const wishSwitch = (wish) =>
  `<div class="switch" role="group" aria-label="Mua hay thuê">${[
    ['buy', 'Mua'],
    ['rent', 'Thuê'],
  ]
    .map(([value, text]) => `<a href="#${value}" ${value === wish ? 'aria-current="true"' : ''}>${text}</a>`)
    .join('')}</div>`;
const askForHelp = (wish) =>
  `<a class="help-row" href="#ask-${wish}"><span class="round">${icon('message', 22)}</span><span><b>Chưa thấy căn ưng ý?</b><span class="soft">Để lại số, sale tìm giúp bạn</span></span>${icon('next', 20)}</a>`;

export function drawList({ homes, wish, filter }) {
  const choices = listChoices(homes, wish);
  const found = findHomes(homes, wish, filter);
  const isFiltered = Object.values(filter).some(Boolean);
  return `<div class="page"><div class="list-top"><h1 tabindex="-1">${wish === 'buy' ? 'Mua nhà' : 'Thuê nhà'}</h1>${wishSwitch(wish)}<a class="how" href="#" aria-label="Xem cách tìm nhà">${icon('help', 24)}</a></div>
  <div class="pickers">${Object.entries(choices)
    .map(([field, options]) => picker(field, options, filter[field]))
    .join('')}</div>
  <p class="count" role="status">${found.length ? `${found.length} căn đang chào` : 'Chưa có căn nào đúng ý bạn'}</p>
  ${!found.length && isFiltered ? '<button class="second-button" id="clear-filter">Bỏ lọc, xem tất cả</button>' : ''}
  <div class="homes">${found.map(homeCard).join('')}</div>${askForHelp(wish)}</div>${bottomBar('/start')}`;
}

/* ---- One home ---- */

const STEPS = ['Tìm nhà', 'Xem nhà', 'Đặt cọc', 'Giấy tờ', 'Nhận nhà'];
const stepLine = (current) =>
  `<ol class="steps" aria-label="Bước ${current + 1} trên ${STEPS.length}">${STEPS.map((name, index) => `<li class="${index < current ? 'done' : index === current ? 'now' : ''}">${name}</li>`).join('')}</ol>`;

const PAPER_NAMES = {
  planning: ['Quy hoạch', 'Có vướng đất làm đường không'],
  title: ['Sổ hồng', 'Ai là chủ thật của căn nhà'],
  mortgage: ['Thế chấp ngân hàng', 'Nhà có đang vướng nợ không'],
};
const PAPER_STATES = { done: ['done', 'Xong'], waiting: ['waiting', 'Đang chờ'], problem: ['needed', 'Đang vướng'] };
const papersLeft = (papers) => papers.filter(({ state }) => state !== 'done').length;
const paperLines = (papers) =>
  `<ul class="papers">${papers
    .map(({ id, state }) => {
      const [name, meaning] = PAPER_NAMES[id];
      const [tone, text] = PAPER_STATES[state];
      return `<li><span><b>${name}</b><span class="soft">${meaning}</span></span><span class="tone ${tone}">${text}</span></li>`;
    })
    .join('')}</ul>${papersLeft(papers) ? '<p class="soft">Chưa đủ giấy thì khoan đưa tiền cọc cho ai.</p>' : ''}`;

const buyingMoney = ({ costs }, own, pay) =>
  `${lines([
    ['Giá nhà', exactMoney(costs.price)],
    ['Thuế sang tên', exactMoney(costs.registration)],
    ['Phí công chứng', exactMoney(costs.notary)],
    ['Tổng, ước tính', exactMoney(costs.total)],
  ])}${payChoice({ price: costs.price, total: costs.total, pay, own })}`;
const rentingMoney = ({ costs, leaseTerm }) =>
  lines([
    ['Tiền thuê', `${exactMoney(costs.rent)} một tháng`],
    [`Cọc ${costs.depositMonths ?? ''} tháng`, costs.deposit && exactMoney(costs.deposit)],
    ['Cần khi dọn vào', costs.moveInTotal && exactMoney(costs.moveInTotal)],
    ...costs.others.map(({ name, amount }) => [name, amount || NOTHING_YET]),
    ['Thuê ít nhất', leaseTerm],
  ]);

const part = (id, iconName, title, value, tone, body) =>
  `<details id="${id}"><summary><span class="round">${icon(iconName, 22)}</span><b>${title}</b><span class="value ${tone}">${escapeHtml(value)}</span>${icon('next', 18)}</summary><div>${body}</div></details>`;

/** The home of the same kind that is closest in price. */
const nearestTo = (home, homes) =>
  homes
    .filter(({ id, wish }) => wish === home.wish && id !== home.id)
    .sort((a, b) => Math.abs(a.price - home.price) - Math.abs(b.price - home.price))[0];
const escapeFacts = (home) =>
  Object.fromEntries(['district', 'direction', 'frontage', 'rooms', 'area'].map((field) => [field, escapeHtml(home[field])]));

function homeParts(home, own, pay, other) {
  const left = papersLeft(home.papers);
  const isStuck = home.papers.some(({ state }) => state === 'problem');
  const papersNow = isStuck
    ? ['Đang vướng', 'needed']
    : left
      ? [`Còn chờ ${left} giấy`, 'waiting']
      : [`Đủ ${home.papers.length} giấy`, 'done'];
  const area = encodeURIComponent(`${home.district}, Việt Nam`);
  const isBuying = home.wish === 'buy';
  return `<div class="parts">
  ${part(
    'part-place',
    'pin',
    'Vị trí và căn nhà',
    home.frontage || home.district,
    '',
    `${lines([
      ['Khu', home.district],
      ['Đường vào', home.frontage],
      ['Số tầng', home.floors],
      ['Hướng nhà', home.direction],
      ['Nội thất', home.furniture],
    ])}<p class="soft">Sale gửi số nhà khi chốt giờ xem.</p>${home.district ? `<a class="second-button" href="https://www.google.com/maps/search/?api=1&query=${area}" target="_blank" rel="noopener">Mở bản đồ khu này</a>` : ''}`,
  )}
  ${part('part-money', 'bank', isBuying ? 'Tổng tiền cần có' : 'Tiền khi dọn vào', isBuying ? exactMoney(home.costs.total) : home.costs.moveInTotal ? exactMoney(home.costs.moveInTotal) : 'Hỏi sale', '', isBuying ? buyingMoney(home, own, pay) : rentingMoney(home))}
  ${part('part-papers', 'paper', 'Giấy tờ', ...papersNow, paperLines(home.papers))}
  ${other ? part('part-compare', 'map', 'So với căn khác', other.district, '', `${compareTable({ ...escapeFacts(home), price: home.price }, { ...escapeFacts(other), price: other.price })}<a class="second-button" href="#home=${other.id}">Xem căn ${escapeHtml(other.district) || 'kia'}</a>`) : ''}
  <button id="share-home" type="button"><span class="round">${icon('message', 22)}</span><b>Gửi người nhà xem</b>${icon('next', 18)}</button></div>`;
}

export function drawHome({ home, homes, own, pay, reply, isSaved }) {
  const pictures = picturesOf(home, 'full');
  const isBorrowed = Boolean(pictures[0].credit);
  const credits = [...new Map(pictures.map((picture) => [picture.credit, picture])).values()];
  return `<div class="page home-page"><div class="gallery-box">${backTo(`#${home.wish}`, 'Về danh sách nhà')}<div class="pictures" tabindex="0" aria-label="Ảnh nhà, vuốt ngang">${pictures
    .map(
      ({ address, name }, index) =>
        `<figure><img src="${address}" alt="${name}" ${index ? 'loading="lazy"' : ''}><figcaption>${name} · ${index + 1}/${pictures.length}</figcaption></figure>`,
    )
    .join('')}</div></div>
  <div class="columns"><div><section class="price-card"><button type="button" class="save" id="save-home" aria-pressed="${isSaved}" aria-label="Lưu căn này">${icon('heart', 23)}</button><h1 tabindex="-1">${priceText(home)}</h1><p><b>${nameOf(home)}</b></p><p class="soft">${factsOf(home)}</p>${stepLine(0)}</section>
  ${thumbs(pictures.map(({ address, name }) => ({ image: `<img src="${address}" alt="">`, name: name.toLowerCase() })))}
  ${homeParts(home, own, pay, nearestTo(home, homes))}
  ${isBorrowed ? `<p class="soft credit">Ảnh minh họa, chưa phải căn này. Nguồn: ${credits.map(({ credit, page }) => `<a href="${escapeHtml(page)}" target="_blank" rel="noopener">${escapeHtml(credit)}</a>`).join('; ')}</p>` : ''}</div></div>
  ${reply ? `<p class="reply" role="status">${escapeHtml(reply)}</p>` : ''}
  <div class="action-bar"><a class="main-button" id="pick-time" href="#time=${home.id}">${icon('calendar', 22)}Chọn giờ xem</a></div></div>`;
}

/* ---- The time, and who comes ---- */

const problem = (state, field) =>
  state.problems[field] ? `<p class="problem" id="${field}-problem" role="alert">${icon('alert', 20)}${state.problems[field]}</p>` : '';
const choice = (state, field, value, text) =>
  `<button type="button" id="${field}-${value.replace(/\W/g, '')}" data-field="${field}" data-value="${escapeHtml(value)}" aria-pressed="${state[field] === value}">${text}</button>`;
const input = (state, field, label, attributes) =>
  `<label for="${field}">${label}</label><input id="${field}" name="${field}" value="${escapeHtml(state[field])}" ${attributes} ${state.problems[field] ? `aria-invalid="true" aria-describedby="${field}-problem"` : ''}>${problem(state, field)}`;

export const OTHER_TIME = 'other';
const timePicker = (state, home) =>
  `<section><h2>Bạn rảnh giờ nào?</h2>${groupByDay(home.freeTimes)
    .map(
      ([day, times]) =>
        `<h3>${formatWeekday(day)}, ${formatDate(day)}</h3><div class="times">${times.map((moment) => choice(state, 'time', moment, formatTime(moment))).join('')}</div>`,
    )
    .join(
      '',
    )}${home.freeTimes.length ? '' : '<p class="soft">Căn này chưa mở giờ nào.</p>'}<div class="times other">${choice(state, 'time', OTHER_TIME, 'Giờ khác, sale hẹn giúp tôi')}</div>${problem(state, 'time')}</section>`;

const smallHome = (home) => {
  const [first] = picturesOf(home, 'small');
  return `<section class="small-home"><img src="${first.address}" alt=""><span><b>${priceText(home)}</b><span class="soft">${nameOf(home)}</span>${first.credit ? `<small class="soft">Ảnh minh họa · ${escapeHtml(first.credit)}</small>` : ''}</span></section>`;
};

export const TRIAL_NOTE = `<p class="trial">${icon('alert', 22)}Bản thử, đừng ghi số thật. Dùng số mẫu như 0900 012 345.</p>`;
const personForm = (state) => `<section><h2>Sale gọi bạn là gì?</h2>
  <div id="trial-place">${state.isTrial ? TRIAL_NOTE : ''}</div>
  ${input(state, 'name', 'Tên của bạn', 'autocomplete="name" maxlength="60" placeholder="Ví dụ: Chị Hương"')}${input(state, 'phone', 'Số điện thoại', 'type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="0912 345 678"')}
  <h3 id="channel-title">Sale liên lạc bằng</h3><div class="times two" role="group" aria-labelledby="channel-title">${Object.entries(
    CHANNELS,
  )
    .map(([channel, text]) =>
      choice(state, 'channel', channel, text).replace(/id="channel-[^"]*"/, `id="channel-${channel === 'Zalo' ? 'zalo' : 'call'}"`),
    )
    .join('')}</div>${problem(state, 'channel')}
  <label class="agree"><input type="checkbox" id="isAgreed" ${state.isAgreed ? 'checked' : ''} ${state.problems.isAgreed ? 'aria-invalid="true" aria-describedby="isAgreed-problem"' : ''}><span>Công ty được giữ tên, số điện thoại và liên lạc với tôi về việc trên.</span></label>${problem(state, 'isAgreed')}
  <p class="soft">Công ty không bán số của bạn. <a href="/privacy" target="_blank">Cách giữ dữ liệu</a></p></section>
  <input class="trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
  ${state.failure ? `<p class="problem big" role="alert">${icon('alert', 22)}${escapeHtml(state.failure)}</p>` : ''}`;
const sendBar = (state, text) =>
  `<div class="action-bar"><button class="main-button" id="send" ${state.isSending ? 'aria-disabled="true"' : ''}>${state.isSending ? 'Đang gửi…' : text}</button></div>`;

export const sendText = ({ time }) =>
  time && time !== OTHER_TIME ? `Hẹn ${formatTime(time)}, ${formatWeekday(time)}` : 'Nhờ sale hẹn giờ';
export const drawTime = (
  state,
  home,
) => `<div class="page narrow">${topBar('Chọn giờ xem', `#home=${home.id}`)}<form novalidate>${smallHome(home)}${timePicker(state, home)}${personForm(state)}
  ${sendBar(state, sendText(state))}</form></div>`;

/** No home yet: say what you look for, an agent looks for it. Also for the owner of a homestay. */
export function drawAsk(state, wish) {
  const { title, budgets } = WISHES[wish];
  const budgetPart = budgets
    ? `<section><h2>${wish === 'rent' ? 'Tiền thuê' : 'Tầm giá'} <small>không bắt buộc</small></h2><div class="times wide">${Object.entries(
        budgets,
      )
        .map(([budget, text]) => choice(state, 'budget', budget, text))
        .join('')}</div></section>`
    : '';
  return `<div class="page narrow">${topBar(wish === 'homestay' ? title : 'Nhờ tìm nhà giúp', wish === 'homestay' ? '#' : `#${wish}`)}<form novalidate>${budgetPart}${personForm(state)}${sendBar(state, 'Gửi cho công ty')}</form></div>`;
}

/* ---- Sent ---- */

export function drawDone({ sent }) {
  const { home, time, phone, channel, wish } = sent;
  const isTimed = time && time !== OTHER_TIME;
  return `<div class="page narrow"><section class="done" role="status">${icon('check', 40)}<h1 tabindex="-1">Công ty đã nhận</h1>${isTimed ? `<p class="number">${momentText(time)}</p><p class="soft">Chờ sale chốt giờ này với bạn.</p>` : ''}
  <p>${home ? nameOf(home) : WISHES[wish].title}</p></section>
  <section><h2>Tiếp theo</h2><ol class="next"><li>${channel === 'Zalo' ? 'Sale nhắn Zalo' : 'Sale gọi'} số ${showPhone(phone)}${isTimed ? ' để chốt giờ' : ''}</li><li>Sale gửi bạn link riêng: chỗ gặp, giấy tờ, trả giá</li><li>Đi xem nhà, chưa phải trả tiền</li></ol></section>
  <a class="second-button" href="#${wish === 'rent' ? 'rent' : 'buy'}" id="more-homes">Xem thêm nhà</a><button type="button" class="quiet-button" id="again">Số sai, ghi lại</button></div>${bottomBar('/start')}`;
}

/* ---- Not there ---- */

export const drawWaiting = () =>
  `<div class="page narrow"><section class="done" role="status">${icon('clock', 34)}<h1 tabindex="-1">Đang tìm nhà</h1></section></div>${bottomBar('/start')}`;
export const drawFailed =
  () => `<div class="page narrow"><section class="done" role="alert">${icon('alert', 34)}<h1 tabindex="-1">Chưa mở được</h1><p>Kiểm tra mạng rồi bấm thử lại.</p></section>
  <button class="main-button" id="retry">Thử lại</button></div>${bottomBar('/start')}`;
export const drawGone = (
  wish,
) => `<div class="page narrow"><section class="done" role="status">${icon('home', 34)}<h1 tabindex="-1">Căn này không còn chào</h1><p>Có người đặt cọc trước rồi.</p></section>
  <a class="main-button" href="#${wish}">Xem căn khác</a></div>${bottomBar('/start')}`;
export const HAS_SERVER = Boolean(CUSTOMER_API);

/* ---- My homes ---- */

const creditLine = (credit) => (credit ? `<span class="soft small-credit">Ảnh minh họa · ${escapeHtml(credit)}</span>` : '');
const goneCard = `<section class="my-home"><span><b>Căn này không còn chào</b><span class="soft">Sale vẫn gọi bạn như đã hẹn.</span></span></section>`;
const myHomeCard = (home, { time, isSent }) => {
  const [first] = picturesOf(home, 'small');
  const isComing = time && time !== OTHER_TIME && new Date(time) > new Date();
  const state = !isSent ? tone('done', 'Đã lưu') : tone('waiting', isComing ? `Chờ sale chốt ${momentText(time)}` : 'Chờ sale gọi');
  return `<a class="my-home" href="#home=${home.id}"><img src="${first.address}" alt=""><span><b>${priceText(home)}</b><span class="soft">${nameOf(home)}</span>${state}${creditLine(first.credit)}</span></a>`;
};
/** people: made-up customers to look as, only while the book holds nobody real. { id, text, name, price, picture, credit } */
const tryPeople = (people) =>
  people.length
    ? `<h2 class="group-title">Xem thử khi đã là khách</h2><p class="soft">Người và nhà đều giả định.</p>${people
        .map(
          ({ id, text, name, price, picture, credit }) =>
            `<button type="button" class="my-home" data-person="${id}"><img src="${escapeHtml(picture)}" alt=""><span>${tone('done', escapeHtml(text))}<b>${escapeHtml(price)}</b><span class="soft">${escapeHtml(name)}</span>${creditLine(credit)}</span></button>`,
        )
        .join('')}<p class="problem" id="try-problem" role="alert" hidden>Chưa mở được. Bấm lại giúp mình.</p>`
    : '';
export function drawMine({ homes, mine, people }) {
  const cards = mine.map((saved) => [homes.find(({ id }) => id === saved.id), saved]).filter(([home, { isSent }]) => home || isSent);
  return `<div class="page narrow"><div class="list-top"><h1 tabindex="-1">Nhà của tôi</h1><span></span><a class="how" href="#" aria-label="Xem cách tìm nhà">${icon('help', 24)}</a></div>
  ${cards.length ? cards.map(([home, saved]) => (home ? myHomeCard(home, saved) : goneCard)).join('') : `<section class="done">${icon('heart', 34)}<h2>Chưa có căn nào</h2><p>Bấm hình trái tim ở căn bạn thích, hoặc hẹn giờ xem.</p></section>`}
  <a class="second-button" href="#buy">Tìm thêm nhà</a><p class="soft">Chỉ lưu trên máy này. Sale đã gửi bạn link riêng thì mở link đó.</p>${tryPeople(people)}</div>${bottomBar('/start#mine')}`;
}
