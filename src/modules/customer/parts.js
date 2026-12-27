/* Building blocks of the customer screens. Each one returns an HTML string.
   Order on every screen: the answer (biggest text), at most one main button, details, quiet extras. */
import { escapeHtml } from '../../shared/escape-html.js';
import { icon } from './icons.js';
import { formatMoney, monthlyPayment } from './rules.js';

const PHOTO_FILES = import.meta.glob('./photos/*.jpg', { eager: true, query: '?url', import: 'default' });
export const PHOTO_NAMES = {
  house: 'Mặt trước',
  'garden-house': 'Mặt trước',
  apartment: 'Tòa căn hộ',
  city: 'Khu vực gần sông Hàn',
  studio: 'Trong căn hộ',
  living: 'Phòng khách',
  kitchen: 'Bếp',
  bedroom: 'Phòng ngủ',
  bathroom: 'Nhà vệ sinh',
};
/* Photos further along a gallery wait until the customer swipes to them. */
export const photo = (name, description = PHOTO_NAMES[name], loading = 'eager') =>
  `<img src="${PHOTO_FILES[`./photos/${name}.jpg`]}" alt="${description}" loading="${loading}">`;

export const mainButton = (id, text, iconName, reply) =>
  `<button class="main-button" id="${id}" data-choose="${id}" data-reply="${reply}">${icon(iconName, 22)}${text}</button>`;

export const quietButton = (state, id, text, reply) => {
  const isChosen = state.chosen.has(id);
  return `<button class="quiet-button ${isChosen ? 'chosen' : ''}" id="${id}" data-choose="${id}" data-reply="${reply}">${isChosen ? icon('check', 20) : ''}${text}</button>`;
};

const STATUS_ICONS = { done: 'check', waiting: 'clock', needed: 'alert', later: 'clock' };
export const status = (kind, text) => `<span class="status ${kind}">${icon(STATUS_ICONS[kind], 19)}${text}</span>`;

/* "3,6 tỷ" becomes a big number and a small unit, so the eye finds the number first. Other text stays as it is. */
export const amount = (text) =>
  text.replace(
    /^(Khoảng )?([\d.,]+%?)(?: (.+))?$/,
    (whole, about = '', number, unit = '') =>
      `<span class="amount">${about ? `<small>${about}</small>` : ''}<span class="number">${number}</span>${unit ? ` <small>${unit}</small>` : ''}</span>`,
  );

/* "Thứ Bảy, 9:30" and "02/01" become the day on one line and the hour, much bigger, on the next. */
export const visitTime = (time, date) => {
  const [day, hour] = time.split(', ');
  return `<h2><span class="day">${day}, ${date}</span> <span class="number hour">${hour}</span></h2>`;
};

export const answer = (text, detail, tone = '', iconName = '') =>
  `<div class="answer ${tone}">${iconName ? icon(iconName, 30) : ''}<h2>${amount(text)}</h2><p>${detail}</p></div>`;

export const updatedAt = (time) => `<p class="updated">Tự cập nhật khi có giấy mới. Lần cuối: ${time}</p>`;

/* A person is still there, but as the last choice. */
export const carerCard = (name, detail) =>
  `<div class="card row carer" id="carer"><span class="round initial">${name[0]}</span><div><b>${name}</b><p class="soft">${detail}</p></div>
  <button class="call" id="call" data-choose="call" data-reply="Bản thật sẽ gọi thẳng cho ${name}." aria-label="Gọi ${name}">${icon('phone', 21)}Gọi</button></div>`;

/* A line that opens and shows the answer right there. */
export const expandable = (state, { id, iconName, title, detail = '', statusLine = '', body }) => {
  const isOpen = state.open.has(id);
  return `<div class="expandable"><button id="${id}" data-expand="${id}" aria-expanded="${isOpen}"><span class="round">${icon(iconName)}</span>
  <span><b>${title}</b>${detail ? `<span class="soft">${detail}</span>` : ''}${statusLine}</span>${icon('next', 22)}</button>${isOpen ? `<div class="body">${body}</div>` : ''}</div>`;
};
export const expandableList = (state, id, items) =>
  `<div class="card" id="${id}">${items.map((item) => expandable(state, item)).join('')}</div>`;

