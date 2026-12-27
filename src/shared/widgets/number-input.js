/* Numbers typed by people, read the way they meant them. Nothing here touches the page. */

/* "3,5", "3.5" and "3.500.000.000" are all read. Dots between groups of three digits are thousands. */
export function readNumber(text) {
  var t = String(text || '').replace(/\s/g, '');
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
  return parseFloat(t.replace(',', '.'));
}

/* A number far too big for the unit was most likely typed in dong. Returns the number in the unit, or 0 when it looks right. */
export function likelyMeant(value, unit) {
  if (unit === 'tỷ' && value >= 1000) return value >= 1e6 ? value / 1e9 : value / 1000;
  if (unit === 'triệu' && value >= 1000) return value / 1e6 >= 0.1 ? value / 1e6 : value / 1000;
  return 0;
}
