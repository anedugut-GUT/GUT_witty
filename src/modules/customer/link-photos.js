/* Real photos of a home on a customer's own link. A picture tag cannot carry the code of the link without writing it into an address,
   and addresses end up in logs. So each photo is asked for like everything else and then shown from memory. */
import { CUSTOMER_API } from '../../shared/config.js';

const shown = new Map(); // "id size" -> address in memory, or '' while it is on its way
const WAITING_AT_ONCE = 3;
const WAIT_WHEN_BUSY = 20_000;
let running = 0;
const queue = [];

const keyOf = (id, size) => `${id} ${size}`;

async function fetchPhoto(code, id, size) {
  const response = await fetch(`${CUSTOMER_API}/customer/photo`, { method: 'POST', body: JSON.stringify({ code, id, size }) });
  if (response.status === 429) return null; // too many at once from this network
  if (!response.ok) throw new Error(`photo ${response.status}`);
  return URL.createObjectURL(await response.blob());
}

/** Fills every picture on the page that waits for this photo. The screen may have been drawn again since. */
function fill(root, id, size, address) {
  for (const image of root.querySelectorAll(`img[data-photo="${id}"][data-size="${size}"]`)) {
    if (address) image.src = address;
    image.closest('figure')?.classList.toggle('no-photo', !address);
  }
}

async function next(root, code) {
  if (running >= WAITING_AT_ONCE || !queue.length) return;
  const { id, size } = queue.shift();
  running++;
  let address = '';
  try {
    address = await fetchPhoto(code, id, size);
    if (address === null) {
      queue.unshift({ id, size });
      setTimeout(() => {
        running--;
        next(root, code);
      }, WAIT_WHEN_BUSY);
      return;
    }
    shown.set(keyOf(id, size), address);
  } catch {
    shown.delete(keyOf(id, size)); // asked for again when the screen is drawn next time
  }
  running--;
  fill(root, id, size, address);
  next(root, code);
}

/** Call after a screen was drawn: asks for the photos on it that are not here yet. */
export function loadPhotos(root, code) {
  for (const { dataset } of root.querySelectorAll('img[data-photo]:not([src])')) {
    const key = keyOf(dataset.photo, dataset.size);
    if (shown.has(key)) continue;
    shown.set(key, '');
    queue.push({ id: dataset.photo, size: dataset.size });
    next(root, code);
  }
}

/** The address of a photo in memory, or an empty text while it is not here yet. */
export const photoAddress = (id, size) => shown.get(keyOf(id, size)) ?? '';

/** size: "small" for lists, "full" for the gallery. */
export function linkPhoto(id, size, description) {
  const address = shown.get(keyOf(id, size));
  return `<img ${address ? `src="${address}"` : ''} data-photo="${id}" data-size="${size}" alt="${description}">`;
}
