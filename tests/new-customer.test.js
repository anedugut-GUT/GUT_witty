import { expect, test } from 'vitest';
import { standInPictures } from '../src/shared/book/stand-in-photos.js';
import { readScreen } from '../src/modules/start/form.js';
import { findHomes, groupByDay, listChoices, picturesOf } from '../src/modules/start/homes.js';
import { SAMPLE_HOMES } from '../src/modules/start/sample-homes.js';
import {
  drawAsk,
  drawDone,
  drawGone,
  drawHello,
  drawHome,
  drawList,
  drawMine,
  drawTime,
  momentText,
} from '../src/modules/start/screens.js';

const [small, , flat] = SAMPLE_HOMES;
const noFilter = { area: '', budget: '', rooms: '' };
const count = (text, pattern) => (text.match(pattern) ?? []).length;
const idsOf = (homes) => homes.map(({ id }) => id);
const newState = (fields) => ({
  time: '',
  name: '',
  phone: '',
  channel: '',
  isAgreed: false,
  isTrial: false,
  isSending: false,
  budget: '',
  failure: '',
  problems: {},
  ...fields,
});
const listOf = (homes, wish = homes[0].wish) => drawList({ homes, wish, filter: noFilter });
const pageOf = (home) => drawHome({ homes: SAMPLE_HOMES, isSaved: false, home, own: 1000, reply: '' });
const allScreensOf = (home) => [listOf([home]), pageOf(home), drawTime(newState(), home)];

test('the choices above the list are only what is on offer for this wish', () => {
  const choices = listChoices(SAMPLE_HOMES, 'buy');
  expect(choices.area).toEqual([
    ['Hải Châu', 'Hải Châu'],
    ['Thanh Khê', 'Thanh Khê'],
  ]);
  expect(choices.rooms).toEqual([
    ['2', 'Từ 2 phòng'],
    ['4', 'Từ 4 phòng'],
  ]);
  expect(choices.budget.map(([value]) => value)).toEqual(['low', 'middle', 'high']);
  expect(listChoices([{ ...small, district: '', rooms: null }], 'buy')).toMatchObject({ area: [], rooms: [] });
});

test('homes are found by wish, area, price and the fewest rooms', () => {
  expect(idsOf(findHomes(SAMPLE_HOMES, 'buy', noFilter))).toEqual(['MB-01', 'MB-02']);
  expect(idsOf(findHomes(SAMPLE_HOMES, 'rent', noFilter))).toEqual(['CT-01']);
  expect(idsOf(findHomes(SAMPLE_HOMES, 'buy', { ...noFilter, area: 'Hải Châu' }))).toEqual(['MB-02']);
  expect(idsOf(findHomes(SAMPLE_HOMES, 'buy', { ...noFilter, rooms: '3' }))).toEqual(['MB-02']);
  expect(idsOf(findHomes(SAMPLE_HOMES, 'rent', { ...noFilter, budget: 'middle' }))).toEqual(['CT-01']);
});

test('3000 and 5000 million both belong to the middle price range only', () => {
  const rangesOf = (price) =>
    ['low', 'middle', 'high'].filter((budget) => findHomes([{ ...small, price }], 'buy', { ...noFilter, budget }).length);
  expect(rangesOf(2999.9)).toEqual(['low']);
  expect(rangesOf(3000)).toEqual(['middle']);
  expect(rangesOf(5000)).toEqual(['middle']);
  expect(rangesOf(5000.1)).toEqual(['high']);
});

test('free times are grouped by day in the order they came', () => {
  expect(groupByDay(small.freeTimes)).toEqual([
    ['2030-01-05', ['2030-01-05T09:00', '2030-01-05T15:00']],
    ['2030-01-06', ['2030-01-06T10:30']],
  ]);
  expect(groupByDay([])).toEqual([]);
});

