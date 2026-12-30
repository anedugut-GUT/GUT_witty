/* The page of someone who gave the company a home: to sell, to let, or to run as a homestay. */
import { dealList, dealNow, fullDay, isRental, keepDays, nextWishes, repairLines } from './after-deposit.js';
import { greet, priceStepper } from './customer-page.js';
import { addDays, formatDate, formatTime } from './moments.js';
import { exactMoney, exactPrice } from './rules.js';
import { addressPart, myDataParts, peopleParts } from './shared-parts.js';
import {
  askTwice,
  bill,
  dayTimes,
  factsOf,
  gallery,
  homeThumbs,
  main,
  momentId,
  nowCard,
  page,
  pair,
  papersPart,
  parts,
  photoCredits,
  pressed,
  priceCard,
  priceText,
  quiet,
  second,
  sureBox,
  tone,
  whenText,
} from './pieces.js';

const USUAL_TIMES = ['09:00', '10:30', '15:00', '17:30'];
const DAYS_TO_OPEN = 7;
const OPINION_NAMES = { wantsHome: 'Muốn lấy căn này', needsTime: 'Cần nghĩ thêm', notSuitable: 'Không hợp' };
const OFFER_NAMES = { waiting: 'Chờ bạn', accepted: 'Đã đồng ý', refused: 'Không nhận' };
const LEASE_NEWS = { stay: 'Người thuê muốn ở tiếp', leave: 'Người thuê sẽ trả nhà', unsure: 'Người thuê chưa quyết' };

const busyData = (at) => ({ action: 'closeTime', at, sure: true });
const BUSY_QUESTION = 'Báo bận? Khách sẽ được mời chọn giờ khác.';
const busyButton = (state, at) => askTwice(state, momentId('busy', at), 'Tôi bận giờ này', BUSY_QUESTION, 'Báo bận', busyData(at));

/* ---- Now ---- */

function offerNow(state, view, { key: offerId, price }) {
  const isAnswering = state.asking === 'counter';
  const isSure = state.asking === 'refuse-offer';
  const answer = (word) => ({ action: 'answerOffer', offer: offerId, answer: word });
  const refuse = askTwice(state, 'refuse-offer', 'Không nhận', 'Trả lời khách là không nhận mức này?', 'Không nhận', answer('refuse'));
  const counter = () =>
    priceStepper(view.home.price, state, 'send-counter', answer('counter')) +
    quiet('counter', 'Thôi, không trả mức khác', { ask: 'counter' });
  return {
    card: nowCard({
      kind: 'gold',
      label: tone('needed', 'Bạn cần trả lời'),
      title: `Khách trả ${exactPrice(price)}`,
      text: `Đang chào ${priceText(view.home.price, isRental(view))}. Đồng ý ở đây chưa phải nhận cọc.`,
      more: isAnswering ? counter() : isSure ? refuse : pair(second('counter', 'Trả mức khác', { ask: 'counter' }), refuse),
    }),
    action: isAnswering || isSure ? '' : main('accept-offer', 'Đồng ý mức này', answer('accept')),
  };
}

function afterDealNow(view) {
  const isOver = view.deal.find(({ id }) => id === 'keys').state === 'done';
  if (!isOver) return dealNow(view);
  if (!isRental(view)) {
    return { card: nowCard({ label: tone('done', 'Xong'), title: 'Đã bàn giao nhà', text: 'Cảm ơn bạn đã gửi nhà cho công ty.' }) };
  }
  const { lease } = view;
  return {
    card: nowCard({
      kind: lease?.wish === 'leave' ? 'gold' : '',
      title: LEASE_NEWS[lease?.wish] ?? 'Nhà đang có người ở',
      text: lease ? `Hợp đồng thuê hết ngày ${fullDay(lease.end)}.` : 'Chưa ghi ngày hết hạn thuê.',
    }),
  };
}

function newsNow(state, view) {
  if (view.deal) return afterDealNow(view);
  const waiting = view.offers.find((offer) => offer.state === 'waiting');
  if (waiting) return offerNow(state, view, waiting);
  const [viewing] = view.viewings;
  if (viewing) {
    const isAgreed = viewing.state === 'agreed';
    return {
      card: nowCard({
        kind: 'gold',
        label: tone(isAgreed ? 'done' : 'waiting', isAgreed ? 'Có khách tới xem' : 'Chờ khách trả lời'),
        title: whenText(viewing.at),
        more: busyButton(state, viewing.at),
      }),
    };
  }
  if (view.openTimes.length) return { card: nowCard({ title: 'Chưa có tin mới', text: 'Khách đặt giờ là hiện ngay ở đây.' }) };
  return {
    card: nowCard({ title: 'Mở giờ cho khách xem nhà', text: 'Bạn bấm giờ mình ở nhà, khách tự đặt.' }),
    action: main('go-times', 'Mở giờ xem nhà', { open: 'open-times' }, 'clock'),
  };
}

