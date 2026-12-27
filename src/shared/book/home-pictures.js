import { standInPhoto } from './stand-in-photos.js';

/* The photo at place i, or one from the internet until the agent takes real photos. isSmall: enough for a list. */
function homePicture(x, i, isSmall) {
  var photo = x.photos && x.photos[i];
  var isReal = !!(photo && photo.url);
  return (
    '<img src="' +
    (isReal ? (isSmall && photo.smallUrl) || photo.url : standInPhoto(x, i).url) +
    '" alt="' +
    (isReal ? 'Ảnh ' + (i + 1) : 'Ảnh giả định: ' + PICTURE_NAMES[i % 4]) +
    '" loading="lazy" style="display:block;width:100%;height:100%;object-fit:cover">'
  );
}

/* Says that the photo is not of this home, and who took it. Empty for a real photo. */
function photoCredit(x, i) {
  var photo = x.photos && x.photos[i];
  if (photo && photo.url) return '';
  var standIn = standInPhoto(x, i);
  var link = function (address, text) {
    return '<a href="' + address + '" target="_blank" rel="noopener" style="color:inherit">' + text + '</a>';
  };
  return (
    'Ảnh internet, giả định, không phải căn này. Nguồn: ' +
    (standIn.author
      ? link(standIn.page, standIn.author + ' / Flickr') +
        ', ' +
        link('https://creativecommons.org/licenses/by/2.0/', 'CC BY 2.0') +
        ', đã cắt'
      : link(standIn.page, 'Pexels'))
  );
}

var PICTURE_NAMES = ['Mặt tiền', 'Phòng khách', 'Phòng ngủ', 'Toilet'];

var PIN_ICON =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.800 7 11 7 11z"/><circle cx="12" cy="10" r="2.500"/></svg>';
export { PIN_ICON, PICTURE_NAMES, homePicture, photoCredit };
