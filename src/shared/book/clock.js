/* Sample dates are written as if today were 21/12/2026. They all move so that they match the real today. */
var TODAY = (function () {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  })(),
  SAMPLE_SHIFT = Math.round((TODAY - new Date(2026, 11, 21)) / 864e5);

function sampleDate(d, m) {
  return new Date(2026, m - 1, d + SAMPLE_SHIFT);
}

/* First day of this month (0), of last month (1), and so on */
function monthStart(monthsBack) {
  return new Date(TODAY.getFullYear(), TODAY.getMonth() - (monthsBack || 0), 1);
}

var PERIODS = {
  day: ['Hôm nay', TODAY, 1],
  week: ['7 ngày qua', new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - 6), 1],
  // The owner said about 3 homes a month (24/12/2026).
  month: ['Tháng này', monthStart(0), 3],
};
export { sampleDate, PERIODS, TODAY, monthStart };
