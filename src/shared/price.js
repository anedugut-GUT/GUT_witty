/* The one place that reads, writes and compares prices. A price is a number in the unit of its business line,
   exact to the dong: billions for a sale (MB), millions a month for a rental (CT), millions a night for a homestay (HS). */
const BILLION = 1e9;
const MILLION = 1e6;
const THOUSAND = 1e3;
const unitOf = (line) => (line === 'MB' ? BILLION : MILLION);
const toDong = (price, line) => Math.round(price * unitOf(line));

/** Without marks on the letters, so "3 tỷ rưỡi" and "3 ty ruoi" are the same words. */
const simplify = (text) =>
  String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd');

/** "3.255,5" is a number with thousands. One dot before three digits is thousands or a decimal: the unit decides. NaN: neither. */
function readDigits(digits, isGrouped) {
  const separators = digits.match(/[.,]/g) ?? [];
  if (digits.replace(/\D/g, '').length > 15) return NaN;
  if (!separators.length) return Number(digits);
  const isMixed = new Set(separators).size > 1;
  const groups = isMixed ? digits.slice(0, digits.lastIndexOf(separators.at(-1))) : digits;
  const isThousands = /^\d{1,3}([.,]\d{3})+$/.test(groups);
  if (isMixed) return isThousands ? Number(`${groups.replace(/[.,]/g, '')}.${digits.slice(groups.length + 1)}`) : NaN;
  if (separators.length > 1 || (isGrouped && isThousands)) return isThousands ? Number(digits.replace(/[.,]/g, '')) : NaN;
  return Number(digits.replace(',', '.'));
}

const UNITS = [
  { word: 't[yi]', dong: BILLION },
  { word: '(?:trieu|tr)', dong: MILLION },
  { word: '(?:nghin|ngan|k)', dong: THOUSAND },
];
/* Number words such as "hai" right after a unit are not read, so the person is asked again instead of losing them. */
const NUMBER_WORD = /(?:ty|ti|trieu|tr)\s+(?:mot|hai|ba|bon|tu|nam|sau|bay|tam|chin|muoi|lam|le|linh|may|hon)(?![a-z])/;

/** Amounts with a unit, from the biggest unit down: "3 ty 50 trieu", "9tr5", "3 ty ruoi". Returns dong, NaN when unclear, null without a unit. */
function readWithUnits(words, line) {
  let rest = words.trim();
  let total = 0;
  let last = null;
  for (const { word, dong } of UNITS) {
    const found = new RegExp(`(\\d[\\d.,]*)\\s*${word}(?![a-z])`).exec(rest);
    if (!found) continue;
    const before = rest.slice(0, found.index);
    if (/\d/.test(before) || (last && before.trim())) return NaN;
    // "3.255 triệu" is 3,255 billion for a home for sale. A rent of "7,456 triệu" is a decimal.
    const value = readDigits(found[1], dong === THOUSAND || (dong === MILLION && line === 'MB'));
    if (last && !(value * dong < last.dong)) return NaN;
    total += value * dong;
    last = { dong, isWhole: Number.isInteger(value) };
    rest = rest.slice(found.index + found[0].length);
  }
  if (!last) return null;
  const half = /^\s*ruoi(?![a-z])/.exec(rest);
  if (half) return /\d/.test(rest) ? NaN : total + last.dong / 2;
  // "3 tỷ 2" is 3,2 and "3 tỷ 25" is 3,25.
  const tail = /^\s*(\d{1,3})(?![\d.,]*\d)/.exec(rest);
  if (!tail) return /\d/.test(rest) ? NaN : total;
  const after = rest.slice(tail[0].length);
  if (!last.isWhole || last.dong === THOUSAND || /\d|^\s*ruoi|^[a-z]/.test(after)) return NaN;
  return total + (Number(tail[1]) / 10 ** tail[1].length) * last.dong;
}

/** A number alone: what is meant follows from its size. 0 where two sizes would fit. */
const BARE_UNITS = {
  MB: (value) => (value < 100 ? BILLION : value < 1e5 ? MILLION : value >= 1e8 ? 1 : 0),
  CT: (value) => (value < 100 ? MILLION : value < 1000 ? 0 : value < 1e5 ? THOUSAND : 1),
  HS: (value) => (value < 10 ? MILLION : value < 1e4 ? THOUSAND : 1),
};
function readBare(words, line) {
  const found = words.match(/\d[\d.,]*\d|\d/g) ?? [];
  if (found.length !== 1 || /\d[a-z]/.test(words)) return NaN;
  const value = readDigits(found[0], line !== 'MB');
  return value * (BARE_UNITS[line] ?? BARE_UNITS.CT)(value);
}

/** Reads a typed price. 0 when there is none, or when it can be meant in more than one way. It never guesses. */
export function readPrice(text, line) {
  if (typeof text === 'number') return text > 0 && Number.isFinite(text) ? text : 0;
  const words = simplify(text)
    .replace(/(\d)\s*(?:dong|vnd|d)(?![a-z])/g, '$1')
    .replace(/\b(?:dong|vnd)(?![a-z])/g, '')
    .replace(/(?:\/|\bmoi|\bmot|(?<!\d[.,]?)\b1)\s*(?:thang|dem)(?![a-z])/g, '')
    .replace(/(\d)\s*tram\s*(?=(?:trieu|tr|nghin|ngan)(?![a-z]))/g, '$100 ')
    .replace(/(t[yi]\s*\d)\s*tram(?![a-z])(?!\s*\d)/g, '$100 trieu');
  if (
    !/\d/.test(words) ||
    /-\s*\d|–\s*\d|(?:\d|ty|ti|tr|trieu)\s*(?:den|toi)\s*\d|\d\s*tram(?![a-z])/.test(words) ||
    NUMBER_WORD.test(words)
  )
    return 0;
  const dong = Math.round(readWithUnits(words, line) ?? readBare(words, line));
  return dong > 0 ? dong / unitOf(line) : 0;
}

/** A price from the book. Older pages saved what was typed: "8 triệu", or 3200 for a home of 3,2 billion. */
export function readSavedPrice(cell, line) {
  const number = Number(String(cell ?? '').replace(',', '.'));
  if (!(number > 0)) return readPrice(cell, line);
  return number < 1000 ? number : readPrice(String(cell), line);
}

export const isAtLeast = (price, floorPrice, line = 'MB') => toDong(price, line) >= toDong(floorPrice, line);

/** "3,2555": every digit that counts, so nothing below the floor price looks like the floor price. */
export const formatPriceNumber = (price) =>
  price
    .toFixed(9)
    .replace(/\.?0+$/, '')
    .replace('.', ',');
