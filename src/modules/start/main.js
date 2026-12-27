/* Someone who is looking for a home leaves their number. One page, four short answers, no account. */
import './start.css';
import { CUSTOMER_API } from '../../shared/config.js';
import { escapeHtml } from '../../shared/escape-html.js';
import { icon } from '../customer/icons.js';
import { photo } from '../customer/parts.js';
import { CHANNELS, WISHES, findProblems, readAskedHome, showPhone } from './form.js';

const page = document.getElementById('start');
const WAIT_MILLISECONDS = 20_000;
const asked = readAskedHome(location.hash);
const state = {
  wish: asked?.wish ?? '',
  budget: '',
  name: '',
  phone: '',
  channel: '',
  isAgreed: false,
  website: '',
  problems: {},
  failure: '',
  isSending: false,
  isDone: false,
  isTrial: false,
};

const choice = (field, value, text) =>
  `<button type="button" id="${field}-${value}" data-field="${field}" data-value="${value}" aria-pressed="${state[field] === value}">${text}</button>`;
const problem = (field) =>
  state.problems[field] ? `<p class="problem" id="${field}-problem" role="alert">${icon('alert', 20)}${state.problems[field]}</p>` : '';
const input = (field, label, attributes) =>
  `<label for="${field}">${label}</label><input id="${field}" name="${field}" value="${escapeHtml(state[field])}" ${attributes} ${state.problems[field] ? `aria-invalid="true" aria-describedby="${field}-problem"` : ''}>${problem(field)}`;

const wishCards = () =>
  Object.entries(WISHES)
    .map(([wish, { title, detail, photo: name }]) =>
      choice('wish', wish, `${photo(name, '')}<span><b>${title}</b>${detail}</span><i>${icon('check', 20)}</i>`),
    )
    .join('');

function drawForm() {
  const { budgets } = WISHES[state.wish] ?? {};
  return `<header>${photo('city', '')}<div><a href="/">Về trang chính</a><h1>Bạn đang cần gì?</h1><p>Bốn câu ngắn, không cần tài khoản.</p></div></header>
  <form novalidate>
  ${asked ? '<p class="asked"><b id="asked-home"></b><span class="soft">Khi sale liên lạc, bạn đọc mã này giúp nhé.</span></p>' : ''}
  ${state.isTrial ? `<p class="trial">${icon('alert', 24)}<span><b>Bản thử, ai cũng xem được.</b> Đừng ghi số thật. Dùng số mẫu, ví dụ 0900 012 345.</span></p>` : ''}
  <section><h2>1. Việc bạn cần</h2><div class="wishes" role="group" aria-label="Việc bạn cần">${wishCards()}</div>${problem('wish')}${!state.wish || state.wish === 'buy' ? '<a class="try-link" href="/afford">Chưa biết mua được tầm nào? Tính thử</a>' : ''}</section>
  ${
    budgets
      ? `<section><h2>Khoảng bao nhiêu${state.wish === 'rent' ? ' một tháng' : ''}? <small>không bắt buộc</small></h2><div class="chips" role="group" aria-label="Khoảng bao nhiêu tiền">${Object.entries(
          budgets,
        )
          .map(([budget, text]) => choice('budget', budget, text))
          .join('')}</div></section>`
      : ''
  }
  <section><h2>2. Tên và số điện thoại</h2>${input('name', 'Tên của bạn', 'autocomplete="name" maxlength="60" placeholder="Ví dụ: Chị Hương"')}${input('phone', 'Số điện thoại', 'type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="0912 345 678"')}</section>
  <section><h2>3. Liên lạc với bạn bằng cách nào?</h2><div class="chips" role="group" aria-label="Cách liên lạc">${Object.entries(CHANNELS)
    .map(([channel, text]) => choice('channel', channel, text))
    .join('')}</div>${problem('channel')}</section>
  <section><h2>4. Bạn đồng ý chứ?</h2><label class="agree"><input type="checkbox" id="isAgreed" ${state.isAgreed ? 'checked' : ''} ${state.problems.isAgreed ? 'aria-invalid="true" aria-describedby="isAgreed-problem"' : ''}><span>Công ty được giữ tên, số điện thoại và liên lạc với tôi về việc trên.</span></label>${problem('isAgreed')}
  <p class="soft">Công ty không bán số của bạn. Đổi ý lúc nào cũng được. <a href="/privacy">Đọc cách giữ dữ liệu</a></p></section>
  <input class="trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
  ${state.failure ? `<p class="problem big" role="alert">${icon('alert', 22)}${escapeHtml(state.failure)}</p>` : ''}
  <button class="main-button" id="send" ${state.isSending ? 'disabled' : ''}>${state.isSending ? 'Đang gửi…' : 'Gửi cho công ty'}</button></form>`;
}