test('real photos are used when a home has them', () => {
  const pictures = picturesOf({ ...small, photos: ['a b', 'c'] }, 'full');
  expect(pictures.map(({ name, credit }) => [name, credit])).toEqual([
    ['Ảnh 1', ''],
    ['Ảnh 2', ''],
  ]);
  expect(pictures[0].address).toMatch(/\/homes\/photos\/a%20b\?size=full$/);
  const page = pageOf({ ...small, photos: ['a'] });
  expect(page).not.toContain('Ảnh minh họa');
  expect(listOf([{ ...small, photos: ['a'] }])).not.toContain('Ảnh minh họa');
});

test('borrowed pictures say they are only for show and name the author', () => {
  const pictures = picturesOf(small, 'small');
  expect(pictures).toHaveLength(4);
  for (const { address, credit } of pictures) expect([Boolean(address), Boolean(credit)]).toEqual([true, true]);
  expect(listOf([small])).toContain('Ảnh minh họa');
  const page = pageOf(small);
  expect(page).toContain('Ảnh minh họa, chưa phải căn này');
  for (const { credit } of pictures) expect(page).toContain(`>${credit}</a>`);
  expect(pictures.some(({ credit }) => credit.endsWith(', Flickr, CC BY 2.0'))).toBe(true);
});

test('the part of the address after # chooses the screen', () => {
  expect(readScreen('#buy')).toEqual({ name: 'list', wish: 'buy' });
  expect(readScreen('#rent')).toEqual({ name: 'list', wish: 'rent' });
  expect(readScreen('#home=MB-01')).toEqual({ name: 'home', wish: 'buy', homeId: 'MB-01' });
  expect(readScreen('#time=CT-02')).toEqual({ name: 'time', wish: 'rent', homeId: 'CT-02' });
  expect(readScreen('#ask-buy')).toEqual({ name: 'ask', wish: 'buy' });
  expect(readScreen('#homestay')).toEqual({ name: 'ask', wish: 'homestay' });
  expect(readScreen('#home=HS-01')).toEqual({ name: 'ask', wish: 'homestay' });
  expect(readScreen('#done')).toEqual({ name: 'done', wish: '' });
  for (const hash of ['', '#', '#junk', '#home=<img>', '#time=<img>', '#ask-homestay', '#buy<img>'])
    expect(readScreen(hash), hash).toEqual({ name: 'hello', wish: '' });
});

for (const [kind, empty] of [
  ['empty', ''],
  ['null', null],
])
  for (const home of [small, flat])
    test(`a ${home.wish} home with ${kind} details is drawn without leftover words`, () => {
      const bare = {
        ...home,
        district: empty,
        rooms: empty,
        area: empty,
        frontage: empty,
        freeTimes: [],
        leaseTerm: empty,
        costs:
          home.wish === 'rent'
            ? { rent: 12, depositMonths: empty, deposit: empty, moveInTotal: empty, others: [], monthlyTotal: empty, notCounted: [] }
            : home.costs,
      };
      for (const screen of allScreensOf(bare)) expect(screen).not.toMatch(/undefined|null|NaN/);
    });

test('a name with quotes and signs stays text', () => {
  const home = { ...small, name: 'A" onmouseover="x & b' };
  const screens = [...allScreensOf(home), drawDone({ sent: { home, time: '', phone: '0900012345', channel: 'Zalo', wish: 'buy' } })];
  for (const screen of screens) {
    expect(screen).toContain('A&quot; onmouseover=&quot;x &amp; b');
    expect(screen).not.toContain('onmouseover="');
  }
});

test('each screen has one main button', () => {
  const sent = { home: small, time: small.freeTimes[0], phone: '0900012345', channel: 'Gọi', wish: 'buy' };
  const screens = {
    hello: drawHello(),
    home: pageOf(small),
    time: drawTime(newState(), small),
    ask: drawAsk(newState(), 'buy'),
    homestay: drawAsk(newState(), 'homestay'),
    gone: drawGone('buy'),
  };
  for (const [name, screen] of Object.entries(screens)) expect(count(screen, /class="main-button"/g), name).toBe(1);
  // The list and the last screen only move on, so they have no main button.
  expect(count(listOf(SAMPLE_HOMES, 'buy'), /class="main-button"/g)).toBe(0);
  expect(count(drawDone({ sent }), /class="main-button"/g)).toBe(0);
  expect(drawDone({ sent })).toContain(momentText(sent.time));
});

