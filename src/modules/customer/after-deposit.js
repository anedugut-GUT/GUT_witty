/* From the deposit on: how far everything is, the day of the keys, and the home someone lives in now. */
import { addDays, formatDate } from './moments.js';
import { askTwice, bill, main, nowCard, parts, pressed, second, tone } from './pieces.js';
import { icon } from './icons.js';

export const newHomeBook = () => ({ repair: { place: '', text: '' }, keep: { from: '', to: '' } });
export const HOME_BOOK_REPLIES = {
  confirmHandover: 'Đã lưu. Biên bản này luôn ở đây.',
  reportRepair: 'Công ty đã nhận. Tình trạng hiện ngay tại đây.',
  answerLease: 'Đã báo công ty và chủ nhà.',
  tellWish: 'Công ty đã nhận. Sale sẽ liên lạc với bạn.',
  closeDays: 'Đã giữ những ngày này cho bạn.',
  openDays: 'Đã mở lại cho khách đặt.',
};
/** For a view of an older server that knows the step and nothing more. */
export const BUYING_STEP = {
  deposited: ['Bạn đã đặt cọc', 'Bước kế tiếp là ký giấy tờ.'],
  signed: ['Bạn đã ký giấy tờ', 'Bước kế tiếp là nhận nhà.'],
  movedIn: ['Bạn đã nhận nhà', 'Mọi giấy tờ vẫn ở đây.'],
};

/* ---- The steps between the deposit and the keys ---- */

const SALE_STEPS = {
  contract: 'Ký công chứng',
  loan: 'Ngân hàng cho vay',
  tax: 'Nộp thuế',
  transfer: 'Sang tên sổ hồng',
  keys: 'Bàn giao nhà',
};
const RENTAL_STEPS = { contract: 'Ký hợp đồng', payment: 'Đóng cọc và tháng đầu', keys: 'Bàn giao nhà' };
const HOMESTAY_STEPS = { contract: 'Ký giao quản lý', setup: 'Sửa soạn nhà', listing: 'Đăng lên trang đặt phòng', keys: 'Giao chìa khóa' };
export const isRental = (view) => (view.role === 'homeOwner' ? view.home.line !== 'Mua bán' : view.role === 'renter');
const stepNames = (view) => (view.home.line === 'Homestay' ? HOMESTAY_STEPS : isRental(view) ? RENTAL_STEPS : SALE_STEPS);
const STATE_WORDS = { done: 'Xong', working: 'Đang làm', waiting: 'Chưa tới', skipped: 'Không cần' };

/** Who does it, seen from the person who reads: the customer is "you" on their own page. */
function whoText(view, who) {
  const isOwner = view.role === 'homeOwner';
  const other = isRental(view) ? 'người thuê' : 'người mua';
  const words = {
    company: view.agent || 'Công ty',
    customer: isOwner ? other.replace('n', 'N') : 'Bạn',
    homeOwner: isOwner ? 'Bạn' : 'Chủ nhà',
    both: isOwner ? `Bạn và ${other}` : 'Bạn và chủ nhà',
    bank: 'Ngân hàng',
    notary: 'Phòng công chứng',
    taxOffice: 'Cơ quan thuế, đất đai',
  };
  return words[who] ?? '';
}

export function dealList(view) {
  const names = stepNames(view);
  return `<ol class="deal">${view.deal
    .map(
      ({ id, state, day, who }) =>
        `<li class="${state}"><i role="img" aria-label="${STATE_WORDS[state]}">${state === 'working' ? icon('clock', 17) : state === 'waiting' ? '' : icon('check', 17)}</i><span><b>${names[id]}</b>${who ? `<span class="soft">${whoText(view, who)}</span>` : ''}</span><span class="day">${state === 'skipped' ? 'Không cần' : day ? formatDate(day) : ''}</span></li>`,
    )
    .join('')}</ol>`;
}

/** The step everything waits for, who does it and when. A missing day is said as well: silence makes people think of the worst. */
export function dealNow(view) {
  const { deal, today } = view;
  const step = deal.find(({ state }) => state === 'working') ?? deal.find(({ state }) => state === 'waiting') ?? deal.at(-1);
  const needed = deal.filter(({ state }) => state !== 'skipped');
  const isLate = step.state !== 'done' && Boolean(step.day) && step.day < today;
  const mine = view.role === 'homeOwner' ? 'homeOwner' : 'customer';
  const isMine = [mine, 'both'].includes(step.who);
  const day = step.day ? `${isLate ? 'Trễ hẹn' : 'Dự kiến'} ${formatDate(step.day)}` : 'Chưa có ngày hẹn';
  return {
    card: `${nowCard({
      kind: 'gold',
      label: tone(
        isLate ? 'needed' : 'waiting',
        `${isMine ? 'Việc của bạn' : 'Đang làm'} · bước ${needed.indexOf(step) + 1} trên ${needed.length}`,
      ),
      title: stepNames(view)[step.id],
      text: [whoText(view, step.who), day].filter(Boolean).join(' · '),
    })}<section id="deal-list">${dealList(view)}</section>`,
  };
}

