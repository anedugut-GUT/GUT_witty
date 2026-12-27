/* The hello: three things this page does. It opens by itself the first time, once more after the deposit and after the keys,
   and whenever somebody presses the question mark. */
import { icon } from './icons.js';

const DEAL_POINTS = [
  ['clock', 'Đang tới bước nào'],
  ['eye', 'Ai đang lo, ngày nào xong'],
  ['paper', 'Giấy tờ luôn ở đây'],
];
const HELLOS = {
  looking: {
    title: 'Mọi thứ về căn nhà nằm ở đây',
    points: [
      ['calendar', 'Khung vàng: việc của bạn lúc này'],
      ['bank', 'Bấm từng dòng: tiền, giấy tờ, trả giá'],
      ['clock', 'Đổi giờ hay hủy lịch, tự bấm là xong'],
    ],
  },
  deposit: { title: 'Từ đây bạn theo dõi tới lúc nhận nhà', points: DEAL_POINTS },
  living: {
    title: 'Đây là sổ nhà của bạn',
    points: [
      ['check', 'Xem lại lúc nhận nhà'],
      ['alert', 'Hỏng gì thì báo ở đây'],
      ['message', 'Muốn bán, cho thuê thì bấm ở dưới'],
    ],
  },
  owner: {
    title: 'Đây là trang riêng của chủ nhà',
    points: [
      ['clock', 'Mở giờ cho khách tới xem'],
      ['bank', 'Trả lời giá ngay tại đây'],
      ['message', 'Biết khách nghĩ gì sau khi xem'],
    ],
  },
  ownerDeal: { title: 'Nhà bạn đã có khách đặt cọc', points: DEAL_POINTS },
  homestay: {
    title: 'Đây là trang của chủ homestay',
    points: [
      ['bank', 'Tháng này còn lại bao nhiêu'],
      ['calendar', 'Muốn về ở thì giữ ngày'],
      ['home', 'Còn căn khác thì báo ở dưới'],
    ],
  },
};

/** Which hello belongs to this view. */
export function stageOf(view) {
  const isOwner = view.role === 'homeOwner';
  if (isOwner && view.home.line === 'Homestay') return 'homestay';
  if (isOwner) return view.deal ? 'ownerDeal' : 'owner';
  if (view.step === 'movedIn') return 'living';
  return view.deal && view.home ? 'deposit' : 'looking';
}

export function drawHello(stage) {
  const { title, points } = HELLOS[stage];
  const lines = points.map(([name, text]) => `<li><span class="round">${icon(name, 23)}</span><b>${text}</b></li>`);
  return `<div class="sheet-back" data-help="close"><div class="sheet" id="sheet" tabindex="-1" role="dialog" aria-modal="true" aria-label="${title}"><h2>${title}</h2><ul>${lines.join('')}</ul>
  <button type="button" class="main-button" id="help-done" data-help="close">Tôi hiểu rồi</button></div></div>`;
}

const SEEN = 'customer-hello-seen';
const readSeen = () => {
  try {
    return JSON.parse(localStorage.getItem(SEEN)) ?? [];
  } catch {
    return [];
  }
};
export const isNewStage = (stage) => !readSeen().includes(stage);
export function rememberStage(stage) {
  try {
    localStorage.setItem(SEEN, JSON.stringify([...new Set([...readSeen(), stage])]));
  } catch {
    // A private window keeps nothing, so the hello comes back next time.
  }
}
