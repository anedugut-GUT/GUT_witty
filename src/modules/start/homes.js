/* The homes on offer, from the server. Money is in million dong. What the server does not send is never guessed here. */
import { CUSTOMER_API } from '../../shared/config.js';
import { standInPhoto } from '../../shared/book/stand-in-photos.js';

const WAIT_MILLISECONDS = 20_000;
const STAND_IN_PLACES = ['Mặt tiền', 'Phòng khách', 'Phòng ngủ', 'Nhà vệ sinh'];

export async function callServer(path, body) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), WAIT_MILLISECONDS);
  try {
    const response = await fetch(`${CUSTOMER_API}${path}`, {
      signal: stop.signal,
      ...(body && { method: 'POST', body: JSON.stringify(body) }),
    });
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Every home on offer. Without a server, on a developer's own machine, a few made-up ones. */
export async function loadHomes() {
  if (!CUSTOMER_API) return (await import('./sample-homes.js')).SAMPLE_HOMES;
  const answer = await callServer('/homes');
  if (!answer.ok) throw new Error(answer.error);
  return answer.homes;
}

/** The pictures of a home: { address, name, credit }. Until the agent took real ones, the same borrowed pictures the agent sees. */
export function picturesOf(home, size) {
  if (home.photos.length)
    return home.photos.map((id, index) => ({
      address: `${CUSTOMER_API}/homes/photos/${encodeURIComponent(id)}?size=${size}`,
      name: `Ảnh ${index + 1}`,
      credit: '',
    }));
  const place = { id: home.id, line: home.id.slice(0, 2), rooms: home.rooms };
  return STAND_IN_PLACES.map((name, index) => {
    const { url, author, page } = standInPhoto(place, index);
    return { address: url, name, credit: author ? `${author}, Flickr, CC BY 2.0` : 'Pexels', page };
  });
}

/* A price range is [words, isInside]. */
const PRICES = {
  buy: {
    low: ['Dưới 3 tỷ', (price) => price < 3000],
    middle: ['3 tới 5 tỷ', (price) => price >= 3000 && price <= 5000],
    high: ['Trên 5 tỷ', (price) => price > 5000],
  },
  rent: {
    low: ['Dưới 7 triệu', (price) => price < 7],
    middle: ['7 tới 15 triệu', (price) => price >= 7 && price <= 15],
    high: ['Trên 15 triệu', (price) => price > 15],
  },
};
/** What can be picked above the list: { area, budget, rooms }, each a list of [value, words]. Only what really is on offer. */
export function listChoices(homes, wish) {
  const mine = homes.filter((home) => home.wish === wish);
  const areas = [...new Set(mine.map(({ district }) => district).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  const rooms = [...new Set(mine.map((home) => +home.rooms).filter(Boolean))].sort((a, b) => a - b);
  return {
    area: areas.map((area) => [area, area]),
    budget: Object.entries(PRICES[wish]).map(([value, [text]]) => [value, text]),
    rooms: rooms.map((count) => [String(count), `Từ ${count} phòng`]),
  };
}

export const findHomes = (homes, wish, { area, budget, rooms }) =>
  homes.filter(
    (home) =>
      home.wish === wish &&
      (!area || home.district === area) &&
      (!budget || PRICES[wish][budget][1](home.price)) &&
      (!rooms || +home.rooms >= +rooms),
  );

/** Free times by day: [["2027-01-02", ["2027-01-02T09:30"]]]. */
export function groupByDay(times) {
  const days = new Map();
  for (const moment of times) days.set(moment.slice(0, 10), [...(days.get(moment.slice(0, 10)) ?? []), moment]);
  return [...days];
}
