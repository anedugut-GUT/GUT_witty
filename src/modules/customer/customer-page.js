/* The page of one buyer or renter, from the first viewing to the keys. `view` is what the server sent for this link, already safe.
   Nothing about money, papers or free times is worked out here: the server decides, this file only shows. */
import { photo } from './parts.js';
import { BUYING_STEP, dealNow, homeNow, livingParts } from './after-deposit.js';
import { addressPart, myDataParts, peopleParts } from './shared-parts.js';
import { formatTime } from './moments.js';
import { exactMoney } from './rules.js';
import {
  NOTHING_YET,
  askTwice,
  bill,
  factsOf,
  firstOwn,
  gallery,
  lowerFirst,
  main,
  nowCard,
  page,
  pair,
  papersPart,
  payChoice,
  parts,
  photoCredits,
  pickTime,
  priceCard,
  priceText,
  quiet,
  second,
  stepLine,
  tone,
  whenText,
} from './pieces.js';

const isRenter = (view) => view.role === 'renter';
const verbOf = (view) => (isRenter(view) ? 'thuê' : 'mua');
const POSITIONS = { before: 1, viewed: 1, deposited: 3, signed: 3, movedIn: 5 };
const OPEN_OFFERS = ['waiting', 'accepted', 'countered'];

/* ---- Another home ---- */

/** Asks twice when a viewing or an offer would be lost. */
function chooseHome(state, view, home, id) {
  const data = { action: 'chooseHome', 'next-home': home.id };
  const isLosing =
    (view.viewing && !view.viewing.isPast && ['agreed', 'waiting'].includes(view.viewing.state)) || OPEN_OFFERS.includes(view.offer?.state);
  if (!isLosing) return second(id, 'Xem căn này', data);
  return askTwice(state, id, 'Xem căn này', 'Chuyển sang căn này? Lịch xem và mức giá của căn cũ sẽ hủy.', 'Chuyển căn', data);
}
const otherHomes = (state, view) =>
  view.otherHomes?.length
    ? `<div class="others">${view.otherHomes
        .map(
          (home, index) =>
            `<div><b>${priceText(home.price, isRenter(view))}</b><p>${home.name}</p><p class="soft">${factsOf(home)}</p>${chooseHome(state, view, home, `choose-home-${index}`)}</div>`,
        )
        .join('')}</div>`
    : '<p class="soft">Chưa có căn nào khác gần mức giá này. Có là hiện ngay ở đây.</p>';

/** The chosen home beside one of the others that are free, only by what the book really holds. */
function comparePart(state, view) {
  const other = view.otherHomes?.[state.compareWith] ?? view.otherHomes?.[0];
  if (!other || view.deal) return [];
  const rows = [
    ['Giá', ({ price }) => (price ? exactMoney(price) : '')],
    ['Diện tích', ({ area }) => area && `${area} m²`],
    ['Phòng ngủ', ({ rooms }) => rooms],
    ['Hướng', ({ direction }) => direction],
    ['Đường vào', ({ frontage }) => frontage],
  ].map(([name, read]) => [name, read(view.home), read(other)]);
  const picker =
    view.otherHomes.length > 1
      ? `<div class="times two">${view.otherHomes.map((home, index) => `<button type="button" id="compare-${index}" data-compare="${index}" aria-pressed="${home === other}">${priceText(home.price, isRenter(view))}</button>`).join('')}</div>`
      : '';
  return [
    {
      id: 'compare',
      iconName: 'map',
      title: 'So với căn khác',
      value: `${view.otherHomes.length} căn`,
      body: `${picker}<table><thead><tr><th scope="col"><span class="unseen">So gì</span></th><th scope="col">Căn này</th><th scope="col">${other.district || 'Căn kia'}</th></tr></thead><tbody>${rows
        .filter(([, mine, theirs]) => mine || theirs)
        .map(
          ([name, mine, theirs]) => `<tr><th scope="row">${name}</th><td>${mine || 'Chưa ghi'}</td><td>${theirs || 'Chưa ghi'}</td></tr>`,
        )
        .join('')}</tbody></table>${chooseHome(state, view, other, 'choose-compared')}`,
    },
  ];
}

/* ---- Now: before the visit ---- */

const timesOr = (view) =>
  view.freeTimes?.length
    ? pickTime(view.freeTimes, 'time')
    : `<p class="soft">${view.whyNoTimes || 'Chưa có giờ trống nào. Chủ nhà mở giờ là hiện ngay ở đây.'}</p>`;
const chooseTime = (view, title, text = '', label = '') => ({
  card: nowCard({ title, text, label, more: timesOr(view), kind: label ? 'gold' : '' }),
});