test('a home without free times still offers the other time button', () => {
  const screen = drawTime(newState(), { ...small, freeTimes: [] });
  expect(screen).toContain('Căn này chưa mở giờ nào.');
  expect(screen).toContain('data-value="other"');
});

test('a problem shows next to its field on the time screen', () => {
  const problems = { time: 'Sai giờ', name: 'Sai tên', phone: 'Sai số', channel: 'Sai cách', isAgreed: 'Chưa đồng ý' };
  const screen = drawTime(newState({ problems }), small);
  expect(screen).toMatch(
    /data-value="other"[^]*?<\/div><p class="problem" id="time-problem"[^>]*>(?:(?!<\/p>)[^])*Sai giờ<\/p><\/section>/,
  );
  for (const field of ['name', 'phone'])
    expect(screen).toMatch(
      new RegExp(`<input id="${field}"[^>]*aria-describedby="${field}-problem"[^>]*><p class="problem" id="${field}-problem"`),
    );
  expect(screen).toMatch(/id="channel-call"[^]*?<\/div><p class="problem" id="channel-problem"/);
  expect(screen).toMatch(/id="isAgreed"[^]*?<\/label><p class="problem" id="isAgreed-problem"/);
});

test('the homes of somebody new say how far each one is, and lend people to look as only when there are some', () => {
  const [first, second] = SAMPLE_HOMES;
  const mine = [
    { id: first.id, time: '2030-01-05T09:00', isSent: true },
    { id: second.id, time: '', isSent: false },
    { id: 'MB-99', time: '', isSent: false },
  ];
  const screen = drawMine({ homes: SAMPLE_HOMES, mine, people: [] });
  expect(screen).toContain('Chờ sale chốt 9:00, Thứ Bảy 05/01');
  expect(screen).toContain('Đã lưu');
  expect(screen).not.toMatch(/MB-99|undefined|data-person/);
  expect(drawMine({ homes: [], mine: [], people: [] })).toContain('Chưa có căn nào');
  const people = [{ id: 'paid', text: 'Người đã đặt cọc', name: '<b>', price: '3 tỷ', picture: 'x" onerror="y' }];
  const lent = drawMine({ homes: [], mine: [], people });
  expect(lent).toContain('data-person="paid"');
  expect(lent).not.toMatch(/<b><\/span>|" onerror="/);
});

test('a home somebody asked about stays on their list after it left the offer, and a passed time is not promised', () => {
  const [first] = SAMPLE_HOMES;
  const screen = drawMine({
    homes: SAMPLE_HOMES,
    mine: [
      { id: 'MB-99', time: '', isSent: true },
      { id: first.id, time: '2020-01-01T09:00', isSent: true },
    ],
    people: [],
  });
  expect(screen).toContain('Căn này không còn chào');
  expect(screen).toContain('Chờ sale gọi');
  expect(screen).not.toContain('Chờ sale chốt');
});

test('no two homes of one list share the picture of the front', () => {
  const fronts = (ids) => ids.map((id) => standInPictures({ id, rooms: 3 })[0].address);
  const toBuy = ['MB-01', 'MB-08', 'MB-11', 'MB-21', 'MB-22', 'MB-23', 'MB-24', 'MB-25', 'MB-26', 'MB-27', 'MB-28'];
  const toRent = ['CT-02', 'CT-23', 'CT-24', 'CT-25', 'CT-26'];
  for (const ids of [toBuy, toRent]) expect(new Set(fronts(ids)).size).toBe(ids.length);
});
