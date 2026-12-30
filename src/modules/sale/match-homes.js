/* Which homes of the company suit this customer, from what the customer said. The agent gets up to three, each with the reason, and a message to send. */
import { cardTitle } from '../../shared/widgets/home-card.js';
import { readAmount, readKind } from './read-message.js';

const MOST = 3;
const OVER_BUDGET = 1.05; // a little above can still be talked about
const TOO_CHEAP = 0.5;

/** A price without what the owner asks may be the floor price. Nobody outside may hear that one. */
export const isFloorPrice = (home) => home.line === 'MB' && !(+home.ownerPrice > 0) && +home.price === +home.floorPrice;

/* Homes keep their price in billions, also a month of rent. */
const priceOf = (home) => (home.line === 'CT' && +home.rent > 0 ? +home.rent : +home.price * 1000);

function readWish(customer, areas) {
  const said = [customer.story, ...customer.hist.map((entry) => entry.said)].filter(Boolean).join('. ').normalize('NFC');
  // The form writes "2 đến 4 tỷ" first. The customer's own number, further on, is more exact.
  const [, ownWords = ''] = /^(?:Cần |Dưới |Trên |\d+ đến )[^.]*\. (.*)$/su.exec(said) ?? [];
  const money = readAmount(ownWords) || readAmount(said) || (customer.line === 'CT' ? readAmount(customer.loan || '') : 0);
  const rooms = /(\d) ?(?:pn|phòng)/iu.exec(said);
  return {
    money,
    isAtLeast: /(?<!\p{L})trên \d/iu.test(ownWords || said),
    areas: areas.filter((area) =>
      new RegExp(`(?<![\\p{L}\\d])${area.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'iu').test(said),
    ),
    rooms: rooms ? +rooms[1] : 0,
    kind: readKind(said, customer.line),
  };
}

function judge(home, wish) {
  const price = priceOf(home);
  const reasons = [];
  let points = 0;
  if (wish.areas.length) {
    // "Cẩm Lệ" also means "Hòa Xuân, Cẩm Lệ".
    const isThere = wish.areas.some((area) => `, ${home.district},`.includes(`, ${area},`));
    points += isThere ? 4 : 0;
    reasons.push({ isGood: isThere, text: isThere ? `Đúng khu ${home.district}` : `Khác khu: ${home.district || 'chưa ghi'}` });
  }
  if (wish.money) {
    if (wish.isAtLeast ? price < wish.money * 0.95 : price > wish.money * OVER_BUDGET) return null;
    const isFar = !wish.isAtLeast && price < wish.money * TOO_CHEAP;
    points += isFar ? 1 : 3;
    reasons.push({ isGood: !isFar, text: isFar ? 'Rẻ hơn nhiều so với ngân sách' : 'Vừa ngân sách' });
  }
  if (wish.rooms && +home.rooms) {
    const isEnough = +home.rooms >= wish.rooms;
    points += isEnough ? 2 : 0;
    reasons.push({ isGood: isEnough, text: isEnough ? `Đủ ${wish.rooms} phòng` : `Chỉ ${home.rooms} phòng` });
  }
  if (wish.kind && home.name.toLowerCase().includes(wish.kind.toLowerCase())) points += 1;
  return { home, points, price, reasons, isFull: reasons.every(({ isGood }) => isGood) };
}

/** { isKnown, homes: [{ home, reasons, isFull }] }. isFull: nothing the customer said is missing. isKnown is false when the customer has not said an area or an amount yet. */
export function matchHomes(customer, homes, isOnOffer) {
  const offered = homes.filter(
    (home) => home.line === customer.line && priceOf(home) > 0 && !isFloorPrice(home) && isOnOffer(home, customer),
  );
  const areas = [...new Set(homes.map(({ district }) => district).filter(Boolean))];
  const wish = readWish(customer, areas);
  if (!wish.money && !wish.areas.length) return { isKnown: false, homes: [] };
  const found = offered.map((home) => judge(home, wish)).filter((match) => match?.reasons.some(({ isGood }) => isGood));
  // With the same points, the home closest to what the customer can pay comes first.
  found.sort(
    (one, other) =>
      other.isFull - one.isFull || other.points - one.points || (wish.isAtLeast ? one.price - other.price : other.price - one.price),
  );
  return { isKnown: true, homes: found.slice(0, MOST) };
}

/** Ready for Zalo. Only what may leave the company: no owner, no address, no floor price. */
export function homesMessage({ greeting, title, homes, priceText }) {
  const lines = homes.map(({ home }, index) => {
    const facts = [priceText(home), home.rooms && `${home.rooms} phòng`, home.area && `${home.area} m²`].filter(Boolean).join(', ');
    return `${index + 1}. ${cardTitle(home.line, home.district)}: ${facts}`;
  });
  const isOne = homes.length === 1;
  return `${greeting} Em chọn ${homes.length} căn gửi ${title} xem:\n${lines.join('\n')}\n${title[0].toUpperCase()}${title.slice(1)} ${isOne ? 'có muốn đi xem không' : 'thích căn nào'}, em hẹn giờ cho ${title} nhé?`;
}
