import { sharedBook } from '../../shared/frame.js';

const book = sharedBook,
  SALE_STAGES = book.STAGES.slice(0, 6),
  formatNumber = (n) => n.toLocaleString('vi-VN');

const escapeHtml = (s) =>
  String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const arrow =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

const topBar = (t) =>
  `<div class="bar"><div class="top"><button class="bk" data-back aria-label="Quay lại">${arrow}</button><span class="t">${t}</span></div></div>`;

const chevron = '<span aria-hidden="true" style="font-size:20px;color:var(--sub)">›</span>',
  THIS_MONTH = book.PERIODS.month[1];

const formatDay = (d) => ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2);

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
export { SALE_STAGES, book, THIS_MONTH, escapeHtml, channelIcon, formatDay, chevron, topBar, formatNumber };
