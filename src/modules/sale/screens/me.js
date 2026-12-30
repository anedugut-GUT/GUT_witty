/* What belongs to the agent: the commission, who is close to signing, the five things a good agent does, and the settings. */
import { escapeHtml, formatDay, icon } from '../format.js';
import { screenHead } from '../head.js';
import { agentChoice } from '../look-as.js';
import { book, CURRENT_AGENT, CUSTOMERS, state, stageOf } from '../state.js';
import { commissionRules } from '../../../shared/widgets/commission-rules.js';
import { ESTIMATE, moneySteps } from './commission.js';

const sum = (amounts) => amounts.reduce((total, amount) => total + amount, 0);
const myCommission = (customer) => (customer.price ? book.commissionOf(customer, CURRENT_AGENT) : 0);

function commissionCard() {
  const month = book.monthStart(0);
  const signed = book.commissionList(CURRENT_AGENT, month);
  const rows = signed.map(
    ({
      customer,
      date,
      share,
      amount,
    }) => `<button class="signed-home" data-open="${customer.id}"><span class="row"><span class="row-text"><b>${escapeHtml(customer.name)}</b>
    <small>${customer.homeId ? `${customer.homeId} · ` : ''}${book.formatPrice(customer)} · ký ${formatDay(date)}${share < 1 ? ` · phần của bạn ${Math.round(share * 100)}%` : ''}</small></span><b class="amount">${book.formatMoney(amount)}</b></span></button>${moneySteps(customer)}`,
  );
  return `<h2 class="section-title">Hoa hồng tháng ${month.getMonth() + 1}${ESTIMATE}</h2><div id="signed-homes" class="card money-card">
  <b class="money-total">${book.formatMoney(sum(signed.map(({ amount }) => amount)))}</b>
  <p>${signed.length ? `${signed.length} căn đã ký. Công ty nhận đủ tiền thì mới chia.` : 'Tháng này chưa có căn nào ký.'}</p>${rows.join('')}</div>`;
}

/* They went to see a home, or put down money. Those with money down come first. */
function closeToDeal() {
  const close = CUSTOMERS.filter((customer) => customer.carer === CURRENT_AGENT && stageOf(customer) >= 3 && stageOf(customer) < 5).sort(
    (a, b) => stageOf(b) - stageOf(a) || myCommission(b) - myCommission(a),
  );
  if (!close.length) return '';
  return `<h2 class="section-title">Sắp chốt<span class="amount">${book.formatMoney(sum(close.map(myCommission)))}</span></h2><div id="upcoming" class="card plain-rows">${close
    .map(
      (customer) => `<button class="plain-row" data-open="${customer.id}"><span class="row-text"><b>${escapeHtml(customer.name)}</b>
      <small>${book.stageName(customer, stageOf(customer))}</small></span>${customer.price ? `<b class="amount">${book.formatMoney(myCommission(customer))}</b>` : ''}${icon('next', 18)}</button>`,
    )
    .join('')}</div>`;
}

function goodHabits() {
  const signs = book.potentialSigns(CURRENT_AGENT);
  return `<h2 class="section-title">5 việc của sale giỏi<span>${signs.filter(({ ok }) => ok).length}/5</span></h2><div class="card plain-rows">${signs
    .map(
      ({ ok, text, tip }) =>
        `<div class="plain-row habit${ok ? ' ok' : ''}">${icon(ok ? 'check' : 'circle')}<span class="row-text"><b>${text}</b>${ok ? '' : `<small>${tip}</small>`}</span></div>`,
    )
    .join('')}</div>`;
}

export function meScreen() {
  const isRulesOpen = state.section === 'rules';
  return `${screenHead('Của tôi', agentChoice() || escapeHtml(CURRENT_AGENT))}${commissionCard()}${closeToDeal()}${goodHabits()}
  <div class="card more-list"><button class="more-row" data-section="rules" aria-expanded="${isRulesOpen}">${icon('coin', 20)}<span class="more-name"><b>Luật hoa hồng và tính thử</b></span><span class="more-arrow">${icon(isRulesOpen ? 'up' : 'down', 18)}</span></button></div>
  ${isRulesOpen ? `${commissionRules()}<p class="sub">${escapeHtml(book.commissionNote())}</p>` : ''}
  <div class="card more-list"><button class="more-row" data-tab="overview">${icon('chart', 20)}<span class="more-name"><b>Xem cả sổ</b></span>${icon('next', 18)}</button>
  <button class="more-row" data-act="help">${icon('help', 20)}<span class="more-name"><b>Sổ này hoạt động thế nào</b></span>${icon('next', 18)}</button>
  <button class="more-row" data-act="logout">${icon('swap', 20)}<span class="more-name"><b>${parent.person ? 'Đăng xuất' : 'Đổi vai'}</b></span>${icon('next', 18)}</button></div>`;
}