/* ---- Lines that open ---- */

/** The next days, four usual times a day, and any other time that is already open. */
function openTimesBody(state, view) {
  // An agent may agree on a time the owner never opened. It stands here as well, so the owner can say they are busy.
  const open = new Map([...view.openTimes.map((time) => [time.at, time.isBooked]), ...view.viewings.map(({ at }) => [at, true])]);
  const days = Array.from({ length: DAYS_TO_OPEN }, (_, index) => addDays(view.today, index + 1));
  const usual = days.flatMap((day) => USUAL_TIMES.map((time) => `${day}T${time}`));
  const moments = [...new Set([...usual, ...open.keys()])].filter((moment) => moment > view.now).sort();
  const asked = moments.find((moment) => state.asking === momentId('busy', moment));
  const isAskedAbove = view.viewings[0]?.at === asked && !view.offers.some((offer) => offer.state === 'waiting');
  const draw = (moment) => {
    const isBooked = open.get(moment);
    const data = isBooked ? { ask: momentId('busy', moment) } : { action: open.has(moment) ? 'closeTime' : 'openTime', at: moment };
    return pressed(momentId('open', moment), `${formatTime(moment)}${isBooked ? '<small>có khách</small>' : ''}`, open.has(moment), data);
  };
  const question =
    asked && !isAskedAbove ? sureBox(momentId('busy', asked), `${whenText(asked)}. ${BUSY_QUESTION}`, 'Báo bận', busyData(asked)) : '';
  return `<p>Bấm giờ bạn ở nhà. Khách chỉ đặt được giờ xanh.</p>${question}${dayTimes(moments, draw)}`;
}

function viewingsPart(view) {
  const isFirstAbove = !view.deal && !view.offers.some((offer) => offer.state === 'waiting');
  const viewings = isFirstAbove ? view.viewings.slice(1) : view.viewings;
  if (!viewings.length) return [];
  const lines = viewings.map(({ at }) => `<div class="kept"><b>${whenText(at)}</b></div>`).join('');
  return [
    {
      id: 'viewings',
      iconName: 'calendar',
      title: 'Khách tới xem',
      value: `${viewings.length} lịch`,
      body: `${lines}<p class="soft">Bận giờ nào thì bấm giờ đó ở dòng Giờ mở cửa.</p>`,
    },
  ];
}

const offersPart = ({ offers }) =>
  offers.length
    ? [
        {
          id: 'offers',
          iconName: 'bank',
          title: 'Các mức khách trả',
          value: `${offers.length} mức`,
          body: bill(
            offers.map(({ price, state, reply }) => [
              exactPrice(price),
              state === 'countered' ? `Bạn trả lời ${exactPrice(reply)}` : OFFER_NAMES[state],
            ]),
          ),
        },
      ]
    : [];

const opinionsPart = ({ opinions }) =>
  opinions.length
    ? [
        {
          id: 'opinions',
          iconName: 'message',
          title: 'Khách nói gì sau khi xem',
          value: `${opinions.length} ý kiến`,
          body: bill(
            Object.entries(OPINION_NAMES).map(([code, name]) => [name, String(opinions.filter((opinion) => opinion === code).length)]),
          ),
        },
      ]
    : [];

function repairsPart(view) {
  if (!view.deal || !isRental(view)) return [];
  const { repairs = [] } = view;
  const waiting = repairs.filter((repair) => repair.state !== 'done').length;
  return [
    {
      id: 'repairs',
      iconName: 'alert',
      title: 'Chỗ hỏng trong nhà',
      value: waiting ? `${waiting} đang chờ` : 'Không có',
      body: repairLines(repairs) || '<p>Người thuê báo hỏng là hiện ở đây.</p>',
    },
  ];
}

const timesPart = (state, view) => ({
  id: 'open-times',
  iconName: 'clock',
  title: 'Giờ mở cửa',
  value: view.openTimes.length ? `Đang mở ${view.openTimes.length} giờ` : 'Chưa mở',
  body: openTimesBody(state, view),
});

