/* The screens of one real customer, renter or home owner. `view` is what the server sent for this link, already escaped.
   Nothing about money, papers or free times is worked out here: the server decides, this file only shows.
   What nobody has written down is shown as "Chưa có thông tin này". */
import { dealProgress, homeBook, homestayNews, keepDays, nextWishes, ownerAfterDeal, viewingChecks } from './after-deposit.js';
import { cardPart, comparison, plainText, sunItem } from './extras.js';
import { cardTitle } from '../../shared/widgets/home-card.js';
import { readHomeCode } from '../../shared/home-code.js';
import { linkPhoto } from './link-photos.js';
import { askTwice, attributes, isRental, isRenter, main, quiet, raised, second, sureBox } from './linked-parts.js';
import { amount, answer, bill, chips, expandableList, facts, journey, loanCalculator, photo, status, visitTime } from './parts.js';
import { exactMoney } from './rules.js';
import { addDays, dayOf, formatDate, formatMoment, formatTime, formatWeekday, daysAhead } from './moments.js';
import { icon } from './icons.js';
import { BUYING_STEPS, RENTING_STEPS } from './steps.js';

const lowerFirst = (text) => String(text).charAt(0).toLowerCase() + String(text).slice(1);
const NOTHING_YET = 'Chưa có thông tin này';
const BUYING_POSITIONS = { before: 1, viewed: 2, deposited: 3, signed: 4, movedIn: 5 };
const RENTING_POSITIONS = { before: 1, viewed: 2, deposited: 3, signed: 3, movedIn: 4 };
const OFFER_TIMES = ['09:00', '10:30', '15:00', '17:30'];
const DAYS_TO_OPEN = 7;

/** What the open questions are about. When this changes, a question that was open is about something else and must close. */
export const listDecisions = ({ home, viewing, offer, viewings, offers, handover, lease, closedDays }) =>
  JSON.stringify([home?.id, home?.price, viewing, offer, viewings, offers, handover, lease, closedDays]);

const priceText = (view, price) => (price ? `${exactMoney(price)}${isRental(view) ? ' một tháng' : ''}` : NOTHING_YET);

const timeChips = (times, name) =>
  chips(
    times.map((moment, index) => ({
      id: `${name}-${index}`,
      text: `<small>${formatWeekday(moment)}, ${formatDate(moment)}</small> <span class="number">${formatTime(moment)}</span>`,
      isChosen: false,
      data: attributes({ action: 'bookViewing', at: moment }),
    })),
  );

const customerJourney = (state, view) =>
  isRenter(view)
    ? journey(state, RENTING_STEPS, RENTING_POSITIONS[view.step])
    : journey(state, BUYING_STEPS, view.home || view.step !== 'before' ? BUYING_POSITIONS[view.step] : 0);

const homeLine = (view, home) => [home.name, home.area ? `${home.area} m²` : ''].filter(Boolean).join(', ') || priceText(view, home.price);

/** Moving on to another home. Asks twice when a viewing or an offer would be lost. */
function chooseHome(state, view, home, id) {
  const data = { action: 'chooseHome', 'next-home': home.id };
  const isLosing =
    (view.viewing && !view.viewing.isPast && view.viewing.state === 'agreed') ||
    ['waiting', 'accepted', 'countered'].includes(view.offer?.state);
  if (!isLosing) return second(id, 'Xem căn này', data);
  return askTwice(state, id, 'Xem căn này', 'Chuyển sang căn này? Lịch xem và mức giá của căn cũ sẽ hủy.', 'Chuyển căn', data);
}

/** The chosen home beside one of the others that are free. */
function compareItem(state, view) {
  if (!view.otherHomes?.length || FINISHED[view.step]) return [];
  return comparison(state, {
    mine: { ...view.home, papers: view.papers },
    others: view.otherHomes,
    isRental: isRenter(view),
    chooseButton: (home) => chooseHome(state, view, home, 'choose-compared'),
  });
}

/** What stands on the card for the family. No name, no phone number, no link. */
export function describeCard(view) {
  const { home, papers, viewing } = view;
  const done = papers.filter((paper) => paper.state === 'done').length;
  return {
    code: readHomeCode(home.id),
    price: priceText(view, home.price),
    title: cardTitle(isRenter(view) ? 'CT' : 'MB', plainText(home.district ?? '')),
    photoNote: home.photos?.length ? '' : 'Ảnh minh họa, chưa phải nhà thật',
    facts: [
      [home.area && `${home.area} m²`, 'diện tích'],
      [home.rooms, 'phòng'],
      [home.toilet, 'nhà vệ sinh'],
      [home.direction, 'hướng nhà'],
    ]
      .filter(([value]) => value)
      .map(([value, name]) => [plainText(value), name]),
    papers: {
      text: done === papers.length ? `Đã kiểm đủ ${papers.length} giấy` : `Đã kiểm ${done} trên ${papers.length} giấy`,
      isDone: done === papers.length,
    },
    visit: viewing?.state === 'agreed' && !viewing.isPast ? `Đi xem: ${formatMoment(viewing.at)}, ngày ${formatDate(viewing.at)}` : '',
    footer: `Tính tới ngày ${formatDate(view.today)}/${view.today.slice(0, 4)}. Giá có thể thay đổi.`,
  };
}

