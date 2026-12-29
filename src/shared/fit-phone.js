/* On a computer the screens stand in a phone twice as high as it is wide. On a low window the whole phone gets
   smaller instead of shorter, so nothing is cut off. The first page has a wide shape of its own there. */
const PHONE = { width: 400, height: 800 };
const WIDE = { width: 960, height: 600 };
const EDGE = 30;
const LARGEST = 1.2;

const scaleOf = ({ width, height }) => Math.min(LARGEST, (innerHeight - EDGE) / height, (innerWidth - EDGE) / width).toFixed(3);

export function fitPhone() {
  const fit = () => {
    document.documentElement.style.setProperty('--phone-scale', scaleOf(PHONE));
    document.documentElement.style.setProperty('--wide-scale', scaleOf(WIDE));
  };
  addEventListener('resize', fit);
  fit();
}
