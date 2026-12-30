/* Two sheets that fill what the customer sees: one for a home, one for a viewing or the answer to an offer. */
import { escapeHtml, icon } from '../format.js';
import { DEAL_SHEETS } from '../after-deposit.js';
import { readSavedPrice } from '../../../shared/price.js';
import { isWaitingForPrice } from '../price-approval.js';
import { book, state } from '../state.js';

const { visits } = book;
const LAST_MOMENT = '2099-12-31T23:45'; // keeps the year at four digits

const sheet = (title, content) =>
  `<div class="sheet-bg" data-act="closebg"><div class="sheet visit-sheet" role="dialog" aria-label="${title}"><div class="grab"></div>
  <div class="row" style="justify-content:space-between"><b class="visit-title">${title}</b><button data-act="close" class="visit-close">Hủy</button></div>${content}</div></div>`;
const save = (action, text) => `<button class="btn y" data-visit="${action}">${text}</button>`;
const field = (name, label, attributes) =>
  `<label class="lbl" for="visit-${name}">${label}</label><input class="inp" id="visit-${name}" data-visit-field="${name}" value="${escapeHtml(state.visitForm[name])}" ${attributes}>`;
const pills = (name, options) =>
  `<div class="pills" role="group">${options
    .map(
      (option) =>
        `<button data-visit="choose" data-name="${name}" data-value="${option}" aria-pressed="${state.visitForm[name] === option}" class="${state.visitForm[name] === option ? 'on' : ''}">${option}</button>`,
    )
    .join('')}</div>`;

/** One paper: its state, and the day it was checked. The customer reads both. */
const paper = (label, name, options, dayName) =>
  `<div class="card visit-card"><h2>${label}</h2>${pills(name, options)}${field(dayName, 'Ngày kiểm', `type="date" max="${visits.dayText(book.TODAY)}"`)}</div>`;

/** The server takes no deposit while a home is mortgaged. Only the company owner lifts that, after seeing the bank's paper. */
const mortgagePart = (home) =>
  home.mortgage === 'Đang thế chấp'
    ? '<div class="card visit-card"><h2>Thế chấp ngân hàng</h2><p><b>Đang thế chấp.</b> Khi ngân hàng giải chấp, đưa giấy cho chủ công ty xem để mở lại.</p></div>'
    : paper('Thế chấp ngân hàng', 'mortgage', ['Không', 'Đang thế chấp', 'Đã giải chấp', 'Chưa rõ'], 'mortgageCheckedOn');

const timeRow = (home, moment) => {
  const visitor = visits.visitorAt(home, moment);
  return `<div class="visit-time"><span><b>${visits.formatMoment(moment)}</b>${visitor ? `<small>${escapeHtml(visitor.name)} hẹn giờ này</small>` : ''}</span>
  ${visitor ? '' : `<button data-visit="removeTime" data-at="${moment}" aria-label="Đóng giờ ${visits.formatMoment(moment)}">Đóng</button>`}</div>`;
};

function homeSheet() {
  const form = state.visitForm;
  const home = book.findHome(form.homeId);
  const times = [...new Set([...visits.comingTimesOf(home), ...form.added])].filter((moment) => !form.removed.includes(moment)).sort();
  const isSale = home.line === 'MB';
  return sheet(
    'Khách sẽ thấy ngay',
    `<div class="card visit-card"><h2>Giờ chủ nhà mở cửa</h2><p>Khách chỉ đặt được những giờ này.</p>
    ${times.map((moment) => timeRow(home, moment)).join('') || '<p>Chưa mở giờ nào.</p>'}
    ${field('newTime', 'Thêm giờ', `type="datetime-local" step="900" max="${LAST_MOMENT}"`)}
    <button class="btn w" data-visit="addTime">${icon('plus', 20)}Thêm giờ này</button></div>
    ${field('meetingPlace', 'Chỗ gặp', 'maxlength="120" placeholder="Ví dụ: Đầu hẻm, trước quán nước"')}
    ${isSale ? '' : `<label class="lbl" for="visit-monthlyCosts">Chi phí mỗi tháng, mỗi dòng một khoản</label><textarea id="visit-monthlyCosts" data-visit-field="monthlyCosts" maxlength="500" placeholder="Phí quản lý: 500 nghìn&#10;Điện, nước: theo đồng hồ">${escapeHtml(form.monthlyCosts)}</textarea>`}
    ${isSale ? paper('Quy hoạch', 'planningStatus', visits.PLANNING_STATES, 'planningCheckedOn') : ''}
    ${paper('Sổ hồng, đã xem bản gốc?', 'papersSeen', ['Có', 'Chưa'], 'papersCheckedOn')}
    ${isSale ? mortgagePart(home) : ''}
    ${save('saveHome', 'Lưu, khách thấy ngay')}`,
  );
}

