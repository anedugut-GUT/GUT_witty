import { foldText } from '../../shared/widgets/home-grid.js';
import { book } from './state.js';

const HIDDEN = /\*+/; // in the number of a customer on the phone of an agent who signed in: 0900***131
const FEWEST_VISIBLE = 3;

/** True when the typed digits can stand in this number. Hidden digits fit anything, so at least three typed ones must meet visible ones. */
function hasDigits(phone, digits) {
  if (!HIDDEN.test(phone)) return phone.replace(/\D/g, '').indexOf(digits) >= 0;
  const visible = phone.replace(/[^\d*]/g, '');
  for (let start = 0; start + digits.length <= visible.length; start++) {
    const covered = visible.slice(start, start + digits.length);
    const isMatch = [...covered].every((sign, i) => sign === '*' || sign === digits[i]);
    if (isMatch && covered.replace(/\*/g, '').length >= FEWEST_VISIBLE) return true;
  }
  return false;
}

/* Finds customers by name, by any part of the phone number, or by the home they look at. Accents and capitals do not matter.
   Every typed word has to match somewhere, so "ngan thue" finds "Chị Ngân" who rents. */
function findCustomers(list, query) {
  var words = foldText(query).split(/\s+/).filter(Boolean),
    digits = query.replace(/[\s.]/g, '');
  if (!words.length) return list;
  return list.filter(function (c) {
    // Typed the way it is written on paper: 0900 000 118 or 0900.000.118
    if (/^\d{3,}$/.test(digits)) return hasDigits(c.phone, digits);
    var home = book.findHome(c.homeId),
      text = foldText(
        [c.name, c.id, book.lineOf(c.line).name, home.id ? home.id + ' ' + home.name : '', book.stageName(c, book.stageOf(c))].join(' '),
      );
    return words.every(function (word) {
      return text.indexOf(word) >= 0;
    });
  });
}

/** The customer whose half hidden number fits this full one. It can fit by chance, so the words on screen say "may be". */
function findByMaskedPhone(list, phone) {
  var digits = phone.replace(/\D/g, '');
  return list.find(function (c) {
    return HIDDEN.test(c.phone) && c.phone.length === digits.length && hasDigits(c.phone, digits);
  });
}
export { findByMaskedPhone, findCustomers };
