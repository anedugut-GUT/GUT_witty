var STAGES = ['Khách mới', 'Đã liên hệ', 'Hẹn xem', 'Đã xem nhà', 'Đã cọc', 'Đã ký', 'Nhận nhà', 'Giới thiệu'];

var PHASE = function (i) {
  return i < 3 ? 0 : i < 6 ? 1 : 2;
};

var PHASES = ['Trước khi mua', 'Trong khi mua', 'Sau khi mua'];

var PCOL = ['#1B2A4E', '#8A6D1F', '#0f766e'];

var SIG = {
  vay: 'Hồ sơ vay (nếu cần)',
  hen: 'Hẹn xem',
  xem: 'Đã xem nhà',
  coc: 'Đã cọc',
  ky: 'Đã ký',
  giao: 'Nhận nhà',
  gt: 'Giới thiệu người khác',
};

var SIG_STAGE = { hen: 2, xem: 3, coc: 4, ky: 5, giao: 6, gt: 7 };

var MOOD = [null, 'Lo', 'Thường', 'Vui'];

var VCOL = { nhac: ['#fdecea', '#b42318'], muon: ['#e6eef7', '#2c4a6e'], lam: ['#F5ECD3', '#5c4300'] };

/* ======= Căn nhà (lấy từ bản 5): 5 bước, 5 thông tin bắt buộc. Tất cả là giả định ======= */
var CST = ['Mới ghi', 'Chờ kiểm giấy tờ', 'Đang chào', 'Có khách xem', 'Đã chốt'],
  HUONG = ['Đông', 'Tây', 'Nam', 'Bắc', 'Đông Nam', 'Đông Bắc', 'Tây Nam', 'Tây Bắc'];

var BAT = [
  ['hinh', 'Hình nhà'],
  ['huong', 'Hướng'],
  ['phong', 'Số phòng'],
  ['toilet', 'Số toilet'],
  ['viTri', 'Vị trí'],
];

/* ======= Bản 7: homestay = khách là CHỦ NHÀ nhờ công ty quản lý (theo PDF 25/12). Tên bước là tạm, chờ chủ công ty chốt ======= */
var BUOC_HS = ['Chủ nhà mới', 'Đã liên hệ', 'Hẹn khảo sát', 'Đã khảo sát', 'Đã đồng ý', 'Đã ký', 'Nhận quản lý', 'Giới thiệu'],
  SIG_HS = { hen: 'Hẹn khảo sát nhà', xem: 'Đã khảo sát nhà', coc: 'Đồng ý điều kiện', ky: 'Đã ký giao quản lý', giao: 'Nhận quản lý' },
  PHASES_CT = ['Trước khi thuê', 'Trong khi thuê', 'Sau khi thuê'],
  PHASES_HS = ['Trước khi ký', 'Đang bàn điều kiện', 'Sau khi ký'],
  CST_HS = ['Mới ghi', 'Chờ kiểm giấy tờ', 'Đủ giấy tờ', 'Đang bàn với chủ', 'Đã nhận quản lý'];

var HOI_HS = 'Sau khi ký, mỗi tháng công ty làm gì cho chủ nhà (dọn phòng, đón khách, báo cáo thu chi)? Hoa hồng tính sao?';

function tenB(c, i) {
  return (c.da === 'HS' ? BUOC_HS : STAGES)[i];
}

function tenSig(c, s) {
  return (c.da === 'HS' && SIG_HS[s]) || SIG[s];
}

function tenGD(c, i) {
  return ({ HS: PHASES_HS, CT: PHASES_CT }[c.da] || PHASES)[i];
}

function tenCST(x, i) {
  return (x.da === 'HS' ? CST_HS : CST)[i];
}
export { BAT, CST, HOI_HS, HUONG, MOOD, PCOL, PHASE, PHASES, SIG, SIG_STAGE, STAGES, VCOL, tenB, tenCST, tenGD, tenSig };
