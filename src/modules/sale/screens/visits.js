/* What the customer sees and presses on their own link, as the agent sees it. */
import { escapeHtml, formatDay, icon } from '../format.js';
import { linkTarget } from '../links.js';
import { book, CURRENT_AGENT, stageOf, state } from '../state.js';

const { visits } = book;

const line = (name, value, emptyText = 'Chưa có') =>
  `<div class="visit-line"><span>${name}</span><b>${value ? escapeHtml(value) : emptyText}</b></div>`;
const UNKNOWN = 'Chưa có thông tin này';
const press = (action, text, look = 'w', data = '') => `<button class="btn ${look}" data-visit="${action}" ${data}>${text}</button>`;

const LOCK = '<button class="btn w" data-link="close">Khóa link đã gửi</button>';

/** Sends the person the link to their own screens. */
function linkPart(row, isHome) {
  if (!linkTarget(row, isHome)) return '';
  const who = isHome ? 'chủ nhà' : 'khách';
  if (state.link?.id !== row.id)
    return `<div class="link-part"><b>Màn riêng của ${who}</b><p>${isHome ? 'Chủ nhà tự mở giờ, trả lời giá.' : 'Khách tự xem giá, giấy tờ, tự đổi lịch.'} Không cần đăng nhập, dùng trong 30 ngày.</p>
    <button class="btn y" data-link="make">Tạo link cho ${who}</button>${LOCK}</div>`;
  return `<div class="link-part"><b>Tin gửi ${who}</b><p class="link-text">${escapeHtml(state.link.text)}</p><button class="btn y" data-link="send">Gửi qua Zalo hoặc chép tin</button><p>Ai có link này cũng xem được. Chỉ gửi đúng người. Gửi nhầm thì khóa ngay.</p>${LOCK}</div>`;
}

/** The newest presses of the agent's own customers. They are not calls by the agent, so no warning goes quiet because of them. */
export function ownPressesCard(customers) {
  const presses = visits.recentPresses(customers).slice(0, 5);
  if (!presses.length) return '';
  return `<div id="own-presses" class="card visit-card"><h2>Khách vừa tự bấm</h2>${presses
    .map(
      ({ customer, entry }) =>
        `<button class="visit-press" data-open="${customer.id}"><span><b>${escapeHtml(customer.name)}</b>${escapeHtml(visits.pressText(entry))}</span><small>${entry.date === book.TODAY ? 'Hôm nay' : formatDay(entry.date)}</small></button>`,
    )
    .join('')}</div>`;
}

/** What the home owner asked for on their link. Above everything else, so nobody calls before reading it. */
export function homeOwnerNotice(home) {
  const lines = [
    ...(book.requests.homeOwnerWantsNoContact(home)
      ? ['<b>Chủ nhà xin đừng gọi và nhắn</b><p>Chủ nhà vẫn tự mở giờ và trả lời giá trên link. Chờ chủ nhà tự mở liên hệ lại.</p>']
      : []),
    ...book.requests.openRequestsOfHome(home).map((words) => `<b>Chủ nhà ${words}</b><p>Chủ công ty đã có việc này trong danh sách.</p>`),
  ];
  return lines.length ? `<div id="home-owner-notice" class="card visit-card">${lines.join('')}</div>` : '';
}

export function homeVisitCard(home) {
  if (home.line === 'HS' || home.step >= 4) return '';
  const times = visits.comingTimesOf(home);
  const missing = visits.openPapers(home).map(({ name, isProblem }) => name + (isProblem ? ' (đang vướng)' : ''));
  return `<div id="home-visit" class="card visit-card"><h2>Khách đang thấy gì ở căn này</h2>
  ${line('Giờ xem còn mở', times.length ? `${times.length} giờ, gần nhất ${visits.formatMoment(times[0])}` : '', 'Chưa mở giờ nào')}
  ${line('Chỗ gặp', home.meetingPlace, UNKNOWN)}
  ${
    home.line === 'CT'
      ? line(
          'Chi phí mỗi tháng',
          String(home.monthlyCosts ?? '')
            .split('\n')
            .filter(Boolean)
            .join(', '),
          UNKNOWN,
        )
      : ''
  }
  ${line('Giấy chưa xong', missing.length ? missing.join(', ') : 'Đã xong hết')}
  ${home.agent === CURRENT_AGENT ? press('editHome', `${icon('plus', 20)}Nhập giờ, chỗ gặp, giấy tờ`, 'y') : ''}${linkPart(home, true)}</div>`;
}

function offerPart(customer, canAct) {
  const { waiting, accepted, refused, countered } = visits.OFFER_STATES;
  const { offerState, offerPrice, offerReply } = customer;
  if (![waiting, accepted, refused, countered].includes(offerState)) return line('Mức giá khách trả', '');
  const answer = offerState === countered ? `Chủ nhà trả lời ${visits.formatOffer(customer, offerReply)}` : offerState;
  const shown = line('Mức giá khách trả', `${visits.formatOffer(customer, offerPrice)} · ${answer}`);
  if (offerState !== waiting || !canAct) return shown;
  return `${shown}<p>Chủ nhà tự trả lời được trên màn của họ. Bạn hỏi hộ thì ghi ở đây, khách thấy ngay.</p>
  <div class="row">${press('acceptOffer', 'Chủ nhà đồng ý')}${press('refuseOffer', 'Không nhận')}</div>${press('counterOffer', 'Chủ nhà trả giá khác')}`;
}

/** Viewing, opinion and offer of one customer. */
export function customerVisitCard(customer) {
  if (customer.line === 'HS' || stageOf(customer) >= 4) return '';
  if (!customer.homeId)
    return `<div id="customer-visit" class="card visit-card"><h2>Khách chưa chọn căn</h2><p>Link vẫn dùng được: khách thấy căn hợp mức giá và tự chọn.</p>${linkPart(customer, false)}</div>`;
  const viewing = customer.viewingAt ? `${visits.formatMoment(customer.viewingAt)} · ${customer.viewingState || 'Chờ khách trả lời'}` : '';
  const canAct = customer.carer === CURRENT_AGENT && visits.isOnOffer(book.findHome(customer.homeId), customer);
  const clash = visits.clashOf(customer);
  return `<div id="customer-visit" class="card visit-card"><h2>Lịch xem và mức giá</h2>
  ${line('Lịch xem', viewing)}${clash ? `<p class="visit-clash"><b>Trùng giờ.</b> ${escapeHtml(clash.name)} cũng xem lúc ${visits.formatMoment(clash.viewingAt)}. Đổi giờ một người.</p>` : ''}${line('Khách nói sau khi xem', customer.opinion)}${offerPart(customer, canAct)}
  ${canAct ? press('editViewing', customer.viewingAt ? 'Đổi giờ xem' : 'Hẹn giờ xem') : ''}${linkPart(customer, false)}</div>`;
}
