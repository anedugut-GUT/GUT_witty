/* A small picture of the home from above, with the sun going round it. The slider moves only this picture. */
import { FACINGS, hourText, shinesOn, sunAnswer, sunAt } from '../../shared/widgets/sun.js';
import { chips } from './parts.js';

const CENTRE = 130;
const RING = 104;
const HALF = 40;
const seasons = (today) => ({
  now: ['Bây giờ', today],
  june: ['Tháng 6', `${today.slice(0, 4)}-06-21`],
  december: ['Tháng 12', `${today.slice(0, 4)}-12-21`],
});
const SIDES = [
  [0, 'M90 90H170'],
  [90, 'M170 90V170'],
  [180, 'M90 170H170'],
  [270, 'M90 90V170'],
];

export const hasSunView = (home) => Object.hasOwn(FACINGS, home?.direction ?? '');

/** The front of the home always looks down in the picture, so everyone finds it. The compass turns instead. */
function picture(day, hour, facing) {
  const sun = sunAt(day, hour);
  const turned = (azimuth) => (azimuth - facing + 180 + 360) % 360;
  const spot = (azimuth, distance) => {
    const angle = (turned(azimuth) - 90) * (Math.PI / 180);
    return [CENTRE + Math.cos(angle) * distance, CENTRE + Math.sin(angle) * distance].map((value) => Math.round(value * 10) / 10);
  };
  const isUp = sun.height > 0;
  const [x, y] = spot(sun.azimuth, RING * (1 - Math.max(0, sun.height) / 200));
  const walls = SIDES.map(([side, path]) => {
    const looksAt = (side + facing + 180) % 360;
    return `<path d="${path}" stroke="${isUp && shinesOn(sun, looksAt) ? '#f2a900' : '#8f9bb0'}" stroke-width="${isUp && shinesOn(sun, looksAt) ? 11 : 6}" stroke-linecap="round"/>`;
  }).join('');
  const letters = ['B', 'Đ', 'N', 'T']
    .map((letter, index) => {
      const azimuth = index * 90;
      const [left, top] = spot(azimuth, RING + 17);
      return `<text x="${left}" y="${top}" text-anchor="middle" dominant-baseline="central" font-size="17" font-weight="700" fill="#575c66">${letter}</text>`;
    })
    .join('');
  const isFrontLit = shinesOn(sun, facing);
  const words = isUp ? (isFrontLit ? 'Nắng đang chiếu vào mặt tiền' : 'Mặt tiền đang râm') : 'Trời chưa có nắng';
  return `<svg viewBox="-6 -6 272 272" role="img" aria-label="${hourText(hour)}. ${words}"><circle cx="${CENTRE}" cy="${CENTRE}" r="${RING}" fill="${isUp ? '#e9f2fd' : '#dfe3ea'}" stroke="#c9d8f3"/>${letters}
  ${isUp ? `<path d="M${x} ${y}L${CENTRE} ${CENTRE}" stroke="#f2a900" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>` : ''}
  <rect x="${CENTRE - HALF}" y="${CENTRE - HALF}" width="${HALF * 2}" height="${HALF * 2}" rx="5" fill="#fff"/>${walls}
  <path d="M121 170v-15h18v15" fill="#0b57d0"/><text x="${CENTRE}" y="194" text-anchor="middle" font-size="15" font-weight="700" fill="#1c2027">Mặt tiền</text>
  ${isUp ? `<circle cx="${x}" cy="${y}" r="15" fill="#f2a900" stroke="#fff" stroke-width="3"/>` : ''}</svg><p class="sun-words"><b>${hourText(hour)}</b> ${words}</p>`;
}

export function sunBody(state, view) {
  const { direction } = view.home;
  const all = seasons(view.today);
  const day = all[state.sunSeason][1];
  const [answer, detail] = sunAnswer(day, direction);
  return `<p class="sun-answer">${answer}</p><p>${detail}</p><div class="seasons">${chips(Object.entries(all).map(([season, [text]]) => ({ id: `sun-${season}`, text, isChosen: season === state.sunSeason, data: `data-season="${season}"` })))}</div>
  <div id="sun-picture" data-day="${day}" data-facing="${FACINGS[direction]}">${picture(day, state.sunHour, FACINGS[direction])}</div>
  <label for="sun-hour">Kéo để đổi giờ trong ngày</label><input type="range" id="sun-hour" min="5.5" max="18.5" step="0.5" value="${state.sunHour}">
  <p class="soft">Nhà hướng ${direction}. Tính cho Đà Nẵng, chưa tính nhà bên cạnh và cây che.</p>`;
}

/** Returns true when the slider of the sun was moved. */
export function moveSun({ target }, state) {
  if (target.id !== 'sun-hour') return false;
  state.sunHour = +target.value;
  const box = document.getElementById('sun-picture');
  box.innerHTML = picture(box.dataset.day, state.sunHour, +box.dataset.facing);
  return true;
}
