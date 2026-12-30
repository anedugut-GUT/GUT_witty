/* The prices an agent types while standing in a home. They are read once, shown back while typing, and asked again when unclear. */
import { formatPriceNumber, isAtLeast, readPrice } from './price.js';

const PRICE_FIELDS = {
  MB: { ownerPrice: 'Giá bán', floorPrice: 'Giá sàn' },
  CT: { rent: 'Giá thuê', floorPrice: 'Giá sàn' },
  HS: { nightlyPriceInput: 'Giá một đêm', floorPrice: 'Giá sàn' },
};
const EXAMPLES = { MB: '3,2 tỷ', CT: '9,5 triệu', HS: '900 nghìn' };
const inThousands = (price) => Math.round(price * 1e6) / 1e3;
export const tellPrice = (price, line) =>
  line === 'MB'
    ? `${formatPriceNumber(price)} tỷ`
    : line === 'CT'
      ? `${formatPriceNumber(price)} triệu một tháng`
      : `${inThousands(price).toLocaleString('vi-VN')} nghìn một đêm`;

/** The floor price of a homestay is kept in thousands a night, all others like the asking price. */
export const tellFloor = (price, line) => tellPrice(line === 'HS' ? price / 1000 : price, line);

/** What the book understood, for under the box: { text, isClear }. Empty text for an empty box or a box without a price. */
export function readBack(form, field) {
  const typed = String(form[field] ?? '').trim();
  if (!typed || !PRICE_FIELDS[form.line][field]) return { text: '', isClear: true };
  const price = readPrice(typed, form.line);
  return price
    ? { text: `Đọc là ${tellPrice(price, form.line)}`, isClear: true }
    : { text: `Chưa rõ giá. Ghi cả đơn vị, ví dụ ${EXAMPLES[form.line]}`, isClear: false };
}

/** The prices in the units of the book, and what has to be cleared up before the home can be saved. */
export function readHomePrices(form) {
  const { line } = form;
  const names = PRICE_FIELDS[line];
  const [askingField] = Object.keys(names);
  const asking = readPrice(form[askingField], line);
  const floor = readPrice(form.floorPrice, line);
  const unclear = Object.keys(names).find((field) => !readBack(form, field).isClear);
  const problem = unclear
    ? `${names[unclear]}: chưa rõ. Ghi cả đơn vị, ví dụ ${EXAMPLES[line]}`
    : line === 'MB' && !asking
      ? 'Còn thiếu: Giá bán' // without it a customer sees no price and cannot make an offer
      : asking && floor && !isAtLeast(asking, floor, line)
        ? `Giá sàn ${tellPrice(floor, line)} đang cao hơn ${names[askingField].toLowerCase()} ${tellPrice(asking, line)}. Xem lại giúp`
        : '';
  return {
    problem,
    ownerPrice: line === 'MB' ? asking || '' : '',
    rent: line === 'CT' ? asking || '' : '',
    nightlyPrice: line === 'HS' ? asking || '' : '',
    // The floor price of a homestay is kept in thousands a night.
    floorPrice: (line === 'HS' ? inThousands(floor) : floor) || '',
  };
}
