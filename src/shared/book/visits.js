/* The part of the book a customer sees and changes from their own link: viewings, opinions, offers.
   A viewing starts as a moment such as "2027-01-02T09:30". The words below are the ones saved in the book. */
import { TODAY } from './clock.js';
import { stageOf } from './customers.js';
import { advanceHome, customersOfHome, findHome } from './homes.js';
import { HOMES } from './records.js';

export const VIEWING_STATES = { agreed: 'Khách đã nhận', cancelled: 'Khách đã hủy', homeOwnerBusy: 'Chủ nhà bận' };
export const OFFER_STATES = {
  waiting: 'Chờ chủ nhà',
  accepted: 'Chủ nhà đồng ý',
  refused: 'Chủ nhà không nhận',
  countered: 'Chủ nhà trả giá khác',
};
export const PLANNING_STATES = ['Chưa hỏi', 'Đang chờ kết quả', 'Không vướng', 'Vướng quy hoạch'];
const ABOUT_ONE_HOME = ['viewingAt', 'viewingState', 'opinion', 'offerPrice', 'offerState', 'offerReply'];
const OWN_PRESS = /^(?:Khách|Chủ nhà) tự bấm: /;
const RECENT_DAYS = 3;

const twoDigits = (number) => String(number).padStart(2, '0');
export const dayText = (date) => `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
const nowText = () => `${dayText(new Date())}T${new Date().toTimeString().slice(0, 5)}`;

const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
/** "2027-01-02T09:30" becomes "9:30, Thứ Bảy 02/01". */
export function formatMoment(moment) {
  const [, year, month, day, hour, minute] = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(moment) ?? [];
  return year ? `${+hour}:${minute}, ${WEEKDAYS[new Date(+year, month - 1, +day).getDay()]} ${day}/${month}` : '';
}

/** What the customer pressed, without the words in front, or an empty text when a person of the company wrote the line. */
export const ownPress = (entry) => (OWN_PRESS.test(entry.note ?? '') ? entry.note.replace(OWN_PRESS, '') : '');

/** The newest press of each customer in the last days, newest first. */
export const recentPresses = (customers) =>
  customers
    .map((customer) => ({ customer, entry: customer.hist.findLast((entry) => ownPress(entry)) }))
    .filter(({ entry }) => entry && (TODAY - entry.date) / 864e5 < RECENT_DAYS)
    .sort((a, b) => b.entry.date - a.entry.date);

export const openTimesOf = (home) => String(home.openTimes ?? '').split(', ').filter(Boolean).sort(); // prettier-ignore
export const comingTimesOf = (home) => openTimesOf(home).filter((moment) => moment > nowText());

export const hasViewing = (customer) =>
  Boolean(customer.viewingAt) &&
  customer.viewingState !== VIEWING_STATES.cancelled &&
  customer.viewingState !== VIEWING_STATES.homeOwnerBusy;

/** The customer who comes at this moment, if any. */
export const visitorAt = (home, moment) =>
  customersOfHome(home.id).find((customer) => hasViewing(customer) && customer.viewingAt === moment);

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
  const home = findHome(customer.homeId);
  if (home.step === 2) advanceHome(home, 3, agent, `Khách của ${agent} hẹn xem căn`);
}

/** Offers are kept in the unit of the floor price: billions for a sale, millions a month for a rental. */
export const formatOffer = (customer, value) =>
  value ? `${(+value).toLocaleString('vi-VN', { maximumFractionDigits: 3 })} ${customer.line === 'MB' ? 'tỷ' : 'triệu'}` : '';

/** The agent asked the home owner and writes down the answer. The customer sees it at once. */
export function answerOffer(customer, state, reply, agent) {
  Object.assign(customer, { offerState: OFFER_STATES[state], offerReply: state === 'countered' ? reply : '' });
  const price = formatOffer(customer, customer.offerPrice);
  const answer = state === 'countered' ? `Chủ nhà trả lời ${formatOffer(customer, reply)}` : OFFER_STATES[state];
  systemLine(customer, agent, `Khách trả ${price}. ${answer}`);
}

/** Papers nobody has finished checking, for the homes that customers can already see. */
export const missingPapers = (home) => [
  ...(home.papersSeen === 'Có' ? [] : ['Sổ hồng']),
  ...(home.line === 'MB' && home.planningStatus !== 'Không vướng' ? ['Quy hoạch'] : []),
  ...(home.line === 'MB' && !/^(Không|Đã giải chấp)$/.test(home.mortgage ?? '') ? ['Thế chấp'] : []),
];

export const visits = {
  VIEWING_STATES,
  OFFER_STATES,
  PLANNING_STATES,
  answerOffer,
  changeOpenTimes,
  comingTimesOf,
  dayText,
  formatMoment,
  formatOffer,
  hasViewing,
  missingPapers,
  moveToHome,
  ownPress,
  recentPresses,
  setViewing,
  visitorAt,
  isPast: (moment) => moment <= nowText(),
  homesOnOffer: () => HOMES.filter((home) => home.line !== 'HS' && home.step < 4),
};
