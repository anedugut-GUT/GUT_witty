/* What someone new sees: two screens in the same phone as every other customer, with one bar at the bottom. */
import './start.css';
import { fitPhone } from '../../shared/fit-phone.js';
import { icon } from '../customer/icons.js';

const SCREENS = [
  ['/start', 'home', 'Tìm nhà'],
  ['/afford', 'bank', 'Tính tầm giá'],
];

export const bottomBar = (current) =>
  `<nav>${SCREENS.map(([address, name, text]) => `<a href="${address}" ${address === current ? 'aria-current="page"' : ''}>${icon(name, 27)}${text}</a>`).join('')}</nav>`;

fitPhone();
