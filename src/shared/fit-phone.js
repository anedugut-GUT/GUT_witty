/* On a computer the screens stand in a phone twice as high as it is wide. On a low window the whole phone gets
   smaller instead of shorter, so nothing is cut off. */
const PHONE = { width: 400, height: 800 };
const EDGE = 30;
const LARGEST = 1.2;

const scaleOf = ({ width, height }) => Math.min(LARGEST, (innerHeight - EDGE) / height, (innerWidth - EDGE) / width).toFixed(3);

export function fitPhone() {
  const fit = () => document.documentElement.style.setProperty('--phone-scale', scaleOf(PHONE));
  addEventListener('resize', fit);
  fit();
}
