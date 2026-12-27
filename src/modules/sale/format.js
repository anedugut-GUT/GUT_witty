import { book, MOODS, PHASE_COLORS, phaseOf } from './state.js';

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}

function formatCallback(v) {
  var m = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(v || '');
  return m ? m[4] + ':' + m[5] + ' ngày ' + m[3] + '/' + m[2] : '';
}

function formatDay(d) {
  return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2);
}

var ICONS = {
  home: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  people:
    '<path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M17 11.5a2.6 2.6 0 1 0 0-5.2M16.5 14.6c2.6.2 4.4 1.9 5 4.9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  phone:
    '<path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11 11 0 0 0 .6 3.6 1 1 0 0 1-.25 1z"/>',
  swap: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5v.1"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M14.8 9.3c-.6-.8-1.6-1.2-2.8-1.2-1.6 0-2.8.8-2.8 2s1.2 1.7 2.8 1.9c1.6.2 2.8.8 2.8 2s-1.2 2-2.8 2c-1.2 0-2.2-.4-2.8-1.2"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  circle: '<circle cx="12" cy="12" r="8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  ask: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M10 10a2 2 0 1 1 2.6 1.9c-.4.1-.6.5-.6.9v.4M12 15.5v.1"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
};

function channelIcon(k, s) {
  s = s || 16;
  var P = {
    Gọi: [
      '#0f766e',
      '<path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11 11 0 0 0 .6 3.6 1 1 0 0 1-.25 1z"/>',
    ],
    Zalo: [
      '#1d6fd6',
      '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M8 10h.01M12 10h.01M16 10h.01"/>',
    ],
    'Nhắn trong app': ['#0b57d0', '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'],
    Gặp: [
      '#8a6a12',
      '<path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M17 11.5a2.6 2.6 0 1 0 0-5.2M16.5 14.6c2.6.2 4.4 1.9 5 4.9"/>',
    ],
    'Bàn giao': ['#5E6573', '<path d="M4 8h14l-3-3M20 16H6l3 3"/>'],
    'Tự động': ['#5E6573', '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'],
  };
  var p = P[k];
  if (!p) return '';
  return (
    '<svg width="' +
    s +
    '" height="' +
    s +
    '" viewBox="0 0 24 24" fill="none" stroke="' +
    p[0] +
    '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;flex:none">' +
    p[1] +
    '</svg>'
  );
}

function icon(n, s) {
  return (
    '<svg width="' +
    (s || 22) +
    '" height="' +
    (s || 22) +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    ICONS[n] +
    '</svg>'
  );
}

function moodFace(m, s) {
  s = s || 22;
  var mouth = m === 3 ? 'M8 14.5q4 3.5 8 0' : m === 1 ? 'M8 16q4-3 8 0' : 'M8.5 15h7';
  var col = m === 3 ? '#0f766e' : m === 1 ? '#B42318' : '#8A6D1F';
  return (
    '<svg width="' +
    s +
    '" height="' +
    s +
    '" viewBox="0 0 24 24" fill="none" stroke="' +
    col +
    '" stroke-width="2" stroke-linecap="round" aria-label="' +
    MOODS[m] +
    '" role="img"><circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r=".6" fill="' +
    col +
    '"/><circle cx="15" cy="10" r=".6" fill="' +
    col +
    '"/><path d="' +
    mouth +
    '"/></svg>'
  );
}

function stageBar(st, lbl, kh) {
  kh = kh || {};
  var o = '<div aria-label="Chặng ' + book.stageName(kh, st) + '"><div style="display:flex;gap:6px">';
  for (var p = 0; p < 3; p++) {
    o += '<div style="flex:1 1 0;display:flex;gap:2px">';
    for (var i = p * 3; i < Math.min(p * 3 + 3, 8); i++) {
      var c = i < st ? PHASE_COLORS[phaseOf(i)] : i === st ? '#C9A54A' : '#DDE1E7';
      o += '<span style="flex:1 1 0;height:7px;border-radius:4px;background:' + c + '"></span>';
    }
    o += '</div>';
  }
  o += '</div>';
  if (lbl) {
    o += '<div style="display:flex;gap:6px;margin-top:5px">';
    ['Trước', 'Trong', 'Sau'].forEach(function (t, p) {
      o +=
        '<span style="flex:1 1 0;font-size:13px;font-weight:' +
        (phaseOf(st) === p ? 800 : 600) +
        ';color:' +
        (phaseOf(st) === p ? '#1B2A4E' : '#5E6573') +
        '">' +
        t +
        (phaseOf(st) === p ? ' · ' + book.stageName(kh, st) : '') +
        '</span>';
    });
    o += '</div>';
  }
  return o + '</div>';
}

function moodChart(m) {
  var w = 96,
    height = 26,
    n = m.length,
    p = '';
  m.forEach(function (x, i) {
    var X = n > 1 ? (i * (w - 8)) / (n - 1) + 4 : w / 2,
      Y = height - 4 - ((x.mood - 1) * (height - 8)) / 2;
    p += (i ? 'L' : 'M') + X.toFixed(1) + ' ' + Y.toFixed(1);
  });
  return (
    '<span class="row" style="gap:6px"><span class="sub" style="font-size:13px">Cảm xúc</span><svg width="' +
    w +
    '" height="' +
    height +
    '" aria-label="Đường cảm xúc của khách" role="img"><path d="' +
    p +
    '" fill="none" stroke="#1B2A4E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'
  );
}
/* A round letter for a person: "Cô Mai" becomes M. tone colours it like the label next to it. */
function avatar(name, tone) {
  var words = String(name || '?')
    .trim()
    .split(/\s+/);
  return '<span class="avatar ' + (tone || '') + '" aria-hidden="true">' + escapeHtml(words[words.length - 1].charAt(0)) + '</span>';
}

/* A ring that fills done out of total, with "done/total" in the middle. */
function ring(done, total, label) {
  var length = 2 * Math.PI * 42,
    filled = total ? (length * Math.min(done, total)) / total : length;
  return (
    '<svg class="score-ring" viewBox="0 0 100 100" role="img" aria-label="' +
    label +
    '"><circle cx="50" cy="50" r="42" class="ring-back"/><circle cx="50" cy="50" r="42" class="ring-fill" stroke-dasharray="' +
    filled.toFixed(1) +
    ' ' +
    length.toFixed(1) +
    '" transform="rotate(-90 50 50)"/><text x="50" y="58" text-anchor="middle">' +
    (total ? done + '/' + total : '✓') +
    '</text></svg>'
  );
}

export { avatar, ring, stageBar, escapeHtml, moodFace, formatDay, formatCallback, icon, channelIcon, moodChart };