/* Lines of a small bill. The last one is the total. */
export const bill = (lines) =>
  `<dl class="bill">${lines.map(([name, value, kind = '']) => `<div class="${kind}"><dt>${name}</dt><dd>${amount(value)}</dd></div>`).join('')}</dl>`;

export const chips = (list) =>
  `<div class="chips">${list.map(({ id, text, isChosen, data }) => `<button id="${id}" ${data} aria-pressed="${isChosen}">${text}</button>`).join('')}</div>`;

export const LOAN_FIELDS = [
  ['own', 'Tiền đang có', 0, null, 100], // up to the price
  ['years', 'Trả trong', 5, 30, 1],
  ['rate', 'Lãi một năm', 5, 14, 0.5],
];
/** Whole steps of the slider that stay below the price. */
export const maxOwn = (price) => Math.floor(price / 100) * 100;
const LOAN_TEXT = { own: formatMoney, years: (value) => `${value} năm`, rate: (value) => `${String(value).replace('.', ',')}%` };
export const loanFieldText = (field, value) => LOAN_TEXT[field](value);
export const loanResult = (price, loan) =>
  `Vay ${formatMoney(price - loan.own)}, mỗi tháng trả khoảng <b>${amount(formatMoney(Math.round(monthlyPayment(price - loan.own, loan.years, loan.rate) * 10) / 10))}</b>`;
export const loanCalculator = (state, price) =>
  `<div id="loan" data-price="${price}"><p id="loan-result" role="status">${loanResult(price, state.loan)}</p>${LOAN_FIELDS.map(
    ([field, name, min, max, step]) =>
      `<label for="loan-${field}">${name}: <output id="loan-${field}-text">${loanFieldText(field, state.loan[field])}</output></label>
      <input type="range" id="loan-${field}" data-loan="${field}" min="${min}" max="${max ?? maxOwn(price)}" step="${step}" value="${state.loan[field]}">`,
  ).join('')}<p class="soft">Số ước tính. Kéo các thanh để thử. Lãi thật do ngân hàng quyết.</p></div>`;

/** The slider keeps its place while it is dragged, so only the numbers change. */
export function moveLoanSlider({ target }, loan) {
  const field = target.dataset.loan;
  if (!field) return;
  loan[field] = +target.value;
  document.getElementById(`loan-${field}-text`).textContent = loanFieldText(field, loan[field]);
  document.getElementById('loan-result').innerHTML = loanResult(+document.getElementById('loan').dataset.price, loan);
}

export const toggle = (set, value) => (set.has(value) ? set.delete(value) : set.add(value));

export const gallery = (names) =>
  `<div class="gallery" id="gallery" tabindex="0" aria-label="Ảnh nhà, vuốt ngang">${names
    .map(
      (name, index) =>
        `<figure>${photo(name, PHOTO_NAMES[name], index ? 'lazy' : 'eager')}<figcaption>${PHOTO_NAMES[name]} · ${index + 1}/${names.length}</figcaption></figure>`,
    )
    .join('')}</div>`;

/* A fact is [icon, value, what it is]. */
export const facts = (list) =>
  `<div class="facts">${list.map(([iconName, value, name]) => `<div>${icon(iconName)}<span><b>${value}</b>${name}</span></div>`).join('')}</div>`;

/* Progress through the whole journey. It stays small until the customer asks for it.
   A step is [name, what it takes]. */
export const journey = (state, steps, current) => {
  const stateOf = (index) => (index < current ? 'done' : index === current ? 'current' : '');
  const list = steps.map(
    ([name, detail], index) =>
      `<li class="${stateOf(index)}"><i>${index < current ? icon('check', 19) : index + 1}</i><div><b>${name}</b><span class="soft">${detail}</span></div></li>`,
  );
  return `<div id="journey"><div class="progress" role="img" aria-label="Bước ${current + 1} trên ${steps.length}">${steps.map((step, index) => `<i class="${stateOf(index)}"></i>`).join('')}</div>
  <p class="soft">Bước ${current + 1} trên ${steps.length}: <b>${steps[current][0]}</b></p>${state.isJourneyOpen ? `<ol>${list.join('')}</ol>` : ''}
  <button class="link" id="journey-toggle" data-journey aria-expanded="${state.isJourneyOpen}">${state.isJourneyOpen ? 'Thu gọn' : 'Xem tất cả các bước'}</button></div>`;
};

