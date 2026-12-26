import { sharedBook } from '../frame.js';

/* The score card. The owner and the agent see the same one. */
var PASS_ICON =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f766e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-label="Đạt" role="img"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  FAIL_ICON =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B42318" stroke-width="2.6" stroke-linecap="round" aria-label="Chưa đạt" role="img"><circle cx="12" cy="12" r="8"/></svg>';

function potentialCard(name, withTips) {
  var signs = sharedBook.potentialSigns(name),
    score = sharedBook.potentialScore(name),
    level = sharedBook.levelOf(name),
    daysIn = sharedBook.daysWorked(sharedBook.STAFF_BY_NAME[name]);
  return (
    '<div class="score-card"><div class="score-head"><div><b class="number">' +
    score +
    '/5</b><span>dấu hiệu tốt trong 90 ngày</span></div><span class="level ' +
    level.tone +
    '">' +
    level.text +
    '</span></div>' +
    signs
      .map(function (x) {
        return (
          '<div class="score-row">' +
          (x.ok ? PASS_ICON : FAIL_ICON) +
          '<div><span class="x">' +
          x.text +
          '</span>' +
          (withTips && !x.ok ? '<small>' + x.tip + '</small>' : '') +
          '</div><div class="v"><b>' +
          x.value +
          '</b><small>cần ' +
          x.goal +
          '</small></div></div>'
        );
      })
      .join('') +
    '<p>' +
    (daysIn < 90 ? 'Ngày thứ ' + daysIn + '. Đủ 90 ngày thì xếp mức.' : 'Từ 4 dấu hiệu là tiềm năng cao, 3 là có tiềm năng.') +
    ' Mức chuẩn là ví dụ, công ty tự chỉnh.</p></div>'
  );
}
export { FAIL_ICON, PASS_ICON, potentialCard };