function otherHomes(state, view) {
  if (!view.otherHomes.length) return '<p class="soft">Hiện chưa có căn nào khác gần mức giá này. Có căn mới là hiện ngay ở đây.</p>';
  return `<h3>Căn khác còn trống</h3>${view.otherHomes
    .map(
      (home, index) =>
        `<div class="card other-home">${home.photos?.length ? `<figure>${linkPhoto(home.photos[0], 'small', 'Ảnh chụp tại nhà')}</figure>` : ''}<b>${amount(priceText(view, home.price))}</b><span class="soft">${homeLine(view, home)}${home.rooms ? `, ${home.rooms} phòng` : ''}</span>
        ${chooseHome(state, view, home, `choose-home-${index}`)}</div>`,
    )
    .join('')}`;
}

/* ---- Buyer and renter: the visit ---- */

const visitDetails = (view) => {
  const { place } = view.viewing;
  return `<p class="place">${icon('pin', 22)}<span id="visit-place">${place ? `Gặp ở ${lowerFirst(place)}` : 'Chưa có chỗ gặp, có là hiện ở đây'}</span></p>
  ${view.agent ? `<p class="place">${icon('eye', 22)}<span>${view.agent} dẫn bạn đi xem</span></p>` : ''}`;
};

function timePicker(view, title) {
  if (!view.freeTimes.length)
    return `<p class="soft">${view.whyNoTimes || 'Chưa có giờ trống nào. Chủ nhà mở giờ là hiện ngay ở đây.'}</p>`;
  return `<p class="picker-title">${title}</p>${timeChips(view.freeTimes, 'time')}`;
}

const KEEP_VISIT = `<div class="chips"><button id="save-calendar" data-calendar>Lưu vào lịch</button><button id="send-family" data-family>Gửi người nhà</button></div>`;

function visitBefore(state, view) {
  const { viewing } = view;
  if (!viewing || (viewing.isPast && viewing.state !== 'agreed')) {
    const text = view.freeTimes.length ? 'Chọn giờ xem nhà' : 'Chưa có giờ xem nhà';
    return raised(
      answer(text, viewing ? `Giờ hẹn ${formatMoment(viewing.at)} đã qua.` : homeLine(view, view.home)) +
        timePicker(view, 'Bấm một giờ, có hiệu lực ngay'),
    );
  }
  if (viewing.state === 'homeOwnerBusy')
    return raised(
      status('needed', 'Bạn cần chọn giờ khác') +
        answer('Chủ nhà bận giờ đã hẹn', `Giờ cũ: ${formatMoment(viewing.at)}, ${formatDate(viewing.at)}.`) +
        timePicker(view, 'Bấm một giờ, có hiệu lực ngay'),
    );
  if (viewing.state === 'cancelled')
    return raised(
      answer('Đã hủy lịch xem', `Giờ cũ: ${formatMoment(viewing.at)}, ${formatDate(viewing.at)}. Muốn xem lại thì chọn giờ mới.`) +
        timePicker(view, 'Bấm một giờ, có hiệu lực ngay') +
        (view.whyNoTimes ? '' : quiet('take-back', 'Đặt lại giờ cũ', { action: 'bookViewing', at: viewing.at })),
    );
  const isAgreed = viewing.state === 'agreed';
  const isPicking = state.asking === 'other-time';
  const others = { ...view, freeTimes: view.freeTimes.filter((moment) => moment !== viewing.at) };
  const accept = view.whyNoTimes
    ? `<p class="soft">${view.whyNoTimes}</p>`
    : main('accept', 'Tôi sẽ tới', { action: 'bookViewing', at: viewing.at });
  return raised(
    `${isAgreed ? status('done', ['Đã xác nhận', daysAhead(viewing.at, view.now)].filter(Boolean).join(' · ')) : status('waiting', 'Đang chờ bạn trả lời')}${visitTime(formatMoment(viewing.at), formatDate(viewing.at))}${visitDetails(view)}
    ${isPicking ? timePicker(others, 'Chọn giờ khác, có hiệu lực ngay') : isAgreed ? KEEP_VISIT : accept}
    ${quiet('other-time', isPicking ? 'Không đổi nữa' : 'Đổi giờ khác', { ask: 'other-time' })}
    ${isPicking ? '' : askTwice(state, 'cancel', 'Hủy lịch xem', 'Hủy lịch này? Giờ của bạn sẽ mở cho người khác.', 'Hủy lịch xem', { action: 'cancelViewing', at: viewing.at })}`,
  );
}

const OPINION_TEXTS = { needsTime: 'Đã lưu. Bạn cứ nghĩ thêm, mọi thông tin vẫn ở đây.', notSuitable: 'Đã ghi là không hợp.' };

function visitAfter(state, view) {
  const verb = isRenter(view) ? 'thuê' : 'mua';
  const choice = (id, opinion, text) =>
    view.opinion === opinion ? status('done', text) : quiet(id, text, { action: 'sendOpinion', opinion });
  const isWanted = view.opinion === 'wantsHome';
  const again = view.freeTimes.length
    ? expandableList(state, 'again', [
        {
          id: 'visit-again',
          iconName: 'calendar',
          title: 'Muốn xem lại lần nữa',
          detail: 'Chọn giờ trống',
          body: timeChips(view.freeTimes, 'again'),
        },
      ])
    : '';
  if (isWanted)
    return (
      raised(
        status('done', 'Công ty đã nhận') +
          answer(`Bạn muốn ${verb} căn này`, 'Chưa giữ chỗ và chưa cần đóng tiền. Bước kế tiếp ở ngay dưới.') +
          quiet('needs-time', 'Tôi cần nghĩ thêm', { action: 'sendOpinion', opinion: 'needsTime' }) +
          quiet('not-suitable', 'Không hợp, tìm căn khác', { action: 'sendOpinion', opinion: 'notSuitable' }),
      ) + nextSteps(view)
    );
  return (
    raised(
      answer('Bạn thấy căn nhà thế nào?', OPINION_TEXTS[view.opinion] ?? homeLine(view, view.home)) +
        main('wants-home', `Tôi muốn ${verb} căn này`, { action: 'sendOpinion', opinion: 'wantsHome' }) +
        choice('needs-time', 'needsTime', 'Tôi cần nghĩ thêm') +
        choice('not-suitable', 'notSuitable', 'Không hợp, tìm căn khác'),
    ) +
    again +
    (view.opinion === 'notSuitable' ? otherHomes(state, view) : '')
  );
}

