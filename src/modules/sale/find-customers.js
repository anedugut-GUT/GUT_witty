import { foldText } from '../../shared/widgets/home-grid.js';
import { book } from './state.js';

/* Finds customers by name, by any part of the phone number, or by the home they look at. Accents and capitals do not matter.
   Every typed word has to match somewhere, so "ngan thue" finds "Chị Ngân" who rents. */
function findCustomers(list, query) {
  var words = foldText(query).split(/\s+/).filter(Boolean),
    digits = query.replace(/[\s.]/g, '');
  if (!words.length) return list;
  return list.filter(function (c) {
    // Typed the way it is written on paper: 0900 000 118 or 0900.000.118
    if (/^\d{3,}$/.test(digits)) return c.phone.replace(/\D/g, '').indexOf(digits) >= 0;
    var home = book.findHome(c.homeId),
      text = foldText(
        [c.name, c.id, book.lineOf(c.line).name, home.id ? home.id + ' ' + home.name : '', book.stageName(c, book.stageOf(c))].join(' '),
      );
    return words.every(function (word) {
      return text.indexOf(word) >= 0;
    });
  });
}
export { findCustomers };
