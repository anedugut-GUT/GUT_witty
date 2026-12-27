/* "What can we afford?" for someone who has not talked to the company yet. Nothing is kept and nothing is sent. */
import '../start/start.css';
import './afford.css';
import { photo } from '../customer/parts.js';
import { exactMoney, formatMoney } from '../customer/rules.js';
import { LOAN_SHARE, RESERVE_MONTHS, findAffordable } from './rules.js';

const range = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, index) => from + index * step);
/* Small steps where a small difference matters, bigger ones higher up. The slider moves along this list. */
const OWN_STEPS = [...range(100, 950, 50), ...range(1000, 4900, 100), ...range(5000, 10_000, 250)];

const state = { own: 1000, monthly: 15, years: 20, rate: 9 };
const percent = (value) => `${String(value).replace('.', ',')}%`;
const SLIDERS = {
  own: { label: 'Tiền bạn đang có', min: 0, max: OWN_STEPS.length - 1, step: 1, show: formatMoney },
  monthly: { label: 'Mỗi tháng trả được', min: 0, max: 100, step: 1, show: formatMoney },
  years: { label: 'Vay trong bao lâu', min: 5, max: 25, step: 1, show: (value) => `${value} năm` },
  rate: { label: 'Lãi một năm', min: 5, max: 15, step: 0.5, show: percent },
};

const slider = (field) => {
  const { label, min, max, step, show } = SLIDERS[field];
  const position = field === 'own' ? OWN_STEPS.indexOf(state.own) : state[field];
  return `<div class="slider"><label for="${field}">${label}</label><output id="${field}-text" for="${field}">${show(state[field])}</output>
  <input type="range" id="${field}" min="${min}" max="${max}" step="${step}" value="${position}" autocomplete="off" aria-valuetext="${show(state[field])}"></div>`;
};

/* To one decimal of a million: finer than that means nothing in an estimate. */
const rounded = (millions) => exactMoney(Math.round(millions * 10) / 10);
const line = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;

function drawBill({ price, registration, notary, loan, ownUsed, payment, reserve, isAtLoanLimit }) {
  const limit = isAtLoanLimit
    ? `<p class="note">Đang chạm mức ngân hàng cho vay tối đa, khoảng ${percent(LOAN_SHARE * 100)} giá nhà. Muốn mua cao hơn thì cần thêm tiền có sẵn.</p>`
    : '';
  return `<dl>${line('Giá nhà', rounded(price))}${line('Lệ phí trước bạ', rounded(registration))}${line('Phí công chứng', rounded(notary))}</dl>
  <h3>Trả bằng</h3><dl>${line('Tiền của bạn', rounded(ownUsed))}${line('Ngân hàng cho vay', rounded(Math.round(loan)))}${line('Mỗi tháng trả khoảng', rounded(payment))}</dl>
  ${limit}
  ${loan ? `<p class="note">Trang tính như bạn dùng hết tiền đang có. Nên giữ lại khoảng ${RESERVE_MONTHS} tháng tiền trả ngân hàng, tức khoảng <b>${formatMoney(Math.round(reserve))}</b>, phòng khi cần.</p>` : ''}
  <p class="soft">Số ước tính, ngân hàng quyết định mức cho vay. Chưa tính phí sửa nhà và dọn vào.</p>`;
}

function showResult() {
  const result = findAffordable(state);
  document.getElementById('price').textContent = `Tầm ${formatMoney(result.price)}`;
  document.getElementById('bill').innerHTML = drawBill(result);
  document.getElementById('assumed-rate').textContent = percent(state.rate);
}

document.getElementById('afford').innerHTML =
  `<header>${photo('city', '')}<div><a href="/">Về trang chính</a><h1>Nhà mình mua được tầm nào?</h1></div></header>
<div class="answer" role="status"><p>Bạn mua được nhà</p><p id="price"></p></div>
<section>${slider('own')}${slider('monthly')}${slider('years')}
<details><summary>Giả định: lãi <b id="assumed-rate"></b> một năm. Đổi</summary>${slider('rate')}</details></section>
<section><h2>Tiền đi đâu</h2><div id="bill"></div></section>
<p class="private"><b>Không cần để lại số.</b> Số bạn kéo ở đây không lưu và không gửi đi đâu.</p>
<a class="main-button" href="/start">Để lại số khi bạn sẵn sàng</a>`;

document.getElementById('afford').addEventListener('input', ({ target }) => {
  const field = target.id;
  state[field] = field === 'own' ? OWN_STEPS[+target.value] : +target.value;
  const text = SLIDERS[field].show(state[field]);
  document.getElementById(`${field}-text`).textContent = text;
  target.setAttribute('aria-valuetext', text);
  showResult();
});

showResult();