/** What comes after "I want this home". Every line leads to an answer that is already here. */
const nextSteps = (view) => `<h3>Bước kế tiếp</h3><div class="card">
  <button class="row go" id="go-papers" data-tab="papers"><span class="round">${icon('paper')}</span><span><b>${view.advice.text}</b><span class="soft">${view.advice.detail}</span></span></button>
  <button class="row go" id="go-home" data-tab="home"><span class="round">${icon('bank')}</span><span><b>Xem số tiền cần có</b><span class="soft">${isRenter(view) ? 'Tiền dọn vào và tiền mỗi tháng' : 'Giá nhà, phí và thử tính vay'}</span></span></button>
  <button class="row go" id="go-support" data-tab="support"><span class="round">${icon('message')}</span><span><b>Xem câu hỏi thường gặp</b><span class="soft">Cọc, giấy tờ, dọn vào. Công ty đã duyệt từng câu trả lời</span></span></button></div>`;

const FINISHED = {
  deposited: ['Bạn đã đặt cọc', 'Bước kế tiếp là ký giấy tờ.'],
  signed: ['Bạn đã ký giấy tờ', 'Bước kế tiếp là nhận nhà.'],
  movedIn: ['Bạn đã nhận nhà', 'Mọi giấy tờ và câu trả lời vẫn ở đây.'],
};

const OFFER_NEWS = {
  accepted: 'Chủ nhà đồng ý mức bạn trả',
  refused: 'Chủ nhà không nhận mức bạn trả',
  countered: 'Chủ nhà trả lời một mức giá khác',
};
const offerNews = (view) =>
  OFFER_NEWS[view.offer?.state]
    ? `<button class="card row go" id="offer-news" data-tab="home" data-open="price-offer"><span class="round">${icon('bank')}</span><span><b>${OFFER_NEWS[view.offer.state]}</b><span class="soft">Bấm để xem</span></span></button>`
    : '';

function customerVisit(state, view) {
  if (view.deal && view.home) return view.step === 'movedIn' ? homeBook(state, view) : dealProgress(view);
  if (FINISHED[view.step]) {
    const [text, detail] = FINISHED[view.step];
    return raised(answer(text, detail, 'done', 'check')) + customerJourney(state, view);
  }
  if (!view.home)
    return (
      raised(answer('Chưa chọn căn nào', 'Chọn một căn dưới đây để xem giá, giấy tờ và giờ xem nhà.')) +
      otherHomes(state, view) +
      customerJourney(state, view)
    );
  if (view.home.isTaken)
    return raised(answer('Căn này đã có người đặt cọc', 'Bạn chưa mất gì. Chọn căn khác dưới đây.')) + otherHomes(state, view);
  const isGoing = view.step === 'viewed' || view.viewing?.state === 'agreed';
  return (
    (view.step === 'viewed' ? visitAfter(state, view) : visitBefore(state, view)) +
    offerNews(view) +
    (isGoing ? expandableList(state, 'viewing-help', [viewingChecks(state)]) : '') +
    customerJourney(state, view)
  );
}

/* ---- The home and its price ---- */

const homeFacts = (home) =>
  facts(
    [
      ['map', home.area && `${home.area} m²`, 'diện tích'],
      ['home', home.floors, 'tầng'],
      ['bed', home.rooms, 'phòng'],
      ['bath', home.toilet, 'nhà vệ sinh'],
      ['compass', home.direction, 'hướng nhà'],
      ['pin', home.frontage, 'đường vào'],
      ['check', home.furniture, 'nội thất'],
    ].filter(([, value]) => value),
  );

/* Photos the agent took at this home. Until there are any, a borrowed picture stands in, and says so. */
const homePhotos = (home, borrowed) =>
  home.photos?.length
    ? `<div class="gallery" id="gallery" tabindex="0" aria-label="Ảnh nhà, vuốt ngang">${home.photos
        .map(
          (id, index) =>
            `<figure>${linkPhoto(id, 'full', `Ảnh nhà ${index + 1}`)}<figcaption>Ảnh chụp tại nhà · ${index + 1}/${home.photos.length}</figcaption></figure>`,
        )
        .join('')}</div>`
    : borrowedPhoto(borrowed);
const borrowedPhoto = (name) =>
  `<div class="gallery" id="gallery"><figure>${photo(name, '')}<figcaption>Ảnh minh họa, chưa phải nhà thật</figcaption></figure></div>`;

/** A price is chosen with two big buttons, so a shaking hand cannot send a wrong number. The button says what it sends. */
export const offerStep = (price) => (price >= 1000 ? 50 : price >= 20 ? 0.5 : 0.1);
const priceStepper = (view, state, id, data) => {
  const price = state.offerPrice ?? view.home.price;
  return `<div class="stepper" role="group" aria-label="Chọn mức giá"><button id="${id}-less" data-step="-1" aria-label="Bớt ${exactMoney(offerStep(view.home.price))}">−</button>
  <output aria-live="polite">${amount(exactMoney(price))}</output><button id="${id}-more" data-step="1" aria-label="Thêm ${exactMoney(offerStep(view.home.price))}">+</button></div>
  ${second(id, `Gửi mức ${exactMoney(price)}`, { ...data, price })}`;
};

