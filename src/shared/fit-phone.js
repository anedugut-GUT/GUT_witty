/* On a computer the screens stand in a phone. It always keeps the slim shape of a real one: on a low window
   the whole phone gets smaller instead of shorter, so nothing is cut off and it never looks wide. */
const HEIGHT = 870;
const EDGE = 30;
const LARGEST = 1.15;

export function fitPhone() {
  const fit = () => {
    const scale = Math.min(LARGEST, (innerHeight - EDGE) / HEIGHT);
    document.documentElement.style.setProperty('--phone-scale', scale.toFixed(3));
  };
  addEventListener('resize', fit);
  fit();
}
