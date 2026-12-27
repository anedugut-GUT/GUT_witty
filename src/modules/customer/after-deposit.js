/* The screens from the deposit on: how far everything is, the day of the keys, and the home someone lives in now.
   Also the owner of a homestay, month by month. `view` comes from the server, already escaped. */
import { amount, answer, bill, chips, expandableList, status } from './parts.js';
import { askTwice, attributes, isRental, main, quiet, raised, second } from './linked-parts.js';
import { exactMoney } from './rules.js';
import { addDays, formatDate } from './moments.js';
import { icon } from './icons.js';

export const newHomeBook = () => ({ repair: { place: '', text: '' }, keep: { from: '', to: '' }, checks: new Set() });
export const HOME_BOOK_REPLIES = {
  confirmHandover: 'Đã lưu. Biên bản này luôn ở đây.',
  reportRepair: 'Công ty đã nhận. Tình trạng hiện ngay tại đây.',
  answerLease: 'Đã báo công ty và chủ nhà.',
  tellWish: 'Công ty đã nhận. Sale sẽ liên lạc với bạn.',
  closeDays: 'Đã giữ những ngày này cho bạn.',
  openDays: 'Đã mở lại cho khách đặt.',
};

/* ---- The steps between the deposit and the keys ---- */

const SALE_STEPS = {
  contract: ['Ký hợp đồng ở phòng công chứng', 'Hai bên cùng tới, mang căn cước và giấy tờ gốc'],
  loan: ['Ngân hàng cho vay', 'Ngân hàng xem hồ sơ rồi chuyển tiền'],
  tax: ['Nộp thuế và lệ phí', 'Có biên lai thì mới sang tên được'],
  transfer: ['Sang tên sổ hồng', 'Văn phòng đất đai xử lý hồ sơ'],
  keys: ['Bàn giao nhà', 'Xem lại nhà, ghi số điện nước, nhận chìa khóa'],
};
const RENTAL_STEPS = {
  contract: ['Ký hợp đồng thuê', 'Đọc kỹ tiền cọc, giá thuê và ngày hết hạn'],
  payment: ['Đóng tiền cọc và tháng đầu', 'Nhớ giữ lại biên nhận'],
  keys: ['Bàn giao nhà', 'Chụp ảnh từng phòng, ghi số điện nước'],
};
const HOMESTAY_STEPS = {
  contract: ['Ký giao quản lý', 'Đọc kỹ phần chia tiền và cách dừng hợp đồng'],
  setup: ['Sửa soạn nhà', 'Mua thêm đồ, chụp ảnh'],
  listing: ['Đăng lên trang đặt phòng', 'Có giá theo mùa'],
  keys: ['Giao chìa khóa cho công ty', 'Từ đây công ty lo khách ở'],
};
const stepNames = (view) => (view.home.line === 'Homestay' ? HOMESTAY_STEPS : isRental(view) ? RENTAL_STEPS : SALE_STEPS);
const STATE_WORDS = { done: 'Xong', working: 'Đang làm', waiting: 'Chưa tới', skipped: 'Không cần' };

/** Who does it, seen from the person who reads: the customer is "you" on their own screen. */
function whoText(view, who) {
  const isOwner = view.role === 'homeOwner';
  const words = {
    company: view.agent || 'Công ty',
    customer: isOwner ? (isRental(view) ? 'Người thuê' : 'Người mua') : 'Bạn',
    homeOwner: isOwner ? 'Bạn' : 'Chủ nhà',
    both: isOwner ? (isRental(view) ? 'Bạn và người thuê' : 'Bạn và người mua') : 'Bạn và chủ nhà',
    bank: 'Ngân hàng',
    notary: 'Phòng công chứng',
    taxOffice: 'Cơ quan thuế, đất đai',
  };
  return words[who] ?? '';
}

function dayText({ state, day }, today) {
  if (!day) return state === 'done' || state === 'skipped' ? '' : 'Chưa có ngày hẹn';
  if (state === 'done') return `Xong ngày ${formatDate(day)}`;
  return day < today ? `Hẹn ${formatDate(day)}, đang trễ` : `Dự kiến ${formatDate(day)}`;
}

const STEP_ICONS = { done: icon('check', 19), skipped: icon('check', 19), working: icon('clock', 19) };
const stepList = (view, names) =>
  `<ol class="deal">${view.deal
    .map((step, index) => {
      const [name, meaning] = names[step.id];
      const about = [whoText(view, step.who), dayText(step, view.today)].filter(Boolean).join(' · ');
      return `<li class="${step.state}"><i>${STEP_ICONS[step.state] ?? index + 1}</i><div><b>${name}</b>${
        step.state === 'skipped' ? '<span class="soft">Không cần cho căn này</span>' : `<span>${about}</span>`
      }${step.state === 'working' ? `<span class="soft">${meaning}</span>` : ''}</div><span class="state">${STATE_WORDS[step.state]}</span></li>`;
    })
    .join('')}</ol>`;

