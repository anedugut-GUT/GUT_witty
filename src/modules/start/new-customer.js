/* What someone new sees: the homes, their own homes, and what they can afford, with one bar at the bottom. */
import '../customer/look.css';
import { icon } from '../customer/icons.js';

const SCREENS = [
  ['/start', 'home', 'Tìm nhà'],
  ['/start#mine', 'heart', 'Nhà của tôi'],
  ['/afford', 'bank', 'Tính tầm giá'],
];

export const bottomBar = (current) =>
  `<nav>${SCREENS.map(([address, name, text]) => `<a href="${address}" ${address === current ? 'aria-current="page"' : ''}>${icon(name, 27)}${text}</a>`).join('')}</nav>`;