function visitNow(state, view) {
  const { viewing } = view;
  if (!viewing) return chooseTime(view, view.freeTimes?.length ? 'Chọn giờ xem nhà' : 'Chưa có giờ xem nhà');
  const old = `Giờ cũ: ${whenText(viewing.at)}.`;
  if (viewing.state === 'homeOwnerBusy') return chooseTime(view, 'Chủ nhà bận, chọn giờ khác', old, tone('needed', 'Bạn cần trả lời'));
  if (viewing.state === 'cancelled') {
    const chosen = chooseTime(view, 'Đã hủy lịch xem', `${old} Muốn xem lại thì chọn giờ mới.`);
    return view.whyNoTimes || viewing.isPast
      ? chosen
      : {
          ...chosen,
          card: chosen.card.replace(
            '</section>',
            `${quiet('take-back', 'Đặt lại giờ cũ', { action: 'bookViewing', at: viewing.at })}</section>`,
          ),
        };
  }
  const isAgreed = viewing.state === 'agreed';
  if (viewing.isPast && !isAgreed) return chooseTime(view, 'Chọn giờ mới', `Giờ hẹn ${whenText(viewing.at)} đã qua.`);
  const isPicking = state.asking === 'other-time';
  const others = { ...view, freeTimes: (view.freeTimes ?? []).filter((moment) => moment !== viewing.at) };
  const place = viewing.place ? `Gặp ở <span id="visit-place">${lowerFirst(viewing.place)}</span>.` : 'Chỗ gặp sẽ hiện ở đây.';
  const card = nowCard({
    kind: 'gold',
    label: isAgreed ? tone('done', 'Đã hẹn') : tone('waiting', 'Đang chờ bạn trả lời'),
    title: whenText(viewing.at),
    text: `${place}${view.agent ? ` ${view.agent} dẫn bạn đi xem.` : ''}`,
    more: `${isPicking ? timesOr(others) : isAgreed ? pair(second('save-calendar', 'Lưu vào lịch', { calendar: '' }), second('send-family', 'Gửi người nhà', { family: '' })) : ''}
      <div class="pair">${quiet('other-time', isPicking ? 'Giữ giờ cũ' : 'Đổi giờ', { ask: 'other-time' })}${isPicking || state.asking === 'cancel' ? '' : askTwice(state, 'cancel', 'Hủy lịch', '', '', {})}</div>
      ${state.asking === 'cancel' ? askTwice(state, 'cancel', 'Hủy lịch', 'Hủy lịch này? Giờ của bạn sẽ mở cho người khác.', 'Hủy lịch', { action: 'cancelViewing', at: viewing.at }) : ''}`,
  });
  if (isAgreed || isPicking) return { card };
  return view.whyNoTimes
    ? { card: card.replace('</section>', `<p class="soft">${view.whyNoTimes}</p></section>`) }
    : { card, action: main('accept', 'Tôi sẽ tới', { action: 'bookViewing', at: viewing.at }) };
}

/* ---- Now: after the visit ---- */

const opinionButton = (view, id, opinion, text) =>
  view.opinion === opinion ? tone('done', `Đã ghi: ${lowerFirst(text)}`) : second(id, text, { action: 'sendOpinion', opinion });
function opinionNow(state, view) {
  const maybe = opinionButton(view, 'needs-time', 'needsTime', 'Tôi cần nghĩ thêm');
  const never = opinionButton(view, 'not-suitable', 'notSuitable', 'Không hợp, tìm căn khác');
  if (view.opinion === 'wantsHome')
    return {
      card: nowCard({
        kind: 'gold',
        label: tone('done', `Công ty biết bạn muốn ${verbOf(view)}`),
        title: view.advice.text,
        text: `${view.advice.detail} Chưa giữ chỗ và chưa cần đóng tiền.`,
        more: pair(
          quiet('needs-time', 'Nghĩ thêm', { action: 'sendOpinion', opinion: 'needsTime' }),
          quiet('not-suitable', 'Không hợp', { action: 'sendOpinion', opinion: 'notSuitable' }),
        ),
      }),
    };
  return {
    card: nowCard({
      title: 'Bạn thấy sao?',
      text: 'Chưa phải trả tiền.',
      more: maybe + never + (view.opinion === 'notSuitable' ? otherHomes(state, view) : ''),
    }),
    action: main('wants-home', `Tôi muốn ${verbOf(view)} căn này`, { action: 'sendOpinion', opinion: 'wantsHome' }),
  };
}

/* ---- Offers ---- */