function viewingSheet() {
  const form = state.visitForm;
  const customer = book.findCustomer(form.customerId);
  const home = book.findHome(customer.homeId);
  const free = visits.comingTimesOf(home).filter((moment) => !visits.visitorAt(home, moment));
  return sheet(
    'Hẹn giờ xem',
    `<p>${escapeHtml(customer.name)} xem ${escapeHtml(home.name)}. Khách tự bấm nhận trên màn của họ.</p>
    ${free.length ? `<div class="lbl">Giờ chủ nhà đang mở</div><div class="pills">${free.map((moment) => `<button data-visit="choose" data-name="at" data-value="${moment}" class="${form.at === moment ? 'on' : ''}" aria-pressed="${form.at === moment}">${visits.formatMoment(moment)}</button>`).join('')}</div>` : '<p>Chủ nhà chưa mở giờ nào. Hỏi chủ nhà rồi ghi giờ ở dưới.</p>'}
    ${field('at', 'Hoặc giờ khác đã hỏi chủ nhà', `type="datetime-local" step="900" max="${LAST_MOMENT}"`)}${save('saveViewing', 'Lưu giờ xem')}`,
  );
}

function counterSheet() {
  const customer = book.findCustomer(state.visitForm.customerId);
  return sheet(
    'Chủ nhà trả giá khác',
    `<p>${escapeHtml(customer.name)} trả ${visits.formatOffer(customer, customer.offerPrice)}. Ghi mức chủ nhà trả lời.</p>
    ${field('typed', customer.line === 'MB' ? 'Mức của chủ nhà (tỷ)' : 'Mức của chủ nhà (triệu một tháng)', `inputmode="decimal" placeholder="${customer.line === 'MB' ? '3,35' : '8,5'}"`)}
    ${save('saveCounter', 'Lưu, khách thấy ngay')}`,
  );
}

const SURE_WORDS = {
  accepted: ['Chủ nhà đồng ý?', () => 'đồng ý mức này'],
  refused: ['Chủ nhà không nhận?', () => 'không nhận mức này'],
  countered: ['Gửi mức này cho khách?', (customer) => `muốn ${visits.formatOffer(customer, state.visitForm.reply)}`],
};

/** Below the floor price the owner of the company answers first. The customer hears nothing before that. */
function belowFloorSheet(customer, check) {
  const isSent = isWaitingForPrice(customer.id, customer.homeId, check.priceToApprove);
  return sheet(
    'Dưới giá sàn, chưa báo khách được',
    `<p><b>${check.text}.</b> Chủ công ty duyệt thì khách mới được báo.</p>${
      isSent ? '<p><b>Đã gửi, chờ chủ công ty duyệt.</b></p>' : save('saveAnswer', 'Chủ nhà đồng ý, gửi chủ công ty duyệt')
    }`,
  );
}

/** The customer reads the answer at once, so a slip of the finger is caught here. */
function sureSheet() {
  const { customerId, answer, reply } = state.visitForm;
  const customer = book.findCustomer(customerId);
  const [title, tellAnswer] = SURE_WORDS[answer];
  if (answer !== 'refused') {
    const price = answer === 'countered' ? reply : readSavedPrice(customer.offerPrice, customer.line);
    const check = book.checkPrice(customer, book.findHome(customer.homeId), price);
    if (check.priceToApprove) return belowFloorSheet(customer, check);
  }
  return sheet(
    title,
    `<p>${escapeHtml(customer.name)} trả ${visits.formatOffer(customer, customer.offerPrice)}. Khách sẽ đọc được ngay là chủ nhà ${tellAnswer(customer)}.</p>${save('saveAnswer', 'Đúng, báo khách')}`,
  );
}

const SHEETS = {
  home: homeSheet,
  viewing: viewingSheet,
  counter: counterSheet,
  sure: sureSheet,
};
export function visitSheet() {
  const { kind, homeId, customerId } = state.visitForm;
  if (homeId ? book.findHome(homeId).id : book.findCustomer(customerId)) return SHEETS[kind]?.() ?? sheet(...DEAL_SHEETS[kind]());
  state.visitForm = null; // the customer or home left the book while the sheet was open
  return '';
}