/** The step everything waits for now: the first one that is not finished. */
const currentStep = (deal) => deal.find(({ state }) => state === 'working') ?? deal.find(({ state }) => state === 'waiting');

/** The answer to "how far is it?", then all the steps. No news is said as well: silence makes people think of the worst. */
export function dealProgress(view) {
  const names = stepNames(view);
  const step = currentStep(view.deal) ?? view.deal.at(-1);
  const needed = view.deal.filter(({ state }) => state !== 'skipped');
  const position = needed.indexOf(step) + 1;
  const [name, meaning] = names[step.id];
  const isLate = Boolean(step.day) && step.day < view.today;
  const about = [whoText(view, step.who) && `${whoText(view, step.who)} đang lo`, dayText(step, view.today)].filter(Boolean).join('. ');
  return `${raised(
    `${status(isLate ? 'needed' : 'waiting', `Bước ${position} trên ${needed.length}`)}<h2>${name}</h2><p>${about}.</p><p class="soft">${meaning}.</p>
    <div class="progress">${needed.map((item) => `<i class="${item.state === 'done' ? 'done' : item === step ? 'current' : ''}"></i>`).join('')}</div>
    <p class="updated">Sale ghi bước nào là hiện ngay tại đây. Xem lúc <span id="read-at">${view.now.slice(11, 16).replace(/^0/, '')}</span> hôm nay.</p>`,
  )}<h3>Từ lúc cọc tới lúc nhận nhà</h3><div class="card" id="deal-list">${stepList(view, names)}</div>`;
}

/* ---- The day of the keys ---- */