/* The visit card changes with what the customer already answered, so the next thing to do is always on top.
   Another time is picked here from the free times. Nobody has to call back.
   A home owner who picks another time only invites the customer: the visit counts once the customer accepts. */
export const visitCard = (state, visit) => {
  const hasAccepted = state.chosen.has('accept');
  const isInviting = state.chosen.has('invite');
  const isCancelled = state.chosen.has('cannot-come');
  const isPicking = state.open.has('other-time');
  const [time, date] = visit.times[state.visitTime];
  const choices = visit.times
    .map(([otherTime, otherDate, , freeTime], index) => ({ otherTime, otherDate, freeTime, index }))
    .filter(({ freeTime, index }) => freeTime === undefined || index === 0 || state.freeTimes.has(freeTime));
  const pickerTitle = visit.isHomeOwner ? 'Mời khách giờ khác, khách nhận mới tính' : 'Chọn giờ khác, có hiệu lực ngay';
  const picker = `<p class="picker-title">${pickerTitle}</p>${chips(
    choices.map(({ otherTime, otherDate, index }) => ({
      id: `time-${index}`,
      text: `<small>${otherTime.split(', ')[0]}, ${otherDate}</small> <span class="number">${otherTime.split(', ')[1]}</span>`,
      isChosen: index === state.visitTime && !isCancelled,
      data: `data-time="${index}" data-reply="${visit.isHomeOwner && index ? visit.inviteReply : visit.acceptReply} ${otherTime}."`,
    })),
  )}${choices.length < 2 ? '<p class="soft">Chưa mở giờ nào khác. Mở thêm giờ ở mục Nhà của tôi.</p>' : ''}`;
  if (isCancelled) {
    return `<div class="card raised" id="visit"><span class="soft">${visit.isHomeOwner ? 'Đã từ chối lượt xem' : 'Đã hủy lịch'}</span><h2>Chưa có lịch xem</h2>
    ${isPicking ? picker : `<button class="main-button" id="other-time" data-expand="other-time" aria-expanded="false">${icon('calendar', 22)}Chọn giờ mới</button>`}</div>`;
  }
  let topLine = `<span class="soft">${visit.title}</span>`;
  if (hasAccepted) topLine = status('done', visit.isHomeOwner ? 'Đã đồng ý' : 'Đã xác nhận');
  if (isInviting) topLine = status('waiting', 'Đã mời khách, chờ khách nhận');
  let button = mainButton('accept', visit.accept, 'check', `${visit.acceptReply} ${time}.`);
  if (hasAccepted) button = visit.isHomeOwner ? '' : mainButton('directions', 'Chỉ đường', 'pin', 'Bản thật sẽ mở bản đồ tới chỗ gặp.');
  if (isInviting) button = '';
  const keep = `<div class="chips"><button id="save-calendar" data-calendar>Lưu vào lịch</button><button id="send-family" data-family>Gửi người nhà</button></div>`;
  const hasAnswered = hasAccepted || isInviting;
  const openText = hasAnswered ? 'Đổi hoặc hủy lịch' : visit.isHomeOwner ? 'Mời khách giờ khác' : 'Đổi giờ khác';
  const closeText = hasAnswered ? 'Đóng, giữ giờ này' : 'Đóng, chưa đổi giờ';
  return `<div class="card raised" id="visit">${topLine}
  ${visitTime(time, date)}<p class="place">${icon('pin', 22)}<span>${visit.place}</span></p>${isPicking ? picker : button}${hasAccepted && !isPicking ? keep : ''}
  <button class="quiet-button" id="other-time" data-expand="other-time" aria-expanded="${isPicking}">${isPicking ? closeText : openText}</button>
  ${isPicking ? quietButton(state, 'cannot-come', visit.cancel, visit.cancelReply) : ''}</div>`;
};