const OFFER_WORDS = {
  waiting: ['waiting', 'Chờ chủ nhà'],
  accepted: ['done', 'Chủ nhà đồng ý'],
  refused: ['needed', 'Chủ nhà không nhận'],
  countered: ['needed', 'Chủ nhà đã trả lời'],
};
/** A price is chosen with two big buttons, so a shaking hand cannot send a wrong number. The button says what it sends. */
export const offerStep = (price) => (price >= 1000 ? 50 : price >= 20 ? 0.5 : 0.1);
export function priceStepper(asked, state, id, data) {
  const price = state.offerPrice ?? asked;
  const step = exactMoney(offerStep(asked));
  return `<div class="stepper" role="group" aria-label="Chọn mức giá"><button type="button" id="${id}-less" data-step="-1" aria-label="Bớt ${step}">−</button><output aria-live="polite">${exactMoney(price)}</output><button type="button" id="${id}-more" data-step="1" aria-label="Thêm ${step}">+</button></div>
  ${second(id, `Gửi mức ${exactMoney(price)}`, { ...data, price })}`;
}
function offerBody(state, { offer, home }) {
  if (!home.price) return '<p class="soft">Căn này chưa ghi giá nên chưa trả giá được.</p>';
  const send = home.isOffered
    ? `${priceStepper(home.price, state, 'send-offer', { action: 'sendOffer' })}<p class="soft">Chủ nhà quyết. Trả giá ở đây chưa phải đặt cọc.</p>`
    : '<p class="soft">Công ty chưa duyệt xong giấy của căn này nên chưa nhận trả giá.</p>';
  const withdraw = { action: 'withdrawOffer' };
  // Somebody else paid a deposit first. All that is left is to take the price back.
  if (home.isTaken)
    return `<p>Căn này đã có người đặt cọc. Mức bạn trả: <b>${exactMoney(offer.price)}</b>.</p>${offer.state === 'refused' ? '' : quiet('withdraw-offer', 'Rút lại mức này', withdraw)}`;
  const answers = {
    waiting: () =>
      `<p>Bạn trả <b>${exactMoney(offer.price)}</b>. Câu trả lời hiện ngay tại đây.</p>${quiet('withdraw-offer', 'Rút lại mức này', withdraw)}`,
    accepted: () =>
      `<p>Mức <b>${exactMoney(offer.price)}</b>. Giá chính thức ghi trong giấy đặt cọc.</p>${askTwice(state, 'withdraw-offer', 'Rút lại mức này', 'Rút lại mức chủ nhà đã đồng ý? Muốn có lại thì phải hỏi lại từ đầu.', 'Rút lại', withdraw)}`,
    countered: () =>
      `<p>Bạn trả ${exactMoney(offer.price)}. Chủ nhà trả lời <b>${exactMoney(offer.reply)}</b>.</p>${second('accept-reply', `Đồng ý mức ${exactMoney(offer.reply)}`, { action: 'acceptReply', price: offer.reply })}<p>Hoặc trả mức khác</p>${send}`,
    refused: () => `<p>Chủ nhà không nhận mức <b>${exactMoney(offer.price)}</b>. Bạn trả mức khác được.</p>${send}`,
  };
  return answers[offer?.state]?.() ?? send;
}
const offerNews = (view) =>
  ['accepted', 'refused', 'countered'].includes(view.offer?.state) && !view.deal
    ? `<button type="button" class="news" id="offer-news" data-open="price-offer">${tone(OFFER_WORDS[view.offer.state][0], OFFER_WORDS[view.offer.state][1])}<b>Xem</b></button>`
    : '';

/* ---- Money ---- */

const buyingBody = (view, state) =>
  view.costs
    ? `${bill([
        ['Giá nhà', exactMoney(view.costs.price)],
        ['Thuế sang tên', exactMoney(view.costs.registration)],
        ['Phí công chứng', exactMoney(view.costs.notary)],
        ['Tổng, ước tính', exactMoney(view.costs.total)],
      ])}${view.deal ? '' : payChoice({ price: view.costs.price, total: view.costs.total, pay: state.pay, own: state.own ?? firstOwn(view.costs.price) })}`
    : '<p>Căn này chưa ghi giá.</p>';
const rentingBody = ({ costs, leaseTerm }) =>
  `${bill([
    ['Tiền thuê', costs.rent && `${exactMoney(costs.rent)} một tháng`],
    [`Cọc ${costs.depositMonths} tháng`, costs.deposit && exactMoney(costs.deposit)],
    ['Cần khi dọn vào', costs.moveInTotal && exactMoney(costs.moveInTotal)],
    ...costs.others.map(({ name, amount }) => [name, amount || NOTHING_YET]),
    [
      'Mỗi tháng',
      costs.monthlyTotal &&
        `${exactMoney(costs.monthlyTotal)}${costs.notCounted.length ? `, chưa gồm ${costs.notCounted.map(lowerFirst).join(', ')}` : ''}`,
    ],
    ['Thuê ít nhất', leaseTerm],
  ])}${costs.rent ? '' : '<p>Căn này chưa ghi đủ giá thuê và tiền cọc.</p>'}`;