/* Free text, so no number in it is made bigger like an amount of money. */
const handoverBill = (handover) =>
  `<dl class="bill">${handover.items.map(({ name, value }) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
const handoverQuestion = (view) =>
  raised(
    `${status('needed', 'Bạn cần xem lại')}${answer('Nhận nhà có đủ như này không?', 'Sale ghi lúc bàn giao. Đúng thì bấm nhận, sai thì nói sale sửa trước.')}${handoverBill(view.handover)}
    ${main('confirm-handover', 'Tôi đã nhận đủ', { action: 'confirmHandover', 'handover-mark': view.handover.mark })}`,
  );

/* ---- Something broke ---- */

const PLACES = { water: 'Nước', power: 'Điện', roof: 'Trần, tường', door: 'Cửa, khóa', machine: 'Máy móc', other: 'Chỗ khác' };
const REPAIR_WORDS = { sent: ['needed', 'Công ty vừa nhận'], working: ['waiting', 'Đang sửa'], done: ['done', 'Đã sửa xong'] };
const repairLine = ({ place, state, day, doneOn, text }) => {
  const [kind, words] = REPAIR_WORDS[state];
  return `<div class="repair">${status(kind, words)}<b>${PLACES[place]}</b>${text ? `<p>${text}</p>` : ''}<span class="soft">Báo ngày ${formatDate(day)}${doneOn ? `, xong ngày ${formatDate(doneOn)}` : ''}</span></div>`;
};
const openRepairs = (repairs) => repairs.filter(({ state }) => state !== 'done').length;
const repairsDetail = (repairs) => (openRepairs(repairs) ? `${openRepairs(repairs)} chỗ đang chờ sửa` : 'Thấm, điện, nước, khóa');

const repairForm = ({ repair }, view) =>
  `<p class="picker-title">Chỗ nào hỏng?</p>${chips(
    Object.entries(PLACES).map(([place, text]) => ({
      id: `place-${place}`,
      text,
      isChosen: repair.place === place,
      data: attributes({ 'repair-place': place }),
    })),
  )}<label for="repair-text">Kể ngắn gọn, chỉ công ty đọc</label><textarea id="repair-text" maxlength="200" rows="3" placeholder="Ví dụ: vòi bếp chảy yếu từ hôm qua">${repair.typed ?? ''}</textarea>
  ${isRental(view) ? '<p class="soft">Chủ nhà chỉ biết chỗ nào hỏng và đã sửa tới đâu.</p>' : ''}${second('send-repair', 'Báo công ty', { action: 'reportRepair' })}`;

/* ---- The end of a lease ---- */

const DAYS_TO_ASK = 90;
const LEASE_WORDS = { stay: 'Bạn muốn ở tiếp', leave: 'Bạn sẽ trả nhà', unsure: 'Bạn chưa quyết' };
const LEASE_WORDS_OWNER = { stay: 'Người thuê muốn ở tiếp', leave: 'Người thuê sẽ trả nhà', unsure: 'Người thuê chưa quyết' };
const isLeaseNear = ({ lease, today }) => Boolean(lease) && lease.end >= today && lease.end <= addDays(today, DAYS_TO_ASK);
const fullDay = (day) => `${formatDate(day)}/${day.slice(0, 4)}`;

function leaseQuestion(view) {
  const { lease } = view;
  const choice = (wish, text) => second(`lease-${wish}`, text, { action: 'answerLease', wish });
  if (lease.wish)
    return raised(
      `${status('done', 'Đã báo công ty')}${answer(LEASE_WORDS[lease.wish], `Hợp đồng hết ngày ${fullDay(lease.end)}. Đổi ý thì bấm lại.`)}${Object.entries(
        { stay: 'Ở tiếp', leave: 'Trả nhà', unsure: 'Chưa quyết' },
      )
        .filter(([wish]) => wish !== lease.wish)
        .map(([wish, text]) => quiet(`lease-${wish}`, text, { action: 'answerLease', wish }))
        .join('')}`,
    );
  return raised(
    `${status('needed', 'Bạn cần trả lời')}${answer('Bạn ở tiếp hay trả nhà?', `Hợp đồng hết ngày ${fullDay(lease.end)}. Chủ nhà cũng thấy câu trả lời của bạn.`)}${choice('stay', 'Tôi muốn ở tiếp')}${choice('leave', 'Tôi sẽ trả nhà')}${quiet('lease-unsure', 'Chưa quyết', { action: 'answerLease', wish: 'unsure' })}`,
  );
}

/* ---- What comes next ---- */

const WISHES = {
  friend: ['message', 'Có người quen cần tìm nhà', 'Sale hỏi bạn cách liên lạc, không tự gọi họ'],
  rentOut: ['home', 'Cho thuê căn này', 'Công ty tìm người thuê, dùng lại giấy tờ đã có'],
  homestay: ['bed', 'Giao công ty làm homestay', 'Công ty tới xem nhà rồi đưa bài tính'],
  sell: ['bank', 'Bán căn này', 'Công ty xem mức giá mấy căn gần đó'],
  buy: ['home', 'Tìm mua một căn', 'Nói tầm tiền, công ty chọn căn cho bạn xem'],
  otherHome: ['home', 'Tôi còn căn khác', 'Bán, cho thuê hoặc làm homestay'],
};
const WISHES_OF_ROLE = {
  buyer: ['friend', 'rentOut', 'homestay', 'sell'],
  renter: ['friend', 'buy'],
  homeOwner: ['otherHome', 'buy', 'friend'],
};

export const nextWishes = (state, view) =>
  `<h3>Bạn muốn làm gì tiếp?</h3>${expandableList(
    state,
    'wishes',
    WISHES_OF_ROLE[view.role].map((wish) => {
      const [iconName, title, detail] = WISHES[wish];
      const told = view.wishes?.[wish];
      const button = second(`wish-${wish}`, 'Báo công ty giúp tôi', { action: 'tellWish', wish });
      return {
        id: `next-${wish}`,
        iconName,
        title,
        detail: told ? `Đã báo ngày ${formatDate(told)}` : '',
        body: `<p>${detail}.</p>${told === view.today ? status('done', 'Công ty đã nhận hôm nay') : button}`,
      };
    }),
  )}`;

/* ---- The home someone lives in ---- */

export function homeBook(state, view) {
  const { handover, repairs = [] } = view;
  const isWaiting = handover && !handover.seenOn;
  const top = isWaiting
    ? handoverQuestion(view)
    : isLeaseNear(view)
      ? leaseQuestion(view)
      : raised(
          answer(
            'Nhà của bạn',
            openRepairs(repairs) ? `Đang có ${openRepairs(repairs)} chỗ chờ sửa.` : 'Hỏng gì, cần gì thì báo ở đây.',
            'done',
            'home',
          ),
        );
  const items = [
    {
      id: 'repairs',
      iconName: 'alert',
      title: 'Báo chỗ hỏng',
      detail: repairsDetail(repairs),
      body: `${repairs.map(repairLine).join('')}${repairForm(state, view)}`,
    },
    ...(handover?.seenOn
      ? [
          {
            id: 'handover',
            iconName: 'paper',
            title: 'Biên bản nhận nhà',
            detail: `Bạn xác nhận ngày ${formatDate(handover.seenOn)}`,
            body: handoverBill(handover),
          },
        ]
      : []),
    ...(view.lease && !isLeaseNear(view)
      ? [
          {
            id: 'lease',
            iconName: 'calendar',
            title: 'Hạn thuê nhà',
            detail: `Tới ngày ${fullDay(view.lease.end)}`,
            body: `<p>Trước đó ${DAYS_TO_ASK} ngày, màn này hỏi bạn ở tiếp hay trả nhà.</p>`,
          },
        ]
      : []),
    {
      id: 'deal-steps',
      iconName: 'check',
      title: 'Các bước đã qua',
      detail: 'Từ lúc cọc tới lúc nhận nhà',
      body: stepList(view, stepNames(view)),
    },
  ];
  return `${top}<h3>Sổ nhà</h3>${expandableList(state, 'home-book', items)}${nextWishes(state, view)}`;
}

/* ---- The owner of a home that is sold or let ---- */

export function ownerAfterDeal(state, view) {
  const isOver = view.deal.find(({ id }) => id === 'keys').state === 'done';
  if (!isOver) return dealProgress(view);
  const { lease, repairs = [] } = view;
  const top = isRental(view)
    ? answer(
        lease?.wish ? LEASE_WORDS_OWNER[lease.wish] : 'Nhà đang có người ở',
        lease ? `Hợp đồng thuê hết ngày ${fullDay(lease.end)}.` : 'Chưa ghi ngày hết hạn thuê.',
        lease?.wish === 'leave' ? 'waiting' : 'done',
        lease?.wish === 'leave' ? 'clock' : 'check',
      )
    : answer('Đã bàn giao nhà xong', 'Cảm ơn bạn đã gửi nhà cho công ty.', 'done', 'check');
  const items = [
    ...(isRental(view)
      ? [
          {
            id: 'owner-repairs',
            iconName: 'alert',
            title: 'Chỗ hỏng trong nhà',
            detail: openRepairs(repairs) ? `${openRepairs(repairs)} chỗ đang chờ sửa` : 'Không có chỗ nào chờ sửa',
            body: repairs.map(repairLine).join('') || '<p>Người thuê báo hỏng là hiện ở đây.</p>',
          },
        ]
      : []),
    { id: 'deal-steps', iconName: 'check', title: 'Các bước đã qua', detail: '', body: stepList(view, stepNames(view)) },
  ];
  return `${raised(top)}${expandableList(state, 'news-list', items)}${nextWishes(state, view)}`;
}

/* ---- The owner of a homestay ---- */

const monthName = (month) => `Tháng ${+month.slice(5)}/${month.slice(0, 4)}`;
const left = ({ income, costs }) => Math.round((income - costs) * 1000) / 1000;
const signed = (millions) => `${millions < 0 ? 'Lỗ ' : ''}${exactMoney(Math.abs(millions))}`;
const reportBill = (report) =>
  `${bill([
    ['Số đêm có khách', `${report.nights} đêm`],
    ['Tiền thu', exactMoney(report.income)],
    ['Tiền chi', exactMoney(report.costs)],
    ['Còn lại', signed(left(report)), 'total'],
  ])}<p class="soft">${report.paidOn ? `Đã chuyển cho bạn ngày ${formatDate(report.paidOn)}.` : 'Chưa ghi ngày chuyển tiền.'} Phí quản lý tính theo hợp đồng.</p>`;

const surveyLine = ({ at, state }) =>
  `<p class="place">${icon('calendar', 22)}<span>Công ty hẹn tới xem nhà lúc ${at.slice(11)} ngày ${formatDate(at)}${state === 'waiting' ? ', chờ bạn trả lời' : ''}</span></p>`;

export function homestayNews(state, view) {
  const [newest, ...older] = view.reports ?? [];
  const isRunning = view.deal?.find(({ id }) => id === 'keys').state === 'done';
  if (newest)
    return `${raised(`${status('done', monthName(newest.month))}<h2><span class="day">Còn lại sau khi trừ chi</span> ${amount(signed(left(newest)))}</h2>${reportBill(newest)}`)}${
      older.length
        ? `<h3>Các tháng trước</h3>${expandableList(
            state,
            'reports',
            older.map((report) => ({
              id: `report-${report.month}`,
              iconName: 'calendar',
              title: monthName(report.month),
              detail: `Còn lại ${signed(left(report))}, ${report.nights} đêm`,
              body: reportBill(report),
            })),
          )}`
        : ''
    }${nextWishes(state, view)}`;
  if (view.deal && !isRunning) return dealProgress(view);
  if (isRunning)
    return `${raised(answer('Công ty đang quản lý nhà', 'Hết tháng đầu là có báo cáo thu chi ở đây.', 'done', 'check'))}${nextWishes(state, view)}`;
  return raised(
    view.viewings.length
      ? `${answer('Công ty sẽ tới xem nhà', 'Xem phòng, đồ đạc và giấy tờ. Chưa phải ký gì.')}${view.viewings.map(surveyLine).join('')}`
      : answer('Chưa ký giao quản lý', 'Có lịch xem nhà hay bài tính là hiện ngay ở đây.'),
  );
}

/** Days for the owner's own family. The people who take the bookings see them in the book. */
export function keepDays(state, view) {
  const list = view.closedDays ?? [];
  const lines = list
    .map(({ from, to }) => {
      const id = `open-${from}`;
      return `<div class="kept"><b>${formatDate(from)} tới ${formatDate(to)}</b>${askTwice(state, id, 'Mở lại cho khách đặt', 'Mở lại những ngày này cho khách đặt?', 'Mở lại', { action: 'openDays', from, to })}</div>`;
    })
    .join('');
  const day = (name, text) =>
    `<label for="keep-${name}">${text}<input type="date" id="keep-${name}" data-keep="${name}" min="${view.today}" value="${state.keep[name]}"></label>`;
  return `${lines}<p>Tết hay cuối tuần muốn về ở thì giữ trước. Ngày đã có khách đặt, công ty sẽ báo lại bạn.</p><div class="dates">${day('from', 'Từ ngày')}${day('to', 'Tới ngày')}</div>${second('keep-days', 'Giữ nhà cho tôi', { action: 'closeDays' })}`;
}

/* ---- What to look at during a viewing. Kept on this phone only. ---- */

const CHECKS = {
  ceiling: 'Trần và góc tường có vệt nước, mốc không',
  tap: 'Mở hết vòi nước, xả bồn cầu',
  power: 'Bật thử đèn, ổ cắm, quạt hút',
  window: 'Đóng mở cửa chính, cửa sổ, ổ khóa',
  noise: 'Đứng yên một phút, nghe tiếng ồn',
  flood: 'Hỏi hàng xóm mưa lớn có ngập không',
  phone: 'Xem sóng điện thoại trong phòng ngủ',
  road: 'Xe vào được không, đỗ ở đâu',
};
const checksName = (homeId) => `viewing-checks-${homeId}`;

export function loadChecks(homeId) {
  try {
    return new Set(JSON.parse(localStorage.getItem(checksName(homeId)) ?? '[]').filter((id) => Object.hasOwn(CHECKS, id)));
  } catch {
    return new Set();
  }
}
export const viewingChecks = (state) => ({
  id: 'viewing-checks',
  iconName: 'eye',
  title: 'Đi xem thì nhìn gì?',
  detail: state.checks.size
    ? `Đã xem ${state.checks.size} trên ${Object.keys(CHECKS).length} chỗ`
    : `${Object.keys(CHECKS).length} chỗ hay hỏng, đánh dấu ngay`,
  body: `<div class="checks">${Object.entries(CHECKS)
    .map(
      ([id, text]) =>
        `<button id="check-${id}" data-check="${id}" aria-pressed="${state.checks.has(id)}"><i>${state.checks.has(id) ? icon('check', 20) : ''}</i>${text}</button>`,
    )
    .join('')}</div><p class="soft">Chỉ lưu trên máy này, không gửi cho ai.</p>`,
});

/* ---- Presses and typing that stay on this phone ---- */

/** Returns true when the press was one of these. */
export function pressHomeBook({ dataset }, state, homeId) {
  if (dataset.repairPlace) state.repair.place = dataset.repairPlace;
  else if (dataset.check) {
    if (!state.checks.delete(dataset.check)) state.checks.add(dataset.check);
    try {
      localStorage.setItem(checksName(homeId), JSON.stringify([...state.checks]));
    } catch {
      // Not kept for later. The marks still show now.
    }
  } else return false;
  return true;
}

const escapeText = (text) => text.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`);

/** Typing never redraws the screen. What was typed is kept for the next time it is drawn. */
export function typeHomeBook({ target }, state) {
  if (target.id === 'repair-text') Object.assign(state.repair, { text: target.value, typed: escapeText(target.value) });
  else if (target.dataset.keep) state.keep[target.dataset.keep] = target.value;
  else return false;
  return true;
}

/** The details of the actions that need more than a press. */
export const typedDetails = (action, state) =>
  ({ reportRepair: { place: state.repair.place, text: state.repair.text }, closeDays: { ...state.keep } })[action] ?? {};
