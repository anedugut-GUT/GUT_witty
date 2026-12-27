/* Reads the moments and days the server sends, such as 2027-01-02T09:30. They are already Vietnam time, so nothing is converted. */
const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

export const dayOf = (moment) => moment.slice(0, 10);
export const formatDate = (moment) => `${moment.slice(8, 10)}/${moment.slice(5, 7)}`;
export const formatWeekday = (moment) => WEEKDAYS[new Date(`${dayOf(moment)}T00:00Z`).getUTCDay()];
export const formatTime = (moment) => moment.slice(11, 16).replace(/^0/, '');
/** "Thứ Bảy, 9:30" */
export const formatMoment = (moment) => `${formatWeekday(moment)}, ${formatTime(moment)}`;
/** "Hôm nay", "Ngày mai" or "Còn 5 ngày", or nothing for a day that has passed. */
export function daysAhead(moment, now) {
  const days = Math.round((Date.parse(`${dayOf(moment)}T00:00Z`) - Date.parse(`${dayOf(now)}T00:00Z`)) / 864e5);
  if (days < 0) return '';
  return ['Hôm nay', 'Ngày mai'][days] ?? `Còn ${days} ngày`;
}

export const addDays = (day, count) => new Date(Date.parse(`${day}T00:00Z`) + count * 864e5).toISOString().slice(0, 10);
