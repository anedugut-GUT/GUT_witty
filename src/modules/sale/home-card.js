/* The same picture of a home a customer can make, for the agent to send around. */
import { cardTitle, drawHomeCard, sendHomeCard } from '../../shared/widgets/home-card.js';
import { readHomeCode } from '../../shared/home-code.js';
import housePhoto from '../customer/photos/house.jpg';
import roomPhoto from '../customer/photos/living.jpg';
import { isFloorPrice } from './match-homes.js';
import { book, state, TODAY } from './state.js';
import { render, toast } from './view.js';

const twoDigits = (number) => String(number).padStart(2, '0');

/** Never the floor price, the owner's wish or a name: this picture goes to people outside the company. */
export function cardOf(home) {
  const papers = home.line === 'MB' ? 3 - book.visits.missingPapers(home).length : 0;
  return {
    code: readHomeCode(home.id),
    // A price without what the owner asks may be the floor price, so it stays off the card.
    price: isFloorPrice(home) ? 'Hỏi công ty để biết giá' : book.homePrice(home),
    title: cardTitle(home.line, home.district),
    photoNote: home.photos.some(({ url }) => url) ? '' : 'Ảnh minh họa, chưa phải nhà thật',
    facts: [
      [home.area && `${home.area} m²`, 'diện tích'],
      [home.rooms, 'phòng'],
      [home.toilet, 'nhà vệ sinh'],
      [home.direction, 'hướng nhà'],
    ]
      .filter(([value]) => value)
      .map(([value, name]) => [String(value), name]),
    papers:
      home.line === 'MB' ? { text: papers === 3 ? 'Đã kiểm đủ 3 giấy' : `Đã kiểm ${papers} trên 3 giấy`, isDone: papers === 3 } : null,
    visit: '',
    footer: `Tính tới ngày ${twoDigits(TODAY.getDate())}/${twoDigits(TODAY.getMonth() + 1)}/${TODAY.getFullYear()}. Giá có thể thay đổi.`,
  };
}

/** A card made from older facts is not offered any more. */
const factsOf = (home) => JSON.stringify([home.id, cardOf(home)]);

async function photoOf(home) {
  const photo = home.photos.find(({ url }) => url);
  if (!photo) return home.line === 'MB' ? housePhoto : roomPhoto;
  if (photo.url.startsWith('blob:')) return photo.url;
  const response = await fetch(photo.url).catch(() => null);
  return response?.ok ? URL.createObjectURL(await response.blob()) : '';
}

export async function pressCard(action) {
  const home = book.findHome(state.homeId);
  if (action === 'make') {
    toast('Đang vẽ thiệp…');
    const card = cardOf(home);
    const photo = await photoOf(home);
    const blob = await drawHomeCard({ ...card, photo }).catch(() => null);
    if (photo.startsWith('blob:') && !home.photos.some(({ url }) => url === photo)) URL.revokeObjectURL(photo);
    if (!blob) return void toast('Máy này chưa vẽ được thiệp');
    if (state.card) URL.revokeObjectURL(state.card.address);
    state.card = { facts: factsOf(home), blob, address: URL.createObjectURL(blob) };
    render();
    toast('Thiệp xong rồi');
    return;
  }
  const reply = await sendHomeCard(state.card.blob);
  if (reply) toast(reply);
}

/** The folded row on the page of a home that is on offer. */
export const cardRow = (home) =>
  home.step >= 2 &&
  home.step < 4 && {
    id: 'card',
    picture: 'image',
    title: 'Thiệp gửi khách',
    content: `<div class="card visit-card">${
      state.card?.facts === factsOf(home)
        ? `<img class="home-card" src="${state.card.address}" alt="Thiệp căn nhà"><button class="btn y" data-card="send">Gửi qua Zalo hoặc lưu ảnh</button>`
        : '<p>Một tấm ảnh có hình, giá, giấy tờ. Không có giá sàn và tên chủ nhà.</p><button class="btn y" data-card="make">Tạo thiệp gửi khách</button>'
    }</div>`,
  };