/* ---- The home someone lives in ---- */

const DAYS_TO_ASK = 90;
const isLeaseNear = ({ lease, today }) => Boolean(lease) && lease.end >= today && lease.end <= addDays(today, DAYS_TO_ASK);
export const fullDay = (day) => `${formatDate(day)}/${day.slice(0, 4)}`;
const LEASE_WORDS = { stay: 'Bạn muốn ở tiếp', leave: 'Bạn sẽ trả nhà', unsure: 'Bạn chưa quyết' };
const LEASE_BUTTONS = { stay: 'Tôi ở tiếp', leave: 'Tôi sẽ trả nhà', unsure: 'Chưa quyết' };
const handoverBill = ({ items }) => bill(items.map(({ name, value }) => [name, value]));
const openRepairs = (repairs = []) => repairs.filter(({ state }) => state !== 'done').length;

function leaseNow({ lease }) {
  const answer = (wish) => second(`lease-${wish}`, LEASE_BUTTONS[wish], { action: 'answerLease', wish });
  if (lease.wish)
    return {
      card: nowCard({
        label: tone('done', 'Đã báo công ty'),
        title: LEASE_WORDS[lease.wish],
        text: `Hợp đồng hết ngày ${fullDay(lease.end)}. Đổi ý thì bấm lại.`,
        more: Object.keys(LEASE_BUTTONS)
          .filter((wish) => wish !== lease.wish)
          .map(answer)
          .join(''),
      }),
    };
  return {
    card: nowCard({
      kind: 'gold',
      label: tone('needed', 'Bạn cần trả lời'),
      title: 'Ở tiếp hay trả nhà?',
      text: `Hợp đồng hết ngày ${fullDay(lease.end)}. Chủ nhà cũng thấy câu trả lời.`,
      more: answer('leave') + answer('unsure'),
    }),
    action: main('lease-stay', LEASE_BUTTONS.stay, { action: 'answerLease', wish: 'stay' }),
  };
}

export function homeNow(state, view) {
  const { handover } = view;
  if (handover && !handover.seenOn)
    return {
      card: nowCard({
        kind: 'gold',
        label: tone('needed', 'Bạn cần xem lại'),
        title: 'Có đủ như này không?',
        text: 'Sai chỗ nào thì nói sale sửa trước.',
        more: handoverBill(handover),
      }),
      action: main('confirm-handover', 'Tôi đã nhận đủ', { action: 'confirmHandover', 'handover-mark': handover.mark }),
    };
  if (isLeaseNear(view)) return leaseNow(view);
  const waiting = openRepairs(view.repairs);
  return {
    card: nowCard({
      label: tone('done', 'Đã nhận nhà'),
      title: 'Nhà của bạn',
      text: waiting ? `${waiting} chỗ đang chờ sửa.` : 'Hỏng gì thì báo ở ngay dưới.',
    }),
  };
}

const PLACES = { water: 'Nước', power: 'Điện', roof: 'Trần, tường', door: 'Cửa, khóa', machine: 'Máy móc', other: 'Chỗ khác' };
const REPAIR_WORDS = { sent: ['needed', 'Công ty vừa nhận'], working: ['waiting', 'Đang sửa'], done: ['done', 'Đã sửa xong'] };
export const repairLines = (repairs) =>
  repairs
    .map(
      ({ place, state, day, doneOn, text }) =>
        `<div class="repair">${tone(...REPAIR_WORDS[state])}<b>${PLACES[place]}</b>${text ? `<p>${text}</p>` : ''}<span class="soft">Báo ngày ${formatDate(day)}${doneOn ? `, xong ngày ${formatDate(doneOn)}` : ''}</span></div>`,
    )
    .join('');
const repairForm = ({ repair }, view) =>
  `<p><b>Chỗ nào hỏng?</b></p><div class="times">${Object.entries(PLACES)
    .map(([place, text]) => pressed(`place-${place}`, text, repair.place === place, { 'repair-place': place }))
    .join(
      '',
    )}</div><label for="repair-text">Kể ngắn gọn</label><textarea id="repair-text" maxlength="200" rows="3" placeholder="Ví dụ: vòi bếp chảy yếu từ hôm qua">${repair.typed ?? ''}</textarea>
  <p class="soft">Chỉ công ty đọc.${isRental(view) ? ' Chủ nhà chỉ biết chỗ nào hỏng và sửa tới đâu.' : ''}</p>${second('send-repair', 'Báo công ty', { action: 'reportRepair' })}`;

