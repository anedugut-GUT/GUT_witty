/* The part of the book a customer sees and changes from their own link: viewings, opinions, offers.
   A viewing starts as a moment such as "2027-01-02T09:30". The words below are the ones saved in the book. */
import { TODAY } from './clock.js';
import { depositHolder, stageOf } from './customers.js';
import { customersOfHome } from './homes.js';
import { CUSTOMERS, HOMES } from './records.js';

export const VIEWING_STATES = { agreed: 'Khách đã nhận', cancelled: 'Khách đã hủy', homeOwnerBusy: 'Chủ nhà bận' };
export const OFFER_STATES = {
  waiting: 'Chờ chủ nhà',
  accepted: 'Chủ nhà đồng ý',
  refused: 'Chủ nhà không nhận',
  countered: 'Chủ nhà trả giá khác',
};
export const PLANNING_STATES = ['Chưa hỏi', 'Đang chờ kết quả', 'Không vướng', 'Vướng quy hoạch'];
const ABOUT_ONE_HOME = ['viewingAt', 'viewingState', 'opinion', 'offerPrice', 'offerState', 'offerReply'];
const OWN_PRESS = /^(Khách|Chủ nhà) tự bấm: /;
const AGENT_LINE = /^(?:Hẹn xem lúc |Khách trả )/;
const RECENT_DAYS = 3;

