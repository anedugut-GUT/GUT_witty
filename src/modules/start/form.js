/* The questions someone answers to leave their number, and the checks before sending. The server checks everything again. */
import { readHomeCode } from '../../shared/home-code.js';

export const WISHES = {
  buy: {
    title: 'Mua nhà',
    detail: 'Nhà đất có sổ hồng',
    photo: 'house',
    budgets: { low: 'Dưới 3 tỷ', middle: '3 tới 5 tỷ', high: 'Trên 5 tỷ' },
  },
  rent: {
    title: 'Thuê nhà',
    detail: 'Căn hộ hoặc nhà nguyên căn',
    photo: 'living',
    budgets: { low: 'Dưới 7 triệu', middle: '7 tới 15 triệu', high: 'Trên 15 triệu' },
  },
  homestay: { title: 'Nhờ quản lý homestay', detail: 'Tôi có nhà muốn cho khách ở', photo: 'garden-house', budgets: null },
};
const WISH_OF_LINE = { MB: 'buy', CT: 'rent', HS: 'homestay' };

/** "#home=MB-01", the address on the picture of a home, gives the home and the wish that goes with it. Anything else gives null. */
export function readAskedHome(hash) {
  const homeId = hash.startsWith('#home=') ? readHomeCode(hash.slice('#home='.length)) : '';
  return homeId ? { homeId, wish: WISH_OF_LINE[homeId.slice(0, 2)] } : null;
}

/** The screen for the part of the address after #: { name, wish, homeId }. Anything unknown is the hello. */
export function readScreen(hash) {
  const asked = readAskedHome(hash.replace(/^#time=/, '#home='));
  if (asked?.wish === 'homestay' || hash === '#homestay') return { name: 'ask', wish: 'homestay' };
  if (asked) return { name: hash.startsWith('#time=') ? 'time' : 'home', ...asked };
  if (['#done', '#mine'].includes(hash)) return { name: hash.slice(1), wish: '' };
  const [, isAsking, wish] = /^#(ask-)?(buy|rent)$/.exec(hash) ?? [];
  return wish ? { name: isAsking ? 'ask' : 'list', wish } : { name: 'hello', wish: '' };
}

export const CHANNELS = { Zalo: 'Nhắn Zalo', Gọi: 'Gọi điện' };

/** "0912345678" is easier to check with the eye as "0912 345 678". */
export const showPhone = (text) =>
  text
    .replace(/\D/g, '')
    .replace(/^84(?=\d{9}$)/, '0')
    .replace(/^(\d{4})(\d{3})(\d+)$/, '$1 $2 $3');

const isPhone = (text) => /^0[35789]\d{8}$/.test(showPhone(text).replaceAll(' ', ''));

/** { field: what is wrong }, in the order of the page. Empty when everything can be sent. */
export function findProblems({ wish, name, phone, channel, isAgreed }) {
  const problems = {};
  if (!wish) problems.wish = 'Chọn một việc bạn cần';
  if (!name.trim()) problems.name = 'Ghi tên để công ty biết cách gọi bạn';
  if (!isPhone(phone)) problems.phone = 'Số di động có 10 chữ số, ví dụ 0912 345 678';
  if (!channel) problems.channel = 'Chọn một cách liên lạc';
  if (!isAgreed) problems.isAgreed = 'Bạn cần đồng ý thì công ty mới được giữ số';
  return problems;
}