const WISHES = {
  friend: ['message', 'Giới thiệu người quen', 'Sale hỏi bạn cách liên lạc, không tự gọi họ'],
  rentOut: ['home', 'Cho thuê căn này', 'Công ty tìm người thuê, dùng lại giấy tờ đã có'],
  homestay: ['bed', 'Giao công ty làm homestay', 'Công ty tới xem nhà rồi đưa bài tính'],
  sell: ['bank', 'Bán căn này', 'Công ty xem mức giá mấy căn gần đó'],
  buy: ['home', 'Tìm mua một căn', 'Nói tầm tiền, công ty chọn căn cho bạn xem'],
  otherHome: ['home', 'Tôi còn căn khác', 'Bán, cho thuê hoặc làm homestay'],
};
const WISHES_OF_ROLE = {
  buyer: ['rentOut', 'homestay', 'sell', 'friend'],
  renter: ['buy', 'friend'],
  homeOwner: ['otherHome', 'buy', 'friend'],
};
export const nextWishes = (state, view) =>
  `<h3 class="group-title">Muốn làm gì tiếp?</h3>${parts(
    state,
    WISHES_OF_ROLE[view.role].map((wish) => {
      const [iconName, title, detail] = WISHES[wish];
      const told = view.wishes?.[wish];
      return {
        id: `next-${wish}`,
        iconName,
        title,
        value: told ? `Đã báo ${formatDate(told)}` : '',
        kind: told ? 'done' : '',
        body: `<p>${detail}.</p>${told === view.today ? '<p>Công ty đã nhận hôm nay.</p>' : second(`wish-${wish}`, 'Báo công ty giúp tôi', { action: 'tellWish', wish })}`,
      };
    }),
  )}`;

export function livingParts(state, view) {
  const { handover, repairs = [], lease } = view;
  const waiting = openRepairs(repairs);
  return `${parts(state, [
    {
      id: 'repairs',
      iconName: 'alert',
      title: 'Báo chỗ hỏng',
      value: waiting ? `${waiting} đang chờ sửa` : '',
      kind: 'waiting',
      body: repairLines(repairs) + repairForm(state, view),
    },
    ...(handover?.seenOn
      ? [
          {
            id: 'handover',
            iconName: 'paper',
            title: 'Biên bản nhận nhà',
            value: formatDate(handover.seenOn),
            body: handoverBill(handover),
          },
        ]
      : []),
    ...(lease && !isLeaseNear(view)
      ? [
          {
            id: 'lease',
            iconName: 'calendar',
            title: 'Hạn thuê nhà',
            value: fullDay(lease.end),
            body: `<p>Trước đó ${DAYS_TO_ASK} ngày, trang này hỏi bạn ở tiếp hay trả nhà.</p>`,
          },
        ]
      : []),
    { id: 'deal-steps', iconName: 'check', title: 'Các bước đã qua', body: dealList(view) },
  ])}${nextWishes(state, view)}`;
}

/* ---- Days the owner of a homestay keeps for the family ---- */

export function keepDays(state, view) {
  const kept = (view.closedDays ?? [])
    .map(({ from, to }) => {
      const id = `open-${from}`;
      return `<div class="kept"><b>${formatDate(from)} tới ${formatDate(to)}</b>${askTwice(state, id, 'Mở lại', 'Mở lại những ngày này cho khách đặt?', 'Mở lại', { action: 'openDays', from, to })}</div>`;
    })
    .join('');
  const day = (name, text) =>
    `<label for="keep-${name}">${text}<input type="date" id="keep-${name}" data-keep="${name}" min="${view.today}" value="${state.keep[name]}"></label>`;
  return `${kept}<div class="pair">${day('from', 'Từ ngày')}${day('to', 'Tới ngày')}</div><p class="soft">Trùng ngày đã có khách đặt thì công ty báo lại bạn.</p>${second('keep-days', 'Giữ nhà cho tôi', { action: 'closeDays' })}`;
}

/* ---- Typed words. Typing never draws the page again; what was typed is kept for the next time it is drawn. ---- */

const escapeText = (text) => text.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`);
export function typeHomeBook({ target }, state) {
  if (target.id === 'repair-text') Object.assign(state.repair, { text: target.value, typed: escapeText(target.value) });
  else if (target.dataset.keep) state.keep[target.dataset.keep] = target.value;
  else return false;
  return true;
}
/** The details of the actions that need more than a press. */
export const typedDetails = (action, state) =>
  ({ reportRepair: { place: state.repair.place, text: state.repair.text }, closeDays: { ...state.keep } })[action] ?? {};