/* Another home that fits better. A viewing can be booked on the spot. */
const matchCard = (state, [photoName, price, detail, times], index) => {
  const id = `match-${index}`;
  const booked = times[state.matchTimes.get(index)];
  const isPicking = state.open.has(id);
  const picker = chips(
    times.map(([time, date], timeIndex) => ({
      id: `${id}-time-${timeIndex}`,
      text: `<small>${time.split(', ')[0]}, ${date}</small> <span class="number">${time.split(', ')[1]}</span>`,
      isChosen: state.matchTimes.get(index) === timeIndex,
      data: `data-match="${index}" data-match-time="${timeIndex}" data-reply="Đã đặt lịch xem: ${time}."`,
    })),
  );
  return `<article class="card" id="${id}-card">${photo(photoName)}<div><b>${amount(price)}</b><span class="soft">${detail}</span>
  ${booked ? status('done', `Đã đặt: ${booked[0]}, ${booked[1]}`) : ''}${isPicking ? picker : ''}
  <button class="quiet-button" id="${id}" data-expand="${id}" aria-expanded="${isPicking}">${isPicking ? 'Đóng' : booked ? 'Đổi giờ' : 'Đặt giờ xem căn này'}</button></div></article>`;
};

/* Asked only after the visit. A wrong tap can always be taken back. */
export const opinionCard = (state, { question, wish, wishReply, matches }) => {
  const hasAnswered = ['wants-home', 'needs-time', 'not-suitable'].some((id) => state.chosen.has(id));
  return `<div class="card raised" id="visit"><span class="soft">Đã xem thứ Bảy 02/01</span><h2>${question}</h2>
  ${state.chosen.has('wants-home') ? status('done', wishReply) : hasAnswered ? '' : mainButton('wants-home', wish, 'check', wishReply)}
  ${state.chosen.has('wants-home') ? '' : quietButton(state, 'needs-time', 'Tôi cần nghĩ thêm', 'Đã lưu. Mọi thông tin vẫn ở đây, không ai gọi giục.')}
  ${state.chosen.has('wants-home') ? '' : quietButton(state, 'not-suitable', 'Không hợp, tìm căn khác', 'Có 2 căn hợp hơn ở ngay dưới.')}
  ${hasAnswered ? '<button class="quiet-button" id="undo-opinion" data-undo="wants-home">Bấm nhầm, chọn lại</button>' : ''}</div>
  ${state.chosen.has('not-suitable') ? `<h3>Căn khác hợp hơn</h3><div class="matches">${matches.map((match, index) => matchCard(state, match, index)).join('')}</div>` : ''}`;
};

/* A price is written, looked at once more, and only then sent. It can be taken back. */
export const priceOffer = ({ step, text, millions, hasError }) => {
  if (step === 'review')
    return `<p>Gửi cho chủ nhà mức này?</p><p class="offer">${amount(formatMoney(millions))}</p>${mainButton('send-offer', 'Gửi cho chủ nhà', 'check', 'Đã gửi. Câu trả lời sẽ hiện tại đây.')}
    <button class="quiet-button" id="edit-offer" data-offer="edit">Sửa lại</button>`;
  if (step === 'sent')
    return `${status('waiting', 'Đã gửi, chờ chủ nhà trả lời')}<p class="offer">${amount(formatMoney(millions))}</p>
    <button class="quiet-button" id="withdraw-offer" data-offer="withdraw">Rút lại mức giá này</button>`;
  return `<form id="offer-form" novalidate><label for="offer-text">Mức cô muốn trả (tỷ)</label>
  <input id="offer-text" name="offer" inputmode="decimal" autocomplete="off" value="${escapeHtml(text)}" aria-describedby="offer-help" aria-invalid="${hasError}">
  <p id="offer-help" class="${hasError ? 'problem' : 'soft'}" ${hasError ? 'role="alert"' : ''}>${hasError ? 'Chưa đọc được mức này. Ghi số tỷ, ví dụ 3,45' : 'Ví dụ: 3,45'}</p>
  <button class="second-button" id="review-offer">Xem lại trước khi gửi</button></form>`;
};