function offerBody(state, view) {
  const { offer, home } = view;
  if (!home.price) return `<p class="soft">Căn này chưa ghi giá nên chưa trả giá được.</p>`;
  const send = home.isOffered
    ? priceStepper(view, state, 'send-offer', { action: 'sendOffer' })
    : '<p class="soft">Công ty chưa duyệt xong giấy của căn này nên chưa nhận trả giá.</p>';
  const note = '<p class="soft">Giá do chủ nhà quyết. Trả giá ở đây chưa phải đặt cọc.</p>';
  if (offer?.state === 'waiting')
    return `${status('waiting', 'Đang chờ chủ nhà')}<p>Bạn trả <b>${exactMoney(offer.price)}</b>. Câu trả lời hiện ngay tại đây.</p>${quiet('withdraw-offer', 'Rút lại mức này', { action: 'withdrawOffer' })}`;
  if (offer?.state === 'accepted')
    return `${status('done', 'Chủ nhà đồng ý')}<p>Mức <b>${exactMoney(offer.price)}</b>. Giá chính thức ghi trong giấy đặt cọc.</p>${askTwice(state, 'withdraw-offer', 'Rút lại mức này', 'Rút lại mức chủ nhà đã đồng ý? Muốn có lại thì phải hỏi lại từ đầu.', 'Rút lại', { action: 'withdrawOffer' })}`;
  if (offer?.state === 'countered')
    return `${status('needed', 'Bạn cần trả lời')}<p>Bạn trả ${exactMoney(offer.price)}. Chủ nhà trả lời <b>${exactMoney(offer.reply)}</b>.</p>
    ${second('accept-reply', `Đồng ý mức ${exactMoney(offer.reply)}`, { action: 'acceptReply', price: offer.reply })}<p class="picker-title">Hoặc trả mức khác</p>${send}`;
  if (offer?.state === 'refused')
    return `<p>Chủ nhà không nhận mức <b>${exactMoney(offer.price)}</b>. Bạn có thể trả mức khác.</p>${send}${note}`;
  return send + note;
}

const OFFER_DETAILS = {
  waiting: 'Đang chờ chủ nhà',
  accepted: 'Chủ nhà đồng ý',
  refused: 'Chủ nhà không nhận',
  countered: 'Chủ nhà đã trả lời',
};

const buyingCostItems = (state, { costs }) =>
  costs
    ? [
        {
          id: 'total-cost',
          iconName: 'paper',
          title: 'Tổng tiền cần có',
          detail: `Ước tính ${exactMoney(costs.total)}`,
          body:
            bill([
              ['Giá nhà', exactMoney(costs.price)],
              ['Thuế sang tên (lệ phí trước bạ)', exactMoney(costs.registration)],
              ['Phí làm hợp đồng (công chứng)', exactMoney(costs.notary)],
              ['Tổng, ước tính', exactMoney(costs.total), 'total'],
            ]) + '<p class="soft">Phí tính theo giá đang chào. Số thật theo hợp đồng và bảng giá của tỉnh, chưa gồm phí làm hồ sơ.</p>',
        },
        {
          id: 'loan-question',
          iconName: 'bank',
          title: 'Nếu vay ngân hàng',
          detail: 'Tự tính tiền trả mỗi tháng',
          body: loanCalculator(state, costs.price),
        },
      ]
    : [{ id: 'total-cost', iconName: 'paper', title: 'Tổng tiền cần có', detail: NOTHING_YET, body: '<p>Căn này chưa ghi giá.</p>' }];

function rentingCostItems({ costs }) {
  const { moveInTotal, deposit, depositMonths, rent, others, monthlyTotal, notCounted } = costs;
  return [
    {
      id: 'move-in-cost',
      iconName: 'paper',
      title: 'Tiền cần có khi dọn vào',
      detail: moveInTotal ? exactMoney(moveInTotal) : NOTHING_YET,
      body: moveInTotal
        ? bill([
            [`Tiền cọc, ${depositMonths} tháng`, exactMoney(deposit)],
            ['Tháng đầu', exactMoney(rent)],
            ['Tổng', exactMoney(moveInTotal), 'total'],
          ])
        : '<p>Căn này chưa ghi đủ giá thuê và tiền cọc.</p>',
    },
    {
      id: 'monthly-cost',
      iconName: 'bank',
      title: 'Mỗi tháng trả bao nhiêu',
      detail: monthlyTotal
        ? `${exactMoney(monthlyTotal)}${notCounted.length ? `, chưa gồm ${notCounted.map(lowerFirst).join(', ')}` : ''}`
        : NOTHING_YET,
      body: others.length
        ? bill([['Tiền thuê', rent ? exactMoney(rent) : NOTHING_YET], ...others.map((cost) => [cost.name, cost.amount || NOTHING_YET])])
        : '<p>Chưa ghi các khoản như phí quản lý, gửi xe, điện nước.</p>',
    },
  ];
}