const saleParts = (state, view) => [
  view.deal ? { id: 'deal-steps', iconName: 'check', title: 'Các bước', body: dealList(view) } : timesPart(state, view),
  ...viewingsPart(view),
  ...offersPart(view),
  ...opinionsPart(view),
  ...repairsPart(view),
  papersPart(view.papers),
  addressPart(view.home),
];

/* ---- A homestay, month by month ---- */

const monthName = (month) => `Tháng ${+month.slice(5)}/${month.slice(0, 4)}`;
const leftOf = ({ income, costs }) => Math.round((income - costs) * 1000) / 1000;
const signed = (millions) => `${millions < 0 ? 'Lỗ ' : ''}${exactMoney(Math.abs(millions))}`;
const reportBill = (report) =>
  `${bill([
    ['Khách ở', `${report.nights} đêm`],
    ['Tiền thu', exactMoney(report.income)],
    ['Tiền chi', exactMoney(report.costs)],
  ])}<p class="soft">${report.paidOn ? `Đã chuyển ${formatDate(report.paidOn)}.` : 'Chưa chuyển tiền.'} Chưa tính phí quản lý.</p>`;

function homestayNow(view) {
  const [newest] = view.reports ?? [];
  if (newest) {
    const label = tone('done', `${monthName(newest.month)}, còn lại`);
    return { card: nowCard({ label, title: signed(leftOf(newest)), more: reportBill(newest) }) };
  }
  const isRunning = view.deal?.find(({ id }) => id === 'keys').state === 'done';
  if (isRunning) {
    const text = 'Hết tháng đầu là có tiền thu, tiền chi ở đây.';
    return { card: nowCard({ label: tone('done', 'Đang quản lý'), title: 'Công ty đang lo căn nhà', text }) };
  }
  if (view.deal) return dealNow(view);
  const [visit] = view.viewings;
  if (!visit) return { card: nowCard({ title: 'Chưa ký giao quản lý', text: 'Có lịch xem nhà hay bài tính là hiện ngay ở đây.' }) };
  return {
    card: nowCard({
      kind: 'gold',
      label: tone('waiting', 'Công ty tới xem nhà'),
      title: whenText(visit.at),
      text: `Xem phòng, đồ đạc và giấy tờ. Chưa phải ký gì.${visit.state === 'waiting' ? ' Đang chờ bạn trả lời.' : ''}`,
    }),
  };
}

const homestayParts = (state, view) => [
  {
    id: 'kept-days',
    iconName: 'calendar',
    title: 'Giữ ngày về ở',
    value: view.closedDays?.length ? `${view.closedDays.length} khoảng ngày` : '',
    body: keepDays(state, view),
  },
  ...(view.reports ?? []).slice(1).map((report) => ({
    id: `report-${report.month}`,
    iconName: 'bank',
    title: monthName(report.month),
    value: signed(leftOf(report)),
    body: reportBill(report),
  })),
  papersPart(view.papers),
  addressPart(view.home),
];

/* ---- The page ---- */

export function ownerPage(state, view) {
  const { home } = view;
  const isHomestay = home.line === 'Homestay';
  const { card, action } = isHomestay ? homestayNow(view) : newsNow(state, view);
  const isOver = view.deal?.find(({ id }) => id === 'keys')?.state === 'done';
  const top = priceCard({
    price: isHomestay ? home.name || 'Homestay của bạn' : priceText(home.price, isRental(view)),
    name: isHomestay ? home.district || 'Homestay' : home.name,
    facts: [factsOf(home), home.isTaken ? 'Đã có khách đặt cọc' : home.step].filter(Boolean).join(' · '),
  });
  const lines = [...(isHomestay ? homestayParts(state, view) : saleParts(state, view)), ...peopleParts(view)];
  return page({
    greeting: view.person ? greet(view) : 'Chào chủ nhà',
    pictures: gallery(home),
    side: top + card,
    action,
    rest: `${homeThumbs(home)}${parts(state, lines)}${isHomestay || isOver ? nextWishes(state, view) : ''}${myDataParts(state, view)}${photoCredits(home)}
      <p class="soft updated">Cập nhật <span id="read-at">${formatTime(view.now)}</span>. Link của riêng bạn, đừng gửi cho ai.</p>`,
  });
}
