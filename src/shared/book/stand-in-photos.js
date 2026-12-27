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

const FRONTS = {
  house: [
    pexels('house'),
    flickr('row-houses', 'BarbicanMan', 'fsokl/3671134538'),
    flickr('alley-house', 'Kathy', '44603071@N00/18773776021'),
    flickr('corner-house', 'Michael Coghlan', 'mikecogh/333888305'),
    pexels('garden-house'),
    flickr('pink-house', 'Barry Dahl', 'barrydahl/415329943'),
    flickr('tall-houses', 'Leigh Blackall', 'leighblackall/4715921660'),
  ],
  apartment: [pexels('apartment'), flickr('old-apartments', 'jennifer gergen', 'b9punk/14145381926')],
  homestay: [
    flickr('yellow-house', 'Emma Kwee', '61880953@N05/7493630514'),
    flickr('garden-path', 'Jeremy Weate', '73542590@N00/5323465224'),
    flickr('river-houses', 'Loi Nguyen Duc', '85675121@N04/12810913854'),
    flickr('old-town-house', 'ippoippo', '26202578@N07/6627717769'),
  ],
};

const LIVING_ROOMS = [pexels('living'), pexels('studio'), flickr('living-sunny', 'John Hickey-Fry', 'hickey-fry/9466913934')];

const BEDROOMS = [
  pexels('bedroom'),
  flickr('bedroom-white', 'ippoippo', '26202578@N07/6627408015'),
  flickr('bedroom-attic', 'jinkazamah', 'jinkazamah/4166011571'),
  flickr('bedroom-twin', 'Patty Ho', 'patio/4011457540'),
  flickr('bedroom-green', 'Houang Stephane', 'hetstyle/7875301970'),
];

const BATHROOMS = [
  pexels('bathroom'),
  flickr('bathroom-plain', 'Kojach', 'kojach/4437243180'),
  flickr('bathroom-grey', 'brett jordan', 'x1brett/15988457690'),
  flickr('bathroom-small', 'Christian Heilmann', 'codepo8/6549072183'),
];

const kindOf = (home) => (home.line === 'HS' ? 'homestay' : home.line === 'CT' && +home.rooms === 1 ? 'apartment' : 'house');

/** A home always gets the same photos, and homes with numbers in a row get different ones. */
export function standInPhoto(home, place) {
  const photos = [FRONTS[kindOf(home)], LIVING_ROOMS, BEDROOMS, BATHROOMS][place % 4];
  const number = +(/\d+$/.exec(home.id) ?? [0])[0];
  return photos[number % photos.length];
}

const PLACE_NAMES = ['Mặt tiền', 'Phòng khách', 'Phòng ngủ', 'Nhà vệ sinh'];
/** All four of a home, with who took them: { address, name, credit, page }. The same ones for the customer and the agent. */
export const standInPictures = ({ id, rooms }) =>
  PLACE_NAMES.map((name, index) => {
    const { url, author, page } = standInPhoto({ id, rooms, line: String(id).slice(0, 2) }, index);
    return { address: url, name, credit: author ? `${author}, Flickr, CC BY 2.0` : 'Pexels', page };
  });
