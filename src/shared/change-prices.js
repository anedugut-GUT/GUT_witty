/* A price that was written down wrong. The agent of a home puts it right while the home is new. Once the company owner got the papers to check,
   only the owner changes a price: a lower floor price would otherwise go around the owner's yes. Every change stands in the history of the home. */
import { readBack, readHomePrices, tellFloor, tellPrice } from './home-prices.js';

const SHOWN = {
  MB: { ownerPrice: 'Giá bán', floorPrice: 'Giá sàn' },
  CT: { rent: 'Giá thuê một tháng', floorPrice: 'Giá sàn' },
  HS: { nightlyPriceInput: 'Giá một đêm chủ muốn', floorPrice: 'Giá sàn' },
};
const SAVED_AS = { MB: 'ownerPrice', CT: 'rent', HS: 'nightlyPrice' };
const EXAMPLES = { MB: 'Ví dụ: 4,2 tỷ', CT: 'Ví dụ: 9,5 triệu', HS: 'Ví dụ: 900 nghìn' };
const inComma = (number) => String(number || '').replace('.', ',');

/** Why the prices of this home cannot be changed now. Empty: they can. */
export function whyFixed(home, { hasDeposit, isOwner }) {
  if (hasDeposit || home.step >= 4) return 'Căn đã có khách cọc nên giá không đổi nữa.';
  return isOwner || home.step === 0 ? '' : 'Căn đã gửi kiểm nên giá do chủ công ty sửa. Sai giá thì nhắn chủ công ty.';
}

/** What stands in the boxes at first, in the words people type. */
export const priceFormOf = (home) => ({
  id: home.id,
  line: home.line,
  ownerPrice: inComma(home.ownerPrice || (home.line === 'MB' ? home.price : '')),
  rent: inComma(home.rent || (home.line === 'CT' && home.price ? Math.round(home.price * 1e6) / 1e3 : '')),
  nightlyPriceInput: home.nightlyPrice ? inComma(Math.round(home.nightlyPrice * 1e6) / 1e3) : '',
  floorPrice: inComma(home.floorPrice),
});

/** The boxes: [{ field, label, example, value, read: { text, isClear } }]. */
export const priceBoxes = (form) =>
  Object.entries(SHOWN[form.line]).map(([field, label]) => ({
    field,
    label: field === 'floorPrice' ? `${label}, khách không thấy` : label,
    example: field === 'floorPrice' ? 'Giá thấp nhất chủ chịu' : EXAMPLES[form.line],
    value: form[field],
    read: readBack(form, field),
  }));

/** Changes the home and writes down who did it. Returns { problem }, or { note } with the words for the history, empty when nothing changed. */
export function changePrices(home, form, who, date) {
  const { line } = home;
  const [asking] = Object.keys(SHOWN[line]);
  const next = readHomePrices(form);
  if (next.problem) return { problem: next.problem };
  if (!String(form[asking] ?? '').trim()) return { problem: `Còn thiếu: ${SHOWN[line][asking]}` };
  const before = readHomePrices(priceFormOf(home));
  const cell = SAVED_AS[line];
  const told = (price, tell) => (price ? tell(price, line) : 'chưa ghi');
  const parts = [
    before[cell] !== next[cell] &&
      `${SHOWN[line][asking].toLowerCase()} từ ${told(before[cell], tellPrice)} thành ${told(next[cell], tellPrice)}`,
    before.floorPrice !== next.floorPrice && `giá sàn từ ${told(before.floorPrice, tellFloor)} thành ${told(next.floorPrice, tellFloor)}`,
  ].filter(Boolean);
  if (!parts.length) return { note: '' };
  Object.assign(home, { [cell]: next[cell], floorPrice: next.floorPrice });
  // The list and the customer page read this one: billions, for a rental too.
  if (line === 'MB') home.price = next.ownerPrice;
  if (line === 'CT') home.price = next.rent / 1000;
  const note = `Sửa ${parts.join(', ')}`;
  home.history.push({ date, who, text: note });
  return { note };
}
