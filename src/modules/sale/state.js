import { CTY } from '../../shared/frame.js';

/* ======= Dữ liệu: lấy từ sổ chung (data.js), không giữ bản riêng ======= */
var C = CTY,
  TODAY = C.TODAY,
  STAGES = C.STAGES,
  PHASE = C.PHASE,
  PCOL = C.PCOL,
  SIG_STAGE = C.SIG_STAGE,
  MOOD = C.MOOD,
  KH = C.KH,
  days = C.days,
  has = C.has,
  stageOf = C.stageOf,
  lastTouch = C.lastTouch,
  heat = C.heat,
  vuong = C.vuong,
  VCOL = C.VCOL,
  next = C.next,
  prio = C.prio;

/* ======= Trạng thái giao diện ======= */
var ME = 'Minh';

var S = { tab: 'list', cur: null, filter: 'ban', log: null, toast: '', welcome: true };

var scr = document.getElementById('scr'),
  tab = document.getElementById('tab'),
  layer = document.getElementById('layer');

/* ======= Tấm: Nhắn khách ======= */
/* Đã nối Sheet thì mã mới lấy số ngẫu nhiên, để hai máy thêm cùng lúc không trùng mã */
function noiSheet() {
  try {
    return !!parent.CAU_NOI;
  } catch (_) {
    return false;
  }
}

function curC() {
  return KH.filter(function (x) {
    return x.id === S.cur;
  })[0];
}
export {
  C,
  KH,
  ME,
  MOOD,
  PCOL,
  PHASE,
  S,
  SIG_STAGE,
  STAGES,
  TODAY,
  VCOL,
  curC,
  days,
  has,
  heat,
  lastTouch,
  layer,
  next,
  noiSheet,
  prio,
  scr,
  stageOf,
  tab,
  vuong,
};
