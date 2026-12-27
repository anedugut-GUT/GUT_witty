import { beforeEach, expect, test, vi } from 'vitest';
import { sendNextPhoto, showPhotos, waitingPhotos } from '../src/modules/shell/home-photos.js';
import { sharedBook } from '../src/shared/book/index.js';

const home = sharedBook.HOMES[0];
const taken = (id) => ({ id, url: `blob:${id}`, data: { full: 'full', small: 'small' } });
const tools = (answer) => ({
  send: vi.fn(async () => answer),
  isHomeSaved: () => true,
  isTurnedAway: (given) => !!given.signIn,
  onSent: vi.fn(),
  onRefused: vi.fn(),
  onWaiting: vi.fn(),
});

beforeEach(() => {
  vi.useFakeTimers({ now: Date.now() + 60_000 });
  home.photos = [];
});

test('drawings stand in until there is a real photo', () => {
  showPhotos(home, [], 4);
  expect(home.photos.map((photo) => photo.url)).toEqual(['', '', '', '']);
  showPhotos(home, ['one'], 4);
  expect(home.photos).toHaveLength(1);
  expect(home.photos[0].smallUrl).toContain('/photos/one?size=small');
});

test('a photo that is still waiting stays on screen when the book is read again', () => {
  home.photos = [taken('new')];
  showPhotos(home, ['saved'], 1);
  expect(home.photos.map((photo) => photo.id)).toEqual(['saved', 'new']);
  expect(waitingPhotos()).toHaveLength(1);
});

test('a sent photo is not sent twice, and a home that is not in the book yet waits', async () => {
  home.photos = [taken('one')];
  const notYet = { ...tools({ ok: true }), isHomeSaved: () => false };
  await sendNextPhoto(notYet);
  expect(notYet.send).not.toHaveBeenCalled();
  const working = tools({ ok: true });
  await sendNextPhoto(working);
  await sendNextPhoto(working);
  expect(working.send).toHaveBeenCalledTimes(1);
  expect(working.onSent).toHaveBeenCalledWith(home, home.photos[0]);
});

test('no signal, a busy server, an ended sign-in or a full store keep the photo, only an unreadable one is dropped', async () => {
  for (const answer of [null, { ok: false, status: 503 }, { ok: false, signIn: 'needed' }]) {
    vi.advanceTimersByTime(6000);
    home.photos = [taken('one')];
    const failing = tools(answer);
    if (!answer) failing.send = vi.fn(async () => Promise.reject(new Error('no signal')));
    await sendNextPhoto(failing);
    expect(failing.send).toHaveBeenCalledTimes(1);
    expect(waitingPhotos()).toHaveLength(1);
  }
  vi.advanceTimersByTime(6000);
  home.photos = [taken('one')];
  const full = tools({ ok: false, status: 409, error: 'Full' });
  for (let time = 0; time < 3; time++) {
    await sendNextPhoto(full);
    vi.advanceTimersByTime(61_000);
  }
  expect(full.send).toHaveBeenCalledTimes(3);
  expect(full.onRefused).toHaveBeenCalledTimes(1);
  expect(waitingPhotos()).toHaveLength(1);
  const unreadable = tools({ ok: false, status: 400, error: 'Unreadable' });
  await sendNextPhoto(unreadable);
  expect(unreadable.onRefused).toHaveBeenCalledWith('Unreadable');
  expect(home.photos).toEqual([]);
});