function moneyPart(state, view) {
  const total = !isRenter(view) ? view.costs?.total : view.deal ? view.costs?.rent : view.costs?.moveInTotal;
  return {
    id: 'money',
    iconName: 'bank',
    title: view.deal ? (isRenter(view) ? 'Tiền thuê' : 'Tiền mua nhà') : isRenter(view) ? 'Tiền khi dọn vào' : 'Tổng tiền cần có',
    value: total ? exactMoney(total) : 'Chưa ghi',
    body: isRenter(view) ? rentingBody(view) : buyingBody(view, state),
  };
}

/* ---- Before a viewing: what to look at. Kept on this phone only. ---- */

export const CHECKS = {
  ceiling: 'Trần và góc tường có vệt nước, mốc không',
  tap: 'Mở hết vòi nước, xả bồn cầu',
  power: 'Bật thử đèn, ổ cắm, quạt hút',
  window: 'Đóng mở cửa, thử ổ khóa',
  noise: 'Đứng yên một phút, nghe tiếng ồn',
  flood: 'Hỏi hàng xóm mưa lớn có ngập không',
  phone: 'Xem sóng điện thoại trong phòng ngủ',
  road: 'Xe vào được không, đỗ ở đâu',
};
const checksPart = (state) => ({
  id: 'viewing-checks',
  iconName: 'eye',
  title: 'Đi xem nhớ nhìn gì',
  value: `${state.checks.size}/${Object.keys(CHECKS).length}`,
  body: `<div class="checks">${Object.entries(CHECKS)
    .map(
      ([id, text]) =>
        `<label><input type="checkbox" id="check-${id}" data-check="${id}" ${state.checks.has(id) ? 'checked' : ''}>${text}</label>`,
    )
    .join('')}</div><p class="soft">Chỉ lưu trên máy này, không gửi cho ai.</p>`,
});

/* ---- The page ---- */

function whatNow(state, view) {
  if (view.deal) return view.step === 'movedIn' ? homeNow(state, view) : dealNow(view);
  if (BUYING_STEP[view.step])
    return { card: nowCard({ label: tone('done', 'Xong'), title: BUYING_STEP[view.step][0], text: BUYING_STEP[view.step][1] }) };
  if (view.home.isTaken)
    return {
      card: nowCard({ title: 'Căn này đã có người đặt cọc', text: 'Bạn chưa mất gì. Chọn căn khác nhé.', more: otherHomes(state, view) }),
    };
  return view.step === 'viewed' ? opinionNow(state, view) : visitNow(state, view);
}

function withoutHome(state, view) {
  return page({
    greeting: greet(view),
    pictures: `<div class="gallery-box"><div class="pictures single">${photo('city', '')}</div></div>`,
    side: nowCard({
      title: 'Chọn một căn để bắt đầu',
      text: 'Chọn xong là thấy ảnh, giá, giấy tờ và giờ xem.',
      more: otherHomes(state, view),
    }),
    rest: parts(state, peopleParts(view)) + myDataParts(state, view),
  });
}

/** "Chị Mỹ Quế" is greeted as "chị Mỹ Quế". */
export const greet = (view) => `Chào ${view.person ? lowerFirst(view.person) : 'bạn'}`;

export function customerPage(state, view) {
  const { home } = view;
  if (!home) return withoutHome(state, view);
  const { card, action } = whatNow(state, view);
  const isLiving = view.step === 'movedIn';
  const isOver = Boolean(view.deal) || Boolean(BUYING_STEP[view.step]);
  const isGoing = !isOver && !home.isTaken && (view.step === 'viewed' || view.viewing?.state === 'agreed');
  const current = view.step === 'viewed' && view.opinion === 'wantsHome' ? 2 : POSITIONS[view.step];
  const [kind, value] = OFFER_WORDS[view.offer?.state] ?? ['', ''];
  const advice = isOver ? '' : `<p><b>${view.advice.text}.</b> ${view.advice.detail}</p>`;
  return page({
    greeting: greet(view),
    pictures: gallery(home),
    side:
      priceCard({ price: priceText(home.price, isRenter(view)), name: home.name, facts: factsOf(home), steps: stepLine(current) }) +
      offerNews(view) +
      card,
    action,
    rest: `${isLiving && view.deal ? livingParts(state, view) : ''}${parts(state, [
      ...(isGoing ? [checksPart(state)] : []),
      addressPart(home),
      moneyPart(state, view),
      papersPart(view.papers, advice),
      ...(isOver || (home.isTaken && !OFFER_WORDS[view.offer?.state])
        ? []
        : [{ id: 'price-offer', iconName: 'edit', title: 'Trả giá', value, kind, body: offerBody(state, view) }]),
      ...comparePart(state, view),
      ...peopleParts(view),
    ])}${myDataParts(state, view)}${photoCredits(home)}<p class="soft updated">Cập nhật <span id="read-at">${formatTime(view.now)}</span>. Link của riêng bạn, đừng gửi cho ai.</p>`,
  });
}
