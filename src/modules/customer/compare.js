/* Two homes side by side. Only what the book really holds, and only plain differences: nobody is told which home is better. */
import { monthlyPayment } from './rules.js';

const PAPERS_DONE = (papers) => (papers ? `${papers.filter(({ state }) => state === 'done').length} trên ${papers.length} đã kiểm` : '');

/** Rows of { id, name, mine, other, better } where better is 'mine', 'other' or ''. money turns a price into words. */
export function compareHomes({ mine, other, loan, isRental, money }) {
  const number = (value) => (Number(value) > 0 ? Number(value) : null);
  const row = (id, name, read, { less = false, show = (value) => value } = {}) => {
    const values = [read(mine), read(other)];
    const [a, b] = values.map(number);
    const better = a && b && a !== b ? ((less ? a < b : a > b) ? 'mine' : 'other') : '';
    return { id, name, mine: values[0] ? show(values[0]) : '', other: values[1] ? show(values[1]) : '', better };
  };
  const words = (id, name, read) => ({ id, name, mine: read(mine) || '', other: read(other) || '', better: '' });
  const perMonth = ({ price }) =>
    price && loan ? Math.round(monthlyPayment(Math.max(0, price - loan.own), loan.years, loan.rate) * 10) / 10 : 0;
  return [
    row('price', isRental ? 'Tiền thuê một tháng' : 'Giá', ({ price }) => price, { less: true, show: money }),
    !isRental && row('monthly', 'Vay thì mỗi tháng trả khoảng', perMonth, { less: true, show: money }),
    row('area', 'Diện tích', ({ area }) => area, { show: (value) => `${value} m²` }),
    !isRental &&
      row('perSquareMetre', 'Giá một m²', ({ price, area }) => (price && area ? Math.round(price / area) : 0), { less: true, show: money }),
    row('rooms', 'Phòng', ({ rooms }) => rooms),
    row('toilet', 'Nhà vệ sinh', ({ toilet }) => toilet),
    words('direction', 'Hướng nhà', ({ direction }) => direction),
    words('frontage', 'Đường vào', ({ frontage }) => frontage),
    words('furniture', 'Nội thất', ({ furniture }) => furniture),
    words('papers', 'Giấy tờ', ({ papers }) => PAPERS_DONE(papers)),
  ].filter((line) => line && (line.mine || line.other));
}