const twoDigits = (number) => String(number).padStart(2, '0');
export const dayText = (date) => `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
const nowText = () => `${dayText(new Date())}T${new Date().toTimeString().slice(0, 5)}`;

const isPast = (moment) => moment <= nowText();

const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
/** "2027-01-02T09:30" becomes "9:30, Thứ Bảy 02/01". */
export function formatMoment(moment) {
  const [, year, month, day, hour, minute] = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(moment) ?? [];
  return year ? `${+hour}:${minute}, ${WEEKDAYS[new Date(+year, month - 1, +day).getDay()]} ${day}/${month}` : '';
}

/** "Khách" or "Chủ nhà" for a line they pressed themselves, or an empty text when a person of the company wrote it. */
export const pressedBy = (entry) => OWN_PRESS.exec(entry.note ?? '')?.[1] ?? '';

/** What was pressed, without the words in front. A press of the home owner says so. */
export function ownPress(entry) {
  const who = pressedBy(entry);
  const text = who && entry.note.replace(OWN_PRESS, '');
  return who === 'Chủ nhà' ? `chủ nhà ${text}` : text;
}

/** A line that setViewing or answerOffer wrote. It has to go when the change itself could not be saved. */
export const isAgentVisitLine = (entry) => entry.channel === 'Tự động' && AGENT_LINE.test(entry.note ?? '');

/** Someone typed the number of this customer on the website. Nobody knows yet whether it was the customer. */
const unproven = (entry) => (/^Web, chưa xác nhận: /.test(entry.note ?? '') ? entry.note.replace(/^Web, chưa xác nhận: c/, 'C') : '');
export const pressText = (entry) => ownPress(entry) || unproven(entry);

/** The newest press of each customer in the last days, newest first. */
export const recentPresses = (customers) =>
  customers
    .map((customer) => ({ customer, entry: customer.hist.findLast((entry) => pressText(entry)) }))
    .filter(({ entry }) => entry && (TODAY - entry.date) / 864e5 < RECENT_DAYS)
    .sort((a, b) => b.entry.date - a.entry.date);

/** What customers did themselves in the last days, for the owner: { text, who }. Someone new comes first: nobody knows them yet.
    Then by turns, so a day with many new numbers does not hide who is coming to see a home or what somebody offers. */
export function customerNews(customers) {
  const isNew = ({ entry }) => ownPress(entry).startsWith('để lại số');
  const presses = recentPresses(customers);
  const [added, known] = [presses.filter(isNew), presses.filter((press) => !isNew(press))];
  return presses
    .flatMap((_, index) => [added[index], known[index]])
    .filter(Boolean)
    .map(({ customer, entry }) => ({ text: `${customer.name} ${pressText(entry)}`, who: `${customer.carer} chăm` }));
}

export const openTimesOf = (home) => String(home.openTimes ?? '').split(', ').filter(Boolean).sort(); // prettier-ignore
export const comingTimesOf = (home) => openTimesOf(home).filter((moment) => moment > nowText());

export const hasViewing = (customer) =>
  Boolean(customer.viewingAt) &&
  customer.viewingState !== VIEWING_STATES.cancelled &&
  customer.viewingState !== VIEWING_STATES.homeOwnerBusy;

/** The customer who comes at this moment, if any. */
export const visitorAt = (home, moment) =>
  customersOfHome(home.id).find((customer) => hasViewing(customer) && customer.viewingAt === moment);

/** The home still takes visitors and offers: papers approved, not closed, no deposit of someone else. */
export const isOnOffer = (home, customer) => home.step >= 2 && home.step < 4 && !depositHolder(home.id, customer?.id);

/** Changes when the customer or the home owner pressed something about this home. A sheet opened before that is out of date. */
export const visitKey = (customer) => JSON.stringify([customer.homeId, ...ABOUT_ONE_HOME.map((field) => String(customer[field] ?? ''))]);

const HOUR = 36e5;
/** Another customer of the same agent within the hour. It happens when customers are handed over. */
export const clashOf = (customer) =>
  hasViewing(customer) && !isPast(customer.viewingAt)
    ? CUSTOMERS.find(
        (other) =>
          other !== customer &&
          other.carer === customer.carer &&
          hasViewing(other) &&
          Math.abs(new Date(other.viewingAt) - new Date(customer.viewingAt)) < HOUR,
      )
    : undefined;

/** Adds and removes single times, so a time the home owner opened in the meantime stays. */
export function changeOpenTimes(home, added, removed) {
  const times = new Set([...openTimesOf(home), ...added]);
  for (const moment of removed) times.delete(moment);
  home.openTimes = [...times].sort().join(', ');
}

/** The viewing, the opinion and the offer are about one home. They do not move to the next one. The server does the same. */
export function moveToHome(customer, homeId) {
  if (customer.homeId === homeId) return;
  if (customer.homeId) for (const field of ABOUT_ONE_HOME) customer[field] = '';
  customer.homeId = homeId;
}

const systemLine = (customer, who, note, signals = []) =>
  customer.hist.push({ date: TODAY, who, channel: 'Tự động', said: '', mood: 0, signals, note });

/** The agent writes down a viewing. The customer still has to say yes on their own screen. */
export function setViewing(customer, moment, agent) {
  Object.assign(customer, { viewingAt: moment, viewingState: '' });
  systemLine(customer, agent, `Hẹn xem lúc ${formatMoment(moment)}`, stageOf(customer) < 2 ? ['appointment'] : []);
}

/** Offers are kept in the unit of the floor price: billions for a sale, millions a month for a rental. Never rounded: 3,2995 is not 3,3. */
export const formatOffer = (customer, value) =>
  value ? `${(+value).toLocaleString('vi-VN', { maximumFractionDigits: 6 })} ${customer.line === 'MB' ? 'tỷ' : 'triệu'}` : '';

/** The agent asked the home owner and writes down the answer. The customer sees it at once. */
export function answerOffer(customer, state, reply, agent) {
  Object.assign(customer, { offerState: OFFER_STATES[state], offerReply: state === 'countered' ? reply : '' });
  const price = formatOffer(customer, customer.offerPrice);
  const answer = state === 'countered' ? `Chủ nhà trả lời ${formatOffer(customer, reply)}` : OFFER_STATES[state];
  systemLine(customer, agent, `Khách trả ${price}. ${answer}`);
}

/** The most and the least a home owner can answer, against slips of the finger. The server uses the same range for offers. */
export const isLikelyPrice = (home, price) => price > 0 && (!home.price || (price >= home.price * 0.5 && price <= home.price * 1.5));

/** Papers that still keep the customer from a safe deposit. isProblem: checked, and something is wrong. */
export const openPapers = (home) =>
  [
    { name: 'Sổ hồng', isDone: home.papersSeen === 'Có' },
    ...(home.line === 'MB'
      ? [
          { name: 'Quy hoạch', isDone: home.planningStatus === 'Không vướng', isProblem: home.planningStatus === 'Vướng quy hoạch' },
          { name: 'Thế chấp', isDone: /^(Không|Đã giải chấp)$/.test(home.mortgage ?? ''), isProblem: home.mortgage === 'Đang thế chấp' },
        ]
      : []),
  ].filter(({ isDone }) => !isDone);
export const missingPapers = (home) => openPapers(home).map(({ name }) => name);

export const visits = {
  VIEWING_STATES,
  OFFER_STATES,
  PLANNING_STATES,
  answerOffer,
  changeOpenTimes,
  clashOf,
  comingTimesOf,
  dayText,
  formatMoment,
  formatOffer,
  hasViewing,
  isAgentVisitLine,
  isLikelyPrice,
  isOnOffer,
  missingPapers,
  moveToHome,
  openPapers,
  openTimesOf,
  ownPress,
  pressText,
  pressedBy,
  customerNews,
  recentPresses,
  setViewing,
  visitKey,
  visitorAt,
  isPast,
  homesOnOffer: () => HOMES.filter((home) => home.line !== 'HS' && home.step < 4),
  VISIT_FIELDS: ABOUT_ONE_HOME,
};
