/* Viewings and prices, on the page of a customer and on the page of a home. */
import { escapeHtml, icon } from '../format.js';
import { readSavedPrice } from '../../../shared/price.js';
import { isWaitingForPrice } from '../price-approval.js';
import { book, CURRENT_AGENT, stageOf } from '../state.js';

const { visits } = book;

/** One line of a card: the name on the left, what is known on the right. */
export const infoLine = (name, value, emptyText = 'Chưa có') =>
  `<div class="info-line"><span>${name}</span><b>${value ? escapeHtml(value) : emptyText}</b></div>`;
const press = (action, text, look = 'w', data = '') => `<button class="btn ${look}" data-visit="${action}" ${data}>${text}</button>`;
const SHOWN_TIMES = 3;

/** What a customer has to know before going to see this home. */
export function homeVisitCard(home) {
  if (home.line === 'HS' || home.step >= 4) return '';
  const times = visits.comingTimesOf(home);
  const missing = visits.openPapers(home).map(({ name, isProblem }) => name + (isProblem ? ' (đang vướng)' : ''));
  const openTimes = [
    times.slice(0, SHOWN_TIMES).map(visits.formatMoment).join('; '),
    times.length > SHOWN_TIMES && `và ${times.length - SHOWN_TIMES} giờ nữa`,
  ];
  const costs = String(home.monthlyCosts ?? '')
    .split('\n')
    .filter(Boolean)
    .join(', ');
  return `<h2 class="section-title">Đi xem nhà</h2><div id="home-visit" class="card info-card">
  ${infoLine('Giờ còn mở', openTimes.filter(Boolean).join(' '), home.viewingHours ? `Chủ nhà hay rảnh ${escapeHtml(home.viewingHours.toLowerCase())}, chưa mở giờ cụ thể` : 'Chưa mở giờ nào')}
  ${infoLine('Chỗ gặp', home.meetingPlace, 'Chưa ghi')}${home.line === 'CT' ? infoLine('Chi phí mỗi tháng', costs, 'Chưa ghi') : ''}
  ${infoLine('Giấy chưa xong', missing.length ? missing.join(', ') : 'Đã xong hết')}
  ${home.agent === CURRENT_AGENT ? press('editHome', `${icon('pen', 18)}Nhập giờ, chỗ gặp, giấy tờ`) : ''}</div>`;
}

/* What the customer offered, what the home owner said, and what the agent can press for the owner. */
function offerPart(customer, canAct) {
  const { waiting, accepted, refused, countered } = visits.OFFER_STATES;
  const { offerState, offerPrice, offerReply, opinion } = customer;
  const hasOffer = [waiting, accepted, refused, countered].includes(offerState);
  if (!hasOffer && !opinion) return '';
  const card = (rest = '') =>
    `<h2 class="section-title">Mức giá</h2><div class="card info-card">${
      hasOffer
        ? infoLine('Khách trả', visits.formatOffer(customer, offerPrice)) +
          infoLine(
            'Chủ nhà trả lời',
            offerState === countered ? visits.formatOffer(customer, offerReply) : offerState === waiting ? '' : offerState,
            'Chưa trả lời',
          )
        : ''
    }${opinion ? infoLine('Khách nói sau khi xem', opinion) : ''}${rest}</div>`;
  if (offerState !== waiting || !canAct) return card();
  const check = book.checkPrice(customer, book.findHome(customer.homeId), readSavedPrice(offerPrice, customer.line));
  const approval = check.isApproved
    ? 'Chủ công ty đã duyệt mức này. Bấm "Chủ nhà đồng ý" để báo khách.'
    : check.priceToApprove
      ? isWaitingForPrice(customer.id, customer.homeId, check.priceToApprove)
        ? 'Dưới giá sàn. Đã gửi, chờ chủ công ty duyệt.'
        : 'Dưới giá sàn. Chủ nhà đồng ý rồi thì chủ công ty duyệt, sau đó mới báo khách.'
      : '';
  return card(`${approval && `<p><b>${approval}</b></p>`}<p>Chủ nhà tự trả lời được trên màn của họ. Bạn hỏi hộ thì ghi ở đây${approval ? '' : ', khách thấy ngay'}.</p>
  <div class="row">${press('acceptOffer', 'Chủ nhà đồng ý')}${press('refuseOffer', 'Không nhận')}</div>${press('counterOffer', 'Chủ nhà trả giá khác')}`);
}

/** Price and viewing of one customer. */
export function customerVisitCard(customer) {
  if (customer.line === 'HS' || stageOf(customer) >= 4 || !customer.homeId) return '';
  const canAct = customer.carer === CURRENT_AGENT && visits.isOnOffer(book.findHome(customer.homeId), customer);
  const clash = visits.clashOf(customer);
  return `${offerPart(customer, canAct)}<h2 class="section-title">Lịch xem</h2><div id="customer-visit" class="card viewing-card"><div class="row"><span class="row-text">${
    customer.viewingAt
      ? `<b>${visits.formatMoment(customer.viewingAt)}</b><small>${escapeHtml(customer.viewingState || 'Khách chưa trả lời')}</small>`
      : '<b>Chưa hẹn</b>'
  }</span>${canAct ? press('editViewing', customer.viewingAt ? 'Đổi giờ' : 'Hẹn giờ') : ''}</div>${
    clash
      ? `<p class="visit-clash"><b>Trùng giờ.</b> ${escapeHtml(clash.name)} cũng xem lúc ${visits.formatMoment(clash.viewingAt)}. Đổi giờ một người.</p>`
      : ''
  }</div>`;
}
