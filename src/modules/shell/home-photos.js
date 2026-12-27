/* Photos of homes travel on their own, one at a time, next to the rows of the book.
   A photo that could not be sent yet keeps its `data` and is tried again until the server has it. */
import { sharedBook as book } from '../../shared/book/index.js';
import { API } from '../../shared/config.js';

const photoFrom = (id) => ({ id, url: `${API}/photos/${id}`, smallUrl: `${API}/photos/${id}?size=small` });

/** Sets the photos of a home: the saved ones, then those still waiting to be sent. Without any, photos from the internet take their place. */
export function showPhotos(home, savedIds = [], count = 0) {
  const known = Object.fromEntries((home.photos || []).filter((photo) => photo.id).map((photo) => [photo.id, photo]));
  const waiting = Object.values(known).filter((photo) => photo.data && !savedIds.includes(photo.id));
  const real = [...savedIds.map((id) => known[id] || photoFrom(id)), ...waiting];
  if (real.length) home.photos = real;
  else if (!home.photos || home.photos.length !== count || Object.keys(known).length)
    home.photos = Array.from({ length: count }, () => ({ url: '' }));
}

export const waitingPhotos = () =>
  book.HOMES.flatMap((home) => home.photos.filter((photo) => photo.data).map((photo) => ({ home, photo })));

const UNREADABLE = [400, 413]; // the picture itself is no good, sending it again cannot help
let isSending = false;
let retryAt = 0;

/** tools: { send(path, body), isHomeSaved(id), onSent(home, photo), onRefused(message), onWaiting(count), isTurnedAway(answer) } */
export async function sendNextPhoto(tools) {
  if (isSending || Date.now() < retryAt) return;
  const next = waitingPhotos().find(({ home, photo }) => tools.isHomeSaved(home.id) && !(photo.waitUntil > Date.now()));
  if (!next) return;
  const { home, photo } = next;
  isSending = true;
  tools.onWaiting(waitingPhotos().length);
  try {
    const answer = await tools.send('/photos', { id: photo.id, homeId: home.id, ...photo.data });
    if (answer.ok) {
      delete photo.data;
      tools.onSent(home, photo);
    } else if (tools.isTurnedAway(answer) || answer.status === 429 || answer.status >= 500) retryAt = Date.now() + 5000;
    else if (UNREADABLE.includes(answer.status)) {
      home.photos = home.photos.filter((other) => other !== photo);
      tools.onRefused(answer.error);
    } else {
      // Too many photos, a full store, or a home that changed hands. The photo is fine, so it stays on this phone.
      if (!photo.waitUntil) tools.onRefused(answer.error);
      photo.waitUntil = Date.now() + 60_000;
    }
  } catch (error) {
    console.warn(error);
    retryAt = Date.now() + 5000;
    tools.onWaiting(waitingPhotos().length, true);
  } finally {
    isSending = false;
  }
}