function customerHome(state, view) {
  const { home } = view;
  if (!home) return raised(answer('Chưa chọn căn nào', 'Chọn căn ở mục Lịch hẹn.'), 'facts');
  const perSquareMetre = !isRenter(view) && home.price && home.area ? `, ${exactMoney(Math.round(home.price / home.area))} một m²` : '';
  const canOffer = view.step === 'before' || view.step === 'viewed';
  return (
    homePhotos(view.home, isRenter(view) ? 'living' : 'house') +
    raised(
      answer(home.price ? priceText(view, home.price) : 'Chưa ghi giá', `${homeLine(view, home)}${perSquareMetre}`) + homeFacts(home),
      'facts',
    ) +
    expandableList(state, 'home-answers', [
      ...(isRenter(view) ? rentingCostItems(view) : buyingCostItems(state, view)),
      ...sunItem(state, home, view.today),
      ...compareItem(state, view),
      ...(canOffer && !home.isTaken
        ? [
            {
              id: 'price-offer',
              iconName: 'edit',
              title: 'Muốn trả giá khác',
              detail: OFFER_DETAILS[view.offer?.state] ?? 'Chọn mức giá, câu trả lời hiện ở đây',
              body: offerBody(state, view),
            },
          ]
        : []),
    ]) +
    cardPart(state, describeCard(view))
  );
}

/* ---- Papers ---- */

const PAPERS = {
  planning: ['map', 'Quy hoạch', 'Cho biết nhà có nằm trong đất sắp làm đường hay công trình khác không.'],
  title: ['paper', 'Sổ hồng', 'Cho biết ai là chủ thật của căn nhà.'],
  mortgage: ['bank', 'Thế chấp ngân hàng', 'Nhà đang thế chấp thì chưa sang tên được cho tới khi trả xong nợ.'],
};
const PAPER_STATES = {
  done: { kind: 'done', text: 'Xong', body: 'Đã kiểm, không vướng gì.' },
  waiting: { kind: 'waiting', text: 'Đang chờ', body: 'Chưa có kết quả. Có là hiện ngay tại đây.' },
  problem: { kind: 'waiting', text: 'Đang vướng', body: 'Đã kiểm và thấy đang vướng. Gỡ xong là hiện ngay tại đây.' },
};
const paperItems = (papers) =>
  papers.map(({ id, state, checkedOn }) => {
    const [iconName, title, meaning] = PAPERS[id];
    const { kind, text, body } = PAPER_STATES[state];
    return {
      id: `paper-${id}`,
      iconName,
      title,
      detail: checkedOn ? `Kiểm ngày ${formatDate(checkedOn)}` : 'Chưa có ngày kiểm',
      statusLine: status(kind, text),
      body: `<p>${body}</p><p class="soft">${meaning}</p>`,
    };
  });
const readAt = (view) =>
  `<p class="updated">Tự cập nhật khi có giấy mới. Xem lúc <span id="read-at">${formatTime(view.now)}</span> hôm nay.</p>`;

const CONTRACT_STATUS = {
  before: status('later', 'Ký sau khi xem nhà'),
  viewed: status('later', 'Ký khi đặt cọc'),
  deposited: status('waiting', 'Đang chờ ký'),
  signed: status('done', 'Đã ký'),
  movedIn: status('done', 'Đã ký'),
};

function papersSummary(view) {
  const done = view.papers.filter((paper) => paper.state === 'done').length;
  const isComplete = done === view.papers.length;
  return raised(
    answer(
      isComplete ? 'Đủ giấy tờ' : 'Đang kiểm giấy tờ',
      `Công ty đã kiểm ${done} trên ${view.papers.length} giấy.`,
      isComplete ? 'done' : 'waiting',
      isComplete ? 'check' : 'clock',
    ) + readAt(view),
    'papers-answer',
  );
}

const adviceCard = (view) =>
  raised(
    answer(view.advice.text, view.advice.detail, view.advice.isReady ? 'done' : 'waiting', view.advice.isReady ? 'check' : 'clock') +
      readAt(view),
    'papers-answer',
  );

function customerPapers(state, view) {
  if (!view.home) return raised(answer('Chưa chọn căn nào', 'Chọn căn ở mục Lịch hẹn để xem giấy tờ.'), 'papers-answer');
  const contract = isRenter(view)
    ? [
        {
          id: 'paper-contract',
          iconName: 'edit',
          title: 'Hợp đồng thuê',
          detail: view.leaseTerm ? `Thời hạn ít nhất ${view.leaseTerm}` : 'Chưa ghi thời hạn',
          statusLine: CONTRACT_STATUS[view.step],
          body: bill([
            ['Thời hạn ít nhất', view.leaseTerm || NOTHING_YET],
            ['Tiền cọc', view.costs.depositMonths ? `${view.costs.depositMonths} tháng` : NOTHING_YET],
          ]),
        },
      ]
    : [];
  // Whether to pay a deposit is no question any more for someone who has paid it.
  const top = FINISHED[view.step] ? papersSummary(view) : adviceCard(view);
  return top + expandableList(state, 'papers-list', [...paperItems(view.papers), ...contract]);
}

/* ---- What the person may ask about their own data ---- */

