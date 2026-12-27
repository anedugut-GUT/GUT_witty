/* The photo at place i, or a drawing until the agent takes real photos. isSmall: enough for a list. */
function homePicture(x, i, isSmall) {
  var h = x.photos && x.photos[i];
  if (h && h.url)
    return (
      '<img src="' +
      ((isSmall && h.smallUrl) || h.url) +
      '" alt="Ảnh ' +
      (i + 1) +
      '" loading="lazy" style="display:block;width:100%;height:100%;object-fit:cover">'
    );
  var n = 0,
    s = String(x.id || 'moi');
  for (var q = 0; q < s.length; q++) n += s.charCodeAt(q) * (q + 1);
  var wall = ['#E9C9A6', '#C9D6E3', '#E8DFC8', '#D5E0CF', '#E6C4B8', '#D9D3E4'][n % 6],
    roof = ['#8C4A35', '#4B5B73', '#6B5A45'][n % 3],
    k = i % 4,
    o;
  var rect = function (a, b, w, g, f, rx) {
    return (
      '<rect x="' + a + '" y="' + b + '" width="' + w + '" height="' + g + '" fill="' + f + '"' + (rx ? ' rx="' + rx + '"' : '') + '/>'
    );
  };
  if (k === 0) {
    var l = Math.max(1, Math.min(4, +x.floors || 2)),
      floorHeight = Math.min(26, 80 / l),
      y = 112 - l * floorHeight;
    o =
      rect(0, 0, 160, 120, '#CFE4F2') +
      '<circle cx="' +
      (24 + (n % 20)) +
      '" cy="22" r="9" fill="#F7DE94"/>' +
      rect(0, 112, 160, 8, '#9AA3AE') +
      rect(8, 58, 34, 54, '#B9C4CF') +
      rect(120, 66, 34, 46, '#C6CFD8') +
      rect(44, y, 74, l * floorHeight, wall) +
      (l % 2 ? '<path d="M38 ' + y + 'L81 ' + (y - 18) + 'L124 ' + y + 'z" fill="' + roof + '"/>' : rect(40, y - 5, 82, 6, roof));
    for (var a = 0; a < l; a++) {
      var fy = y + a * floorHeight;
      if (a < l - 1)
        o +=
          rect(52, fy + 6, 22, floorHeight - 11, '#6F93AD', 1) +
          rect(88, fy + 6, 22, floorHeight - 11, '#6F93AD', 1) +
          rect(44, fy + floorHeight - 2, 74, 2, '#ffffff');
      else
        o +=
          rect(52, fy + 7, 20, floorHeight - 14 > 6 ? floorHeight - 14 : 6, '#6F93AD', 1) + rect(86, fy + 5, 20, floorHeight - 5, roof, 1);
    }
    o += '<circle cx="130" cy="100" r="10" fill="#6E9A6B"/>' + rect(128, 104, 4, 8, '#7A5B3E');
  } else if (k === 1)
    o =
      rect(0, 0, 160, 84, wall) +
      rect(0, 84, 160, 36, '#B98F66') +
      rect(96, 14, 46, 40, '#DCEFF8') +
      rect(118, 14, 2, 40, '#fff') +
      rect(96, 33, 46, 2, '#fff') +
      rect(18, 56, 66, 20, '#5F7C94', 6) +
      rect(14, 64, 74, 22, '#7494AD', 6) +
      rect(40, 92, 40, 5, '#7A5636', 2) +
      rect(44, 97, 4, 10, '#7A5636') +
      rect(72, 97, 4, 10, '#7A5636') +
      rect(30, 20, 30, 20, '#fff') +
      rect(33, 23, 24, 14, roof) +
      '<circle cx="120" cy="80" r="9" fill="#6E9A6B"/>' +
      rect(115, 86, 10, 12, '#C77F55');
  else if (k === 2)
    o =
      rect(0, 0, 160, 84, '#EEF1F4') +
      rect(0, 84, 160, 36, '#C6A27C') +
      rect(12, 12, 34, 42, '#DCEFF8') +
      rect(28, 12, 2, 42, '#fff') +
      rect(58, 40, 84, 30, roof, 4) +
      rect(58, 62, 84, 32, '#fff', 4) +
      rect(64, 54, 30, 14, '#F6F0E2', 4) +
      rect(106, 54, 30, 14, '#F6F0E2', 4) +
      rect(58, 74, 84, 20, wall, 4) +
      rect(20, 70, 24, 24, '#8A6848', 2) +
      '<path d="M26 60h12l-3-10h-6z" fill="#F7DE94"/>' +
      rect(31, 60, 2, 10, '#666');
  else
    o =
      rect(0, 0, 160, 86, '#DDEBEE') +
      rect(0, 86, 160, 34, '#AEBFC4') +
      '<path d="M0 22H160M0 44H160M0 66H160M32 0V86M64 0V86M96 0V86M128 0V86" stroke="#fff" stroke-width="1.5"/>' +
      rect(22, 18, 34, 30, '#F4FBFD', 3) +
      rect(16, 60, 46, 10, '#fff', 3) +
      rect(24, 70, 30, 20, wall) +
      rect(98, 48, 30, 22, '#fff', 3) +
      '<ellipse cx="113" cy="76" rx="20" ry="8" fill="#fff"/>' +
      rect(104, 80, 18, 16, '#fff', 3);
  return (
    '<svg width="100%" height="100%" viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ảnh minh họa: ' +
    PICTURE_NAMES[k] +
    '" style="display:block">' +
    o +
    '</svg>'
  );
}

var PICTURE_NAMES = ['Mặt tiền', 'Phòng khách', 'Phòng ngủ', 'Toilet'];

var PIN_ICON =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.800 7 11 7 11z"/><circle cx="12" cy="10" r="2.500"/></svg>';
export { PIN_ICON, PICTURE_NAMES, homePicture };
