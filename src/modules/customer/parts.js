/* Building blocks of the customer screens. Each one returns an HTML string.
   Order on every screen: the answer (biggest text), at most one main button, details, quiet extras. */
import { icon } from './icons.js';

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
export const photo = (name, description = PHOTO_NAMES[name]) => `<img src="${PHOTO_FILES[`./photos/${name}.jpg`]}" alt="${description}">`;

export const mainButton = (id, text, iconName, reply) =>
  `<button class="main-button" id="${id}" data-choose="${id}" data-reply="${reply}">${icon(iconName, 22)}${text}</button>`;

export const quietButton = (state, id, text, reply) => {
  const isChosen = state.chosen.has(id);
  return `<button class="quiet-button ${isChosen ? 'chosen' : ''}" id="${id}" data-choose="${id}" data-reply="${reply}">${isChosen ? icon('check', 20) : ''}${text}</button>`;
};

const STATUS_ICONS = { done: 'check', waiting: 'clock', needed: 'alert', later: 'clock' };
export const status = (kind, text) => `<span class="status ${kind}">${icon(STATUS_ICONS[kind], 19)}${text}</span>`;

export const row = (iconName, title, detail, statusLine = '') =>
  `<div class="row"><span class="round">${icon(iconName)}</span><div><b>${title}</b><p class="soft">${detail}</p>${statusLine}</div></div>`;

export const answer = (text, detail, tone = '', iconName = '') =>
  `<div class="answer ${tone}">${iconName ? icon(iconName, 30) : ''}<h2>${text}</h2><p>${detail}</p></div>`;

export const updatedBy = (name, time) => `<p class="updated">${name} cập nhật ${time}</p>`;

export const carerCard = (name, detail) =>
  `<div class="card row carer" id="carer"><span class="round initial">${name[0]}</span><div><b>${name}</b><p class="soft">${detail}</p></div>
  <button class="call" id="call" data-choose="call" data-reply="Bản thật sẽ gọi thẳng cho ${name}." aria-label="Gọi ${name}">${icon('phone', 21)}Gọi</button></div>`;

export const gallery = (names) =>
  `<div class="gallery" id="gallery" tabindex="0" aria-label="Ảnh nhà, vuốt ngang">${names
    .map((name, index) => `<figure>${photo(name)}<figcaption>${PHOTO_NAMES[name]} · ${index + 1}/${names.length}</figcaption></figure>`)
    .join('')}</div>`;

export const facts = (list) => `<div class="facts">${list.map(([iconName, text]) => `<div>${icon(iconName)}${text}</div>`).join('')}</div>`;

export const questionList = (state, questions) =>
  `<div class="card" id="questions">${questions
    .map(([id, iconName, title, reply]) => {
      const isChosen = state.chosen.has(id);
      return `<button class="question ${isChosen ? 'chosen' : ''}" id="${id}" data-choose="${id}" data-reply="${reply}"><span class="round">${icon(iconName)}</span><b>${title}</b>${icon(isChosen ? 'check' : 'next', 22)}</button>`;
    })
    .join('')}</div>`;

/* Progress through the whole journey. It stays small until the customer asks for it. */
export const journey = (state, steps, current) => {
  const stateOf = (index) => (index < current ? 'done' : index === current ? 'current' : '');
  const list = steps.map(
    (step, index) => `<li class="${stateOf(index)}"><i>${index < current ? icon('check', 19) : index + 1}</i><div>${step}</div></li>`,
  );
  return `<div id="journey"><div class="progress" role="img" aria-label="Bước ${current + 1} trên ${steps.length}">${steps.map((step, index) => `<i class="${stateOf(index)}"></i>`).join('')}</div>
  <p class="soft">Bước ${current + 1} trên ${steps.length}: <b>${steps[current]}</b></p>${state.isJourneyOpen ? `<ol>${list.join('')}</ol>` : ''}
  <button class="link" id="journey-toggle" data-journey aria-expanded="${state.isJourneyOpen}">${state.isJourneyOpen ? 'Thu gọn' : 'Xem tất cả các bước'}</button></div>`;
};

/* The visit card changes with what the customer already answered, so the next thing to do is always on top. */
export const visitCard = (state, visit) => {
  const hasAccepted = state.chosen.has('accept');
  const wantsOtherTime = state.chosen.has('other-time');
  let topLine = `<span class="soft">${visit.title}</span>`;
  if (hasAccepted) topLine = status('done', visit.isHomeOwner ? 'Đã đồng ý' : 'Đã xác nhận');
  if (wantsOtherTime) topLine = status('waiting', 'Đang chờ giờ mới');
  let button = mainButton('accept', visit.accept, 'check', visit.acceptReply);
  if (hasAccepted) button = visit.isHomeOwner ? '' : mainButton('directions', 'Chỉ đường', 'pin', 'Bản thật sẽ mở bản đồ tới chỗ gặp.');
  if (wantsOtherTime) button = '';
  const change = wantsOtherTime
    ? quietButton(state, 'accept', 'Giữ giờ cũ', visit.acceptReply)
    : quietButton(state, 'other-time', 'Đổi giờ khác', `Đã nhận. ${visit.carer} sẽ gọi để chọn giờ khác.`);
  return `<div class="card raised" id="visit">${topLine}<h2>${visit.time}</h2><p class="place">${icon('pin', 22)}<span>${visit.place}</span></p>${button}${change}</div>`;
};

/* Asked only after the visit. */
export const opinionCard = (state, question, wish, wishReply) =>
  `<div class="card raised" id="visit"><span class="soft">Đã xem thứ Bảy 02/01</span><h2>${question}</h2>
  ${state.chosen.has('wants-home') ? status('done', 'Đã gửi cho Minh') : mainButton('wants-home', wish, 'check', wishReply)}
  ${quietButton(state, 'needs-time', 'Tôi cần nghĩ thêm', 'Không sao. Minh sẽ hỏi lại sau vài ngày.')}
  ${quietButton(state, 'not-suitable', 'Không hợp, tìm căn khác', 'Minh sẽ tìm căn khác hợp hơn.')}</div>`;