function myData(state, { requests }) {
  if (!requests) return '';
  const ask = (request) => ({ action: 'askAboutMyData', request });
  const sent = (day, text) => `${status('done', `Đã gửi ngày ${formatDate(day)}`)}<p class="soft">${text}</p>`;
  const contact = requests.stopContact
    ? `${status('done', 'Công ty sẽ không gọi và nhắn nữa')}<p class="soft">Link này vẫn dùng được. Lịch hẹn không đổi.</p>${quiet('allow-contact', 'Cho công ty liên hệ lại', ask('allowContact'))}`
    : `<p>Sale sẽ không gọi hay nhắn cho bạn. Bạn vẫn xem được mọi thứ ở link này.</p>${second('stop-contact', 'Đừng gọi và nhắn cho tôi', ask('stopContact'))}`;
  const correct = requests.correct
    ? sent(requests.correct, 'Công ty sẽ hỏi bạn chỗ nào cần sửa.')
    : `<p>Tên, số điện thoại hay nhu cầu bị ghi sai.</p>${second('correct-data', 'Xin sửa thông tin', ask('correct'))}`;
  const remove = requests.delete
    ? sent(requests.delete, 'Công ty xem lại rồi xóa. Giấy tờ luật buộc giữ thì công ty nói rõ lý do.')
    : askTwice(
        state,
        'delete-data',
        'Xin xóa thông tin của tôi',
        'Xóa xong, công ty không giúp bạn tìm nhà tiếp được. Gửi yêu cầu xóa?',
        'Gửi yêu cầu xóa',
        ask('delete'),
      );
  return `<h3>Dữ liệu của bạn</h3>${expandableList(state, 'my-data', [
    {
      id: 'data-contact',
      iconName: 'phone',
      title: 'Không muốn nhận cuộc gọi',
      detail: requests.stopContact ? 'Đang tắt liên hệ' : '',
      body: contact,
    },
    { id: 'data-correct', iconName: 'edit', title: 'Thông tin ghi sai', detail: requests.correct ? 'Đã gửi yêu cầu' : '', body: correct },
    { id: 'data-delete', iconName: 'eye', title: 'Xóa thông tin của tôi', detail: requests.delete ? 'Đã gửi yêu cầu' : '', body: remove },
  ])}<p class="soft"><a href="/privacy">Công ty giữ gì và ai xem được</a></p>`;
}

/* ---- Questions ---- */

function support(state, view) {
  const list = view.answers.map(({ id, question, answer: text }) => ({
    id: `question-${id}`,
    iconName: 'message',
    title: question,
    body: `<p class="typed">${text}</p>`,
  }));
  const people = view.agent
    ? `<h3>Khi nào gặp người thật?</h3><div class="card row" id="carer"><span class="round initial">${view.agent[0]}</span><div><b>${view.agent}</b><p class="soft">Dẫn bạn đi xem, chốt giá và nhận cọc.</p></div></div>`
    : '';
  return `${raised(
    list.length
      ? answer('Có trả lời ngay', 'Bấm vào câu hỏi, không cần chờ ai.')
      : answer('Chưa có câu trả lời nào', 'Công ty đang soạn. Câu nào được duyệt là hiện ngay ở đây.'),
    'questions-answer',
  )}
  ${list.length ? expandableList(state, 'questions', list) : ''}${people}
  ${myData(state, view)}
  <p class="soft">Link này là của riêng bạn. Ai có link đều xem được, nên đừng gửi cho người khác.</p>`;
}

/* ---- Home owner ---- */

const isHomestay = (view) => view.role === 'homeOwner' && view.home.line === 'Homestay';

const OPINION_NAMES = { wantsHome: 'Muốn lấy căn này', needsTime: 'Cần nghĩ thêm', notSuitable: 'Không hợp' };

function ownerOffer(state, view, offer) {
  const isAnswering = state.asking === 'counter';
  return raised(
    `${status('needed', 'Bạn cần trả lời')}<h2><span class="day">Khách trả</span> ${amount(exactMoney(offer.price))}</h2><p class="soft">Giá đang chào ${priceText(view, view.home.price)}. Đồng ý ở đây chưa phải nhận cọc.</p>
    ${isAnswering ? priceStepper(view, state, 'send-counter', { action: 'answerOffer', offer: offer.key, answer: 'counter' }) : main('accept-offer', 'Đồng ý mức này', { action: 'answerOffer', offer: offer.key, answer: 'accept' })}
    ${quiet('counter', isAnswering ? 'Không trả giá khác nữa' : 'Trả lời một mức khác', { ask: 'counter' })}
    ${isAnswering ? '' : askTwice(state, 'refuse-offer', 'Không nhận mức này', 'Trả lời khách là không nhận mức này?', 'Không nhận', { action: 'answerOffer', offer: offer.key, answer: 'refuse' })}`,
  );
}

const busyId = (moment) => `busy-${moment.replace(/\D/g, '')}`;
const BUSY_QUESTION = 'Báo bận? Khách sẽ được mời chọn giờ khác.';
const busyData = (at) => ({ action: 'closeTime', at, sure: true });
const busyButton = (state, at) => askTwice(state, busyId(at), 'Tôi bận giờ này', BUSY_QUESTION, 'Báo bận', busyData(at));

const ownerViewing = (state, viewing) =>
  raised(
    `${status(viewing.state === 'agreed' ? 'done' : 'waiting', viewing.state === 'agreed' ? 'Khách đã nhận lời' : 'Đang chờ khách trả lời')}${visitTime(formatMoment(viewing.at), formatDate(viewing.at))}
    <p class="place">${icon('calendar', 22)}<span>Có khách tới xem nhà</span></p>
    ${busyButton(state, viewing.at)}`,
  );

