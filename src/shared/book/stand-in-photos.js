/* Photos from the internet that stand in until a home has its own.
   Flickr photos (found through Google Open Images) are CC BY 2.0: the author must be named wherever they are shown.
   Pexels photos are free to use. Most are from Vietnam; the plain rooms may be from elsewhere. */
const FILES = {
  ...import.meta.glob('../home-photos/*.jpg', { eager: true, query: '?url', import: 'default' }),
  ...import.meta.glob('../../modules/customer/photos/*.jpg', { eager: true, query: '?url', import: 'default' }),
};

const flickr = (name, author, page) => ({
  url: FILES[`../home-photos/${name}.jpg`],
  author,
  page: `https://www.flickr.com/photos/${page}`,
});
const pexels = (name) => ({ url: FILES[`../../modules/customer/photos/${name}.jpg`], author: '', page: 'https://www.pexels.com' });

/** A photo of Pexels with the page it came from. */
const found = (name, author, page) => ({ url: FILES[`../home-photos/${name}.jpg`], author, page: `https://www.pexels.com/photo/${page}/` });

const FRONTS = {
  // The order matters: neighbours in a list have numbers in a row, so each one gets another front.
  house: [
    flickr('tall-houses', 'Leigh Blackall', 'leighblackall/4715921660'),
    flickr('row-houses', 'BarbicanMan', 'fsokl/3671134538'),
    found('front-white-gable-flowers', 'Thuong D', 14512028),
    found('front-narrow-blue-sky', 'Theodore Nguyen', 25712622),
    found('front-riverside-white-villa', 'tu nguyen', 18682447),
    found('front-white-corner-house', 'Thanh Luu', 28536958),
    found('front-white-townhouse', 'Loifotos', 2044878),
    found('front-porch-villa', 'Pew Nguyen', 13600836),
    found('front-pink-bougainvillea', 'Ngoc Nguyen', 36888595),
    found('front-white-street-houses', 'Chuot Anhls', 31248000),
    pexels('house'),
    found('front-teal-tube-house', 'Markus Winkler', 2827124),
    pexels('garden-house'),
    flickr('pink-house', 'Barry Dahl', 'barrydahl/415329943'),
    found('front-yellow-green-door', 'Tho Ta', 18366352),
    flickr('corner-house', 'Michael Coghlan', 'mikecogh/333888305'),
    flickr('alley-house', 'Kathy', '44603071@N00/18773776021'),
    found('front-yellow-villa-lawn', 'Lucas Tran', 24800152),
    found('front-yellow-hoi-an', 'Nguyễn Thành Nhơn', 33165694),
  ],
  apartment: [
    pexels('apartment'),
    found('apartment-tall-tower', 'Chau Family', 35920198),
    found('apartment-da-nang-skyline', 'Qui Nguyen', 36662147),
    found('apartment-beach-towers', 'Vuong', 38704838),
    flickr('old-apartments', 'jennifer gergen', 'b9punk/14145381926'),
  ],
  homestay: [
    flickr('yellow-house', 'Emma Kwee', '61880953@N05/7493630514'),
    flickr('garden-path', 'Jeremy Weate', '73542590@N00/5323465224'),
    flickr('river-houses', 'Loi Nguyen Duc', '85675121@N04/12810913854'),
    flickr('old-town-house', 'ippoippo', '26202578@N07/6627717769'),
  ],
};

const LIVING_ROOMS = [
  pexels('living'),
  pexels('studio'),
  flickr('living-sunny', 'John Hickey-Fry', 'hickey-fry/9466913934'),
  found('living-open-wood', 'Tran Tuan Anh', 32780010),
  found('living-city-view', 'Thới Nam Cao', 19399818),
  found('living-white-plants', 'Trang Ne', 36998018),
  found('living-blue-sea-view', 'trgthntn', 9412536),
];

const BEDROOMS = [
  pexels('bedroom'),
  flickr('bedroom-white', 'ippoippo', '26202578@N07/6627408015'),
  flickr('bedroom-attic', 'jinkazamah', 'jinkazamah/4166011571'),
  flickr('bedroom-twin', 'Patty Ho', 'patio/4011457540'),
  flickr('bedroom-green', 'Houang Stephane', 'hetstyle/7875301970'),
  found('bedroom-balcony-wood', 'Hson', 34538303),
  found('bedroom-soft-white', 'Dmax Tran', 7489858),
  found('bedroom-garden-window', 'Kien', 5539613),
];

const BATHROOMS = [
  pexels('bathroom'),
  flickr('bathroom-plain', 'Kojach', 'kojach/4437243180'),
  flickr('bathroom-grey', 'brett jordan', 'x1brett/15988457690'),
  flickr('bathroom-small', 'Christian Heilmann', 'codepo8/6549072183'),
  found('bathroom-glass-shower', 'Quang Nguyen Vinh', 6876839),
  found('bathroom-bathtub-blinds', 'Quang Nguyen Vinh', 6876823),
  found('bathroom-compact-shower', 'Scenehaus', 33753443),
];

const kindOf = (home) => (home.line === 'HS' ? 'homestay' : home.line === 'CT' && +home.rooms === 1 ? 'apartment' : 'house');

/** A home always gets the same photos, and homes with numbers in a row get different ones. */
export function standInPhoto(home, place) {
  const photos = [FRONTS[kindOf(home)], LIVING_ROOMS, BEDROOMS, BATHROOMS][place % 4];
  const written = +(/\d+$/.exec(home.id) ?? [0])[0];
  // The older homes (below 20) and the homes to rent start at another place, so no two homes of one list share a front.
  const number = place % 4 ? written : written + (home.line === 'CT' ? 10 : written < 20 ? 9 : 0);
  return photos[number % photos.length];
}

const PLACE_NAMES = ['Mặt tiền', 'Phòng khách', 'Phòng ngủ', 'Nhà vệ sinh'];
/** All four of a home, with who took them: { address, name, credit, page }. The same ones for the customer and the agent. */
export const standInPictures = ({ id, rooms }) =>
  PLACE_NAMES.map((name, index) => {
    const { url, author, page } = standInPhoto({ id, rooms, line: String(id).slice(0, 2) }, index);
    return {
      address: url,
      name,
      credit: page.includes('flickr') ? `${author}, Flickr, CC BY 2.0` : author ? `${author}, Pexels` : 'Pexels',
      page,
    };
  });
