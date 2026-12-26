/* The lit building: every lit window is one thing done */
function houseDrawing(on, total, cols, label) {
  var rows = Math.ceil(total / cols),
    w = cols * 17 + 13,
    h = rows * 18 + 26,
    o = '';
  for (var i = 0; i < total; i++) {
    var r = rows - 1 - Math.floor(i / cols),
      c = i % cols;
    o +=
      '<rect class="' +
      (i < on ? 'on' : 'off') +
      (i === on - 1 ? ' new' : '') +
      '" x="' +
      (10 + c * 17) +
      '" y="' +
      (18 + r * 18) +
      '" width="10" height="11" rx="2"/>';
  }
  return (
    '<svg class="house" width="' +
    w * 1.15 +
    '" height="' +
    h * 1.15 +
    '" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '" role="img" aria-label="' +
    label +
    '"><rect x="' +
    (w / 2 - 7) +
    '" y="0" width="14" height="10" rx="2" fill="#C9A54A"/><rect x="3" y="8" width="' +
    (w - 6) +
    '" height="' +
    h +
    '" rx="5" fill="#2F3F68"/>' +
    o +
    '</svg>'
  );
}
export { houseDrawing };