function ownerNews(state, view) {
  if (isHomestay(view)) return homestayNews(state, view);
  if (view.deal) return ownerAfterDeal(state, view);
  const waiting = view.offers.filter((offer) => offer.state === 'waiting');
  const [offer] = waiting;
  const viewings = offer ? view.viewings : view.viewings.slice(1);
  const top = offer
    ? ownerOffer(state, view, offer)
    : view.viewings.length
      ? ownerViewing(state, view.viewings[0])
      : raised(
          answer('Chưa có tin mới', view.openTimes.length ? 'Khách đặt giờ là hiện ngay ở đây.' : 'Mở giờ xem nhà để khách tự đặt.') +
            (view.openTimes.length ? '' : main('go-times', 'Mở giờ xem nhà', { tab: 'home', open: 'open-times' }, 'clock')),
        );
  const answered = view.offers.filter((item) => item.state !== 'waiting');
  const items = [
    ...(viewings.length
      ? [
          {
            id: 'viewings',
            iconName: 'calendar',
            title: 'Lịch khách tới xem',
            detail: `${viewings.length} lịch sắp tới`,
            body: viewings
              .map(({ at }) => `<p class="picker-title">${formatMoment(at)}, ${formatDate(at)}</p>${busyButton(state, at)}`)
              .join(''),
          },
        ]
      : []),
    ...(answered.length || waiting.length > 1
      ? [
          {
            id: 'offers',
            iconName: 'bank',
            title: 'Các mức khách trả',
            detail: `${view.offers.length} mức`,
            body: bill(
              view.offers.map((item) => [
                exactMoney(item.price),
                item.state === 'countered'
                  ? `Bạn trả lời ${exactMoney(item.reply)}`
                  : { waiting: 'Chờ bạn', accepted: 'Đã đồng ý', refused: 'Không nhận' }[item.state],
              ]),
            ),
          },
        ]
      : []),
    ...(view.opinions.length
      ? [
          {
            id: 'opinions',
            iconName: 'message',
            title: 'Khách nói gì sau khi xem',
            detail: `${view.opinions.length} ý kiến`,
            body: bill(
              Object.entries(OPINION_NAMES).map(([code, name]) => [
                name,
                String(view.opinions.filter((opinion) => opinion === code).length),
              ]),
            ),
          },
        ]
      : []),
  ];
  return top + (items.length ? expandableList(state, 'news-list', items) : '');
}

/** The next days, four usual times a day, and any other time that is already open. */
function openTimesBody(state, view) {
  const open = new Map(view.openTimes.map((time) => [time.at, time.isBooked]));
  const days = Array.from({ length: DAYS_TO_OPEN }, (_, index) => addDays(view.today, index + 1));
  const later = [...new Set([...open.keys()].map(dayOf))].filter((day) => !days.includes(day)).sort();
  return `<p class="soft">Bấm để mở hoặc đóng. Khách chỉ đặt được giờ đang mở.</p>${[...days, ...later]
    .map((day) => {
      const usual = days.includes(day) ? OFFER_TIMES.map((time) => `${day}T${time}`) : [];
      const times = [...new Set([...usual, ...[...open.keys()].filter((moment) => dayOf(moment) === day)])]
        .filter((moment) => moment > view.now)
        .sort();
      return `<p class="picker-title">${formatWeekday(day)} ${formatDate(day)}</p>${chips(
        times.map((moment) => ({
          id: `open-${moment.replace(/\D/g, '')}`,
          text: `<span class="number">${formatTime(moment)}</span><small>${open.get(moment) ? 'Có khách hẹn' : open.has(moment) ? 'Đang mở' : 'Đang đóng'}</small>`,
          isChosen: open.has(moment),
          data: attributes(
            open.get(moment) ? { ask: busyId(moment) } : { action: open.has(moment) ? 'closeTime' : 'openTime', at: moment },
          ),
        })),
      )}${times
        .filter((moment) => state.asking === busyId(moment))
        .map((moment) => sureBox(busyId(moment), BUSY_QUESTION, 'Báo bận', busyData(moment)))
        .join('')}`;
    })
    .join('')}`;
}

function ownerHome(state, view) {
  const { home } = view;
  if (isHomestay(view))
    return (
      homePhotos(home, 'apartment') +
      raised(answer(home.name, home.district ? `Homestay ở ${home.district}` : 'Homestay') + homeFacts(home), 'facts') +
      expandableList(state, 'home-answers', [
        {
          id: 'kept-days',
          iconName: 'calendar',
          title: 'Giữ nhà cho mình',
          detail: view.closedDays?.length ? `Đang giữ ${view.closedDays.length} khoảng ngày` : 'Chọn ngày bạn muốn về ở',
          body: keepDays(state, view),
        },
      ]) +
      (view.reports?.length ? '' : nextWishes(state, view))
    );
  return (
    homePhotos(view.home, 'garden-house') +
    raised(
      answer(
        home.price ? priceText(view, home.price) : 'Chưa ghi giá',
        `Giá đang chào. ${home.isTaken ? 'Đã có khách đặt cọc.' : home.step}`,
      ) + homeFacts(home),
      'facts',
    ) +
    expandableList(state, 'home-answers', [
      {
        id: 'open-times',
        iconName: 'clock',
        title: 'Giờ mở cửa cho xem',
        detail: view.openTimes.length ? `Đang mở ${view.openTimes.length} giờ` : 'Chưa mở giờ nào',
        body: openTimesBody(state, view),
      },
    ])
  );
}

const ownerPapers = (state, view) => papersSummary(view) + expandableList(state, 'papers-list', paperItems(view.papers));

/* ---- What each role sees ---- */

