var STAGES = ['Khách mới', 'Đã liên hệ', 'Hẹn xem', 'Đã xem nhà', 'Đã cọc', 'Đã ký', 'Nhận nhà', 'Giới thiệu'];

var phaseOf = function (i) {
  return i < 3 ? 0 : i < 6 ? 1 : 2;
};

var PHASES = ['Trước khi mua', 'Trong khi mua', 'Sau khi mua'];

var PHASE_COLORS = ['#1B2A4E', '#8A6D1F', '#0f766e'];

var SIGNALS = {
  loan: 'Hồ sơ vay (nếu cần)',
  appointment: 'Hẹn xem',
  viewed: 'Đã xem nhà',
  deposit: 'Đã cọc',
  signed: 'Đã ký',
  handover: 'Nhận nhà',
  referral: 'Giới thiệu người khác',
};

var SIGNAL_STAGE = { appointment: 2, viewed: 3, deposit: 4, signed: 5, handover: 6, referral: 7 };

var MOODS = [null, 'Lo', 'Thường', 'Vui'];

var BLOCKER_COLORS = { forgotten: ['#fdecea', '#b42318'], notReady: ['#e6eef7', '#2c4a6e'], stuck: ['#F5ECD3', '#5c4300'] };

/* A home has five steps and five required details. All invented. */
var HOME_STEPS = ['Mới ghi', 'Chờ kiểm giấy tờ', 'Đang chào', 'Có khách xem', 'Đã chốt'],
  DIRECTIONS = ['Đông', 'Tây', 'Nam', 'Bắc', 'Đông Nam', 'Đông Bắc', 'Tây Nam', 'Tây Bắc'];

var REQUIRED_HOME_FIELDS = [
  ['photos', 'Hình nhà'],
  ['direction', 'Hướng'],
  ['rooms', 'Số phòng'],
  ['toilet', 'Số toilet'],
  ['location', 'Vị trí'],
];

/* Homestay: here the customer is the HOME OWNER who asks the company to manage the home. Step names are temporary until the company owner confirms. */
var HOMESTAY_STAGES = ['Chủ nhà mới', 'Đã liên hệ', 'Hẹn khảo sát', 'Đã khảo sát', 'Đã đồng ý', 'Đã ký', 'Nhận quản lý', 'Giới thiệu'],
  HOMESTAY_SIGNALS = {
    appointment: 'Hẹn khảo sát nhà',
    viewed: 'Đã khảo sát nhà',
    deposit: 'Đồng ý điều kiện',
    signed: 'Đã ký giao quản lý',
    handover: 'Nhận quản lý',
  },
  RENTAL_PHASES = ['Trước khi thuê', 'Trong khi thuê', 'Sau khi thuê'],
  /* Renting: the customer holds the home, signs a lease and moves in. After that the lease ends: they stay on or move out.
     Step names are temporary until the company owner confirms. */
  RENTAL_STAGES = ['Khách mới', 'Đã liên hệ', 'Hẹn xem', 'Đã xem nhà', 'Đã giữ chỗ', 'Đã ký hợp đồng thuê', 'Đã dọn vào ở', 'Giới thiệu'],
  RENTAL_SIGNALS = {
    deposit: 'Giữ chỗ (cọc giữ nhà)',
    signed: 'Ký hợp đồng thuê',
    handover: 'Dọn vào ở',
  },
  HOMESTAY_PHASES = ['Trước khi ký', 'Đang bàn điều kiện', 'Sau khi ký'],
  HOMESTAY_STEPS = ['Mới ghi', 'Chờ kiểm giấy tờ', 'Đủ giấy tờ', 'Đang bàn với chủ', 'Đã nhận quản lý'];

/* PROPOSED by the team until the company owner decides. */
var HOMESTAY_PLAN = [
  'Cả tháng: đón khách, dọn phòng, sửa đồ hỏng, giữ lịch đặt phòng',
  'Trước ngày 5: sale ghi số đêm, tiền thu, tiền chi của tháng vừa rồi',
  'Trước ngày 10: chuyển tiền cho chủ nhà, chủ nhà xem trên link của họ',
];

var STAGES_OF_LINE = { HS: HOMESTAY_STAGES, CT: RENTAL_STAGES },
  SIGNALS_OF_LINE = { HS: HOMESTAY_SIGNALS, CT: RENTAL_SIGNALS };

function stageName(c, i) {
  return (STAGES_OF_LINE[c.line] || STAGES)[i];
}

function signalName(c, s) {
  return (SIGNALS_OF_LINE[c.line] || {})[s] || SIGNALS[s];
}

function phaseName(c, i) {
  return ({ HS: HOMESTAY_PHASES, CT: RENTAL_PHASES }[c.line] || PHASES)[i];
}

function homeStepName(x, i) {
  return (x.line === 'HS' ? HOMESTAY_STEPS : HOME_STEPS)[i];
}
export {
  REQUIRED_HOME_FIELDS,
  HOME_STEPS,
  HOMESTAY_PLAN,
  DIRECTIONS,
  MOODS,
  PHASE_COLORS,
  phaseOf,
  PHASES,
  SIGNALS,
  SIGNAL_STAGE,
  STAGES,
  BLOCKER_COLORS,
  stageName,
  homeStepName,
  phaseName,
  signalName,
};