const drawDone =
  () => `<header class="tall">${photo('city', '')}</header><div class="done" role="status">${icon('check', 38)}<h1>Công ty đã nhận</h1>
  <p class="number">${showPhone(state.phone)}</p><p>${WISHES[state.wish].title} · ${CHANNELS[state.channel]}</p></div>
  <section><h2>Tiếp theo</h2><ol><li><b>Một sale nhận việc của bạn</b>Người này theo bạn từ lúc tìm nhà tới lúc nhận nhà.</li><li><b>Sale gửi bạn một link riêng</b>Trong đó có ảnh nhà thật, giá, giấy tờ đã kiểm và giờ xem.</li><li><b>Bạn tự chọn giờ đi xem</b>Bấm là xong, không phải gọi qua gọi lại.</li></ol></section>
  <section><h2>Trong lúc chờ</h2><a class="second-button" href="/customer">Xem thử màn dành cho khách</a><button type="button" class="quiet-button" id="again">Số ở trên sai, ghi lại</button></section>`;

function draw(focusId) {
  page.innerHTML = state.isDone ? drawDone() : drawForm();
  const askedLine = document.getElementById('asked-home');
  if (askedLine) askedLine.textContent = `Bạn đang hỏi về căn ${asked.homeId}`;
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
}

async function callServer(body) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), WAIT_MILLISECONDS);
  try {
    const response = await fetch(`${CUSTOMER_API}/contact`, {
      signal: stop.signal,
      ...(body && { method: 'POST', body: JSON.stringify(body) }),
    });
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function send() {
  state.problems = findProblems(state);
  state.failure = '';
  const [first] = Object.keys(state.problems);
  if (first) {
    draw();
    const target = document.getElementById(first) ?? page.querySelector(`[data-field="${first}"]`);
    target.focus({ preventScroll: true });
    target.closest('section').scrollIntoView({ block: 'start' });
    return;
  }
  if (!CUSTOMER_API) {
    state.failure = 'Bản chạy thử trên máy không gửi được.';
    draw('send');
    return;
  }
  state.isSending = true;
  draw();
  const { wish, budget, name, phone, channel, isAgreed, website } = state;
  const answer = await callServer({ wish, budget, name, phone, channel, isAgreed, website }).catch(() => ({
    error: 'Mất mạng, chưa gửi được. Những gì bạn ghi vẫn còn, bấm gửi lại nhé.',
  }));
  state.isSending = false;
  state.isDone = answer.ok === true;
  if (!state.isDone) state.failure = answer.error || 'Máy chủ đang bận. Chờ một phút rồi bấm lại.';
  draw(state.isDone ? 'again' : 'send');
  if (state.isDone) scrollTo(0, 0);
}

page.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.id === 'again') {
    state.isDone = false;
    draw('phone');
    document.getElementById('phone').scrollIntoView({ block: 'center' });
    return;
  }
  const { field, value } = button.dataset;
  if (!field) return;
  state[field] = field === 'budget' && state.budget === value ? '' : value;
  if (field === 'wish') state.budget = '';
  delete state.problems[field];
  draw(button.id);
});
page.addEventListener('input', ({ target }) => {
  if (target.type === 'checkbox') state.isAgreed = target.checked;
  else state[target.name] = target.value;
});
page.addEventListener('change', ({ target }) => {
  if (target.name === 'phone') target.value = state.phone = showPhone(target.value);
});
page.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!state.isSending) send();
});

draw();
if (CUSTOMER_API)
  callServer()
    .then(({ isTrial }) => {
      if (!isTrial) return;
      state.isTrial = true;
      draw(document.activeElement?.id);
    })
    .catch(() => {}); // the server says it again when something is sent