const CUSTOMER_GUIDES = {
  visit: [
    ['visit', 'calendar', 'Việc quan trọng nằm đây', 'Dòng chữ to nhất là điều cần biết.'],
    ['accept', 'check', 'Bấm nút xanh dương', 'Mỗi màn nhiều nhất một nút như vậy.'],
    ['other-time', 'clock', 'Bận thì tự đổi giờ', 'Chọn giờ còn trống, không cần gọi ai.'],
    ['deal-list', 'check', 'Các bước còn lại', 'Ai lo và ngày nào xong, ghi ở từng dòng.'],
    ['home-book', 'alert', 'Hỏng gì thì bấm "Báo chỗ hỏng"', 'Công ty đang sửa tới đâu cũng hiện ở đây.'],
    ['wishes', 'message', 'Muốn làm gì tiếp thì bấm ở đây', 'Bấm vào một dòng để xem trước, chưa gửi gì.'],
  ],
  home: [
    ['facts', 'home', 'Giá nằm ở đây', 'Dòng chữ to nhất là giá đang chào.'],
    ['home-answers', 'message', 'Bấm vào là có câu trả lời', 'Tiền, vay, trả giá đều ở đây.'],
  ],
  papers: [
    ['papers-answer', 'paper', 'Đọc dòng này là đủ', 'Dòng chữ to nói việc cần biết nhất.'],
    ['papers-list', 'clock', 'Bấm từng giấy để xem rõ', 'Ngày kiểm và ý nghĩa của giấy.'],
  ],
  support: [
    ['questions-answer', 'message', 'Câu trả lời ở mục này', 'Bấm câu hỏi, câu trả lời hiện ngay bên dưới.'],
    ['carer', 'eye', 'Khi nào gặp người thật', 'Chỉ lúc đi xem, chốt giá và đặt cọc.'],
  ],
};
const OWNER_GUIDES = {
  ...CUSTOMER_GUIDES,
  visit: [
    ['visit', 'calendar', 'Tin mới nhất nằm đây', 'Có gì mới là hiện ngay chỗ này.'],
    ['news-list', 'message', 'Tin khác ở bên dưới', 'Bấm vào một dòng để đọc.'],
    ['deal-list', 'check', 'Các bước còn lại', 'Ai lo và ngày nào xong, ghi ở từng dòng.'],
    ['reports', 'calendar', 'Các tháng trước', 'Bấm vào một tháng để xem thu chi.'],
    ['wishes', 'message', 'Muốn làm gì tiếp thì bấm ở đây', 'Bấm vào một dòng để xem trước, chưa gửi gì.'],
  ],
  home: [
    ['kept-days', 'calendar', 'Muốn về ở thì giữ ngày', 'Chọn từ ngày nào tới ngày nào.'],
    ['open-times', 'clock', 'Mở giờ cho khách xem', 'Bấm vào, chọn những giờ bạn ở nhà.'],
    ['facts', 'home', 'Giá đang chào', 'Khách thấy đúng giá này.'],
  ],
};

const homeTab = (view) => (view.role === 'homeOwner' ? 'Nhà của tôi' : 'Căn nhà');
export const describeTabs = (view) => ({
  visit:
    view.role === 'homeOwner'
      ? ['Tin mới', 'calendar']
      : !view.deal
        ? ['Lịch hẹn', 'calendar']
        : view.step === 'movedIn'
          ? ['Sổ nhà', 'home']
          : ['Tiến độ', 'clock'],
  home: [homeTab(view), view.deal && view.step === 'movedIn' ? 'eye' : 'home'],
  papers: ['Giấy tờ', 'paper'],
  support: ['Hỏi đáp', 'message'],
});

/** "Chị Mỹ Quế" is greeted as "chị Mỹ Quế". */
export const greet = (view) => `Chào ${view.person ? lowerFirst(view.person) : 'chủ nhà'}`;

const SCREENS = {
  buyer: { visit: customerVisit, home: customerHome, papers: customerPapers, support },
  renter: { visit: customerVisit, home: customerHome, papers: customerPapers, support },
  homeOwner: { visit: ownerNews, home: ownerHome, papers: ownerPapers, support },
};
export const TOP_PHOTOS = { buyer: 'house', renter: 'apartment', homeOwner: 'garden-house' };
export const guidesOf = (view) => (view.role === 'homeOwner' ? OWNER_GUIDES : CUSTOMER_GUIDES);
export const drawScreen = (state, view) => SCREENS[view.role][state.tab](state, view);

/* ---- When there is nothing to show yet ---- */

const messageScreen = (iconName, title, text, button = '') =>
  `<div class="content message-screen">${photo('city', '')}<div class="card raised" role="status">${icon(iconName, 30)}<h2>${title}</h2><p class="soft">${text}</p>${button}</div></div>`;
const retry = main('retry', 'Thử lại', { retry: true }, 'clock');
export const MESSAGE_SCREENS = {
  loading: messageScreen('clock', 'Đang mở', 'Chờ một chút nhé.'),
  offline: messageScreen('alert', 'Mất mạng', 'Chưa mở được thông tin của bạn. Kiểm tra mạng rồi bấm thử lại.', retry),
  failed: messageScreen('alert', 'Chưa mở được', 'Máy chủ đang bận. Chờ một phút rồi bấm thử lại.', retry),
  closed: messageScreen(
    'alert',
    'Link này không mở được',
    'Link có thể đã hết hạn hoặc đã bị khóa. Hãy xin công ty một link mới. Kiểm tra lại xem bạn đã chép đủ link chưa.',
  ),
};

/** One screen could not be drawn. The other tabs still work. */
export const BROKEN_SCREEN = raised(answer('Phần này chưa hiện được', 'Các mục khác bên dưới vẫn xem được.'));
