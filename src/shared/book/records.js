import { D, TODAY } from './clock.js';

var KH = [
  {
    id: 'KH-0148',
    da: 'MB',
    gia: 3.4,
    truoc: [],
    sdt: '0900000148',
    name: 'Anh Tuấn',
    from: 'Zalo',
    carer: 'Minh',
    story: 'Sắp cưới, muốn có nhà trước Tết. Vợ chưa đi xem.',
    when: '3 tháng',
    loan: '70%',
    hist: [
      { d: D(12, 12), who: 'Minh', k: 'Gọi', said: 'Anh cưới tháng 2, cần nhà trước Tết.', mood: 3, sig: [] },
      { d: D(14, 12), who: 'Minh', k: 'Zalo', said: 'Ngân hàng duyệt khoảng 70%.', mood: 2, sig: ['vay'] },
      {
        d: D(18, 12),
        who: 'Minh',
        k: 'Gặp',
        said: 'Hình đẹp nhưng không biết nhà thật trông thế nào.',
        mood: 1,
        sig: ['hen', 'xem'],
        guess: 'Khách sẽ chê giá',
        ces: 3,
      },
    ],
  },
  {
    id: 'KH-0152',
    da: 'CT',
    gia: 0.009,
    truoc: [],
    sdt: '0900000152',
    name: 'Chị Hạnh',
    from: 'Fanpage',
    carer: 'Thảo',
    story: 'Để lại số trên fanpage. Chưa ai nói chuyện với chị.',
    when: '',
    loan: '',
    hist: [{ d: D(20, 12), who: 'Hệ thống', k: 'Tự động', said: '', mood: 0, sig: [], note: 'Khách để lại số, giao cho Thảo' }],
  },
  {
    id: 'KH-0131',
    da: 'MB',
    gia: 4.1,
    truoc: [],
    sdt: '0900000131',
    name: 'Anh Phong',
    from: 'Hùng tự tìm',
    carer: 'Hùng',
    story: 'Vợ là người quyết. Thích hẻm yên, sợ ồn.',
    when: '6 tháng',
    loan: '40%',
    hist: [
      { d: D(28, 11), who: 'Hùng', k: 'Zalo', said: 'Anh cần căn 2 phòng ngủ cho con nhỏ.', mood: 2, sig: [] },
      { d: D(30, 11), who: 'Hùng', k: 'Gọi', said: 'Vợ anh quyết. Gần đường ồn thì thôi.', mood: 2, sig: [] },
      { d: D(3, 12), who: 'Hùng', k: 'Zalo', said: 'Có sẵn 60%, vay thêm 40%.', mood: 2, sig: ['vay'] },
    ],
  },
  {
    id: 'KH-0097',
    da: 'MB',
    gia: 3.2,
    truoc: [],
    sdt: '0900000097',
    name: 'Cô Mai',
    from: 'Đại lý bạn',
    carer: 'Minh',
    story: 'Mua cho con gái đi làm ở thành phố.',
    when: 'Ngay',
    loan: 'Không vay',
    hist: [
      { d: D(25, 11), who: 'Minh', k: 'Gọi', said: 'Cô mua cho con gái, cần gần chỗ làm.', mood: 2, sig: [] },
      { d: D(2, 12), who: 'Minh', k: 'Gặp', said: 'Căn góc này sáng, cô ưng.', mood: 3, sig: ['hen', 'xem'] },
      { d: D(10, 12), who: 'Minh', k: 'Gặp', said: 'Cọc luôn cho chắc.', mood: 3, sig: ['coc'] },
    ],
  },
  {
    id: 'KH-0042',
    da: 'MB',
    gia: 3.8,
    truoc: [],
    sdt: '0900000042',
    name: 'Anh Khoa',
    from: 'Lan tự tìm',
    carer: 'Lan',
    story: 'Đã ở nhà mới 6 tháng. Hài lòng, hay giới thiệu bạn.',
    when: 'Đã mua',
    loan: 'Đã giải ngân',
    hist: [
      { d: D(15, 3), who: 'Lan', k: 'Gặp', said: 'Ký luôn, anh tin em.', mood: 3, sig: ['xem', 'coc', 'ky'] },
      { d: D(20, 6), who: 'Lan', k: 'Gặp', said: 'Nhận nhà đúng hẹn, vui.', mood: 3, sig: ['giao'] },
      { d: D(10, 12), who: 'Lan', k: 'Gọi', said: 'Để anh giới thiệu chị Trâm, bạn anh.', mood: 3, sig: ['gt'] },
    ],
  },
  {
    id: 'KH-0150',
    da: 'MB',
    gia: 3.5,
    truoc: [],
    sdt: '0900000150',
    name: 'Chị Trâm',
    from: 'Anh Khoa giới thiệu',
    carer: 'Lan',
    story: 'Bạn của anh Khoa. Đang tìm hiểu cho năm sau.',
    when: '',
    loan: '',
    hist: [
      { d: D(11, 12), who: 'Lan', k: 'Gọi', said: 'Cảm ơn em, để chị xem thông tin nhà.', mood: 2, sig: [] },
      { d: D(17, 12), who: 'Lan', k: 'Zalo', said: 'Chị mới tìm hiểu, năm sau mới mua.', mood: 2, sig: [] },
    ],
  },
  {
    id: 'KH-0139',
    da: 'MB',
    gia: 3.6,
    truoc: ['Tú'],
    sdt: '0900000139',
    name: 'Anh Dương',
    from: 'Fanpage',
    carer: 'Minh',
    story: 'Tú chăm trước, Minh nhận lại khi Tú nghỉ.',
    when: '3 tháng',
    loan: '50%',
    hist: [
      { d: D(20, 11), who: 'Tú', k: 'Gọi', said: 'Anh cần căn gần trường con.', mood: 2, sig: [] },
      { d: D(26, 11), who: 'Tú', k: 'Gặp', said: 'Ngân hàng cho vay một nửa.', mood: 2, sig: ['vay', 'hen', 'xem'] },
      {
        d: D(1, 12),
        who: 'Hệ thống',
        k: 'Bàn giao',
        said: '',
        mood: 0,
        sig: [],
        note: 'Tú nghỉ. Chủ công ty giao cho Minh. Hoa hồng chia 50/50.',
      },
      { d: D(8, 12), who: 'Minh', k: 'Gặp', said: 'Anh chọn căn này.', mood: 3, sig: ['coc'] },
      { d: D(16, 12), who: 'Minh', k: 'Gặp', said: 'Ký rồi, cảm ơn em.', mood: 3, sig: ['ky'] },
    ],
  },
  {
    id: 'KH-0126',
    da: 'MB',
    gia: 4.2,
    truoc: [],
    sdt: '0900000126',
    name: 'Chị Vy',
    from: 'Minh tự tìm',
    carer: 'Minh',
    story: 'Mua để ở, thích căn góc.',
    when: 'Ngay',
    loan: '30%',
    hist: [
      { d: D(5, 11), who: 'Minh', k: 'Gọi', said: 'Chị cần nhà sớm.', mood: 2, sig: ['vay'] },
      { d: D(12, 11), who: 'Minh', k: 'Gặp', said: 'Căn góc thoáng quá.', mood: 3, sig: ['hen', 'xem'] },
      { d: D(28, 11), who: 'Minh', k: 'Gặp', said: 'Chị cọc nhé.', mood: 3, sig: ['coc'] },
      { d: D(5, 12), who: 'Minh', k: 'Gặp', said: 'Ký xong nhẹ cả người.', mood: 3, sig: ['ky'] },
    ],
  },
  {
    id: 'KH-0118',
    da: 'CT',
    gia: 0.007,
    truoc: [],
    sdt: '0900000118',
    name: 'Chị Ngân',
    from: 'Trang web',
    carer: 'Minh',
    story: 'Cần thuê căn nhỏ. Bận ngày thường.',
    when: '',
    loan: '',
    hist: [
      { d: D(4, 12), who: 'Hệ thống', k: 'Tự động', said: '', mood: 0, sig: [], note: 'Khách để lại số, giao cho Minh' },
      { d: D(8, 12), who: 'Minh', k: 'Gọi', said: 'Cuối tuần chị mới rảnh.', mood: 2, sig: [] },
    ],
  },
  {
    id: 'KH-0101',
    da: 'CT',
    gia: 0.025,
    truoc: [],
    sdt: '0900000101',
    name: 'Cô Diệu',
    from: 'Anh Khoa giới thiệu',
    carer: 'Lan',
    story: 'Thuê nhà rộng cho gia đình ba thế hệ.',
    when: '3 tháng',
    loan: 'Không vay',
    hist: [
      { d: D(20, 10), who: 'Lan', k: 'Gọi', said: 'Cô cần chỗ rộng cho ông bà.', mood: 2, sig: [] },
      { d: D(2, 11), who: 'Lan', k: 'Gặp', said: 'Vườn này ông bà thích lắm.', mood: 3, sig: ['hen', 'xem'] },
      { d: D(27, 11), who: 'Lan', k: 'Gặp', said: 'Cô giữ căn này.', mood: 3, sig: ['coc'] },
      { d: D(9, 12), who: 'Lan', k: 'Gặp', said: 'Ký xong rồi con.', mood: 3, sig: ['ky'] },
    ],
  },
];

/* ======= 3 mảng của công ty (giá và nhà là giả định; giá tính bằng tỷ) ======= */
var DA = [
  { id: 'MB', ten: 'Mua bán', loai: 'Nhà đất có sổ', g: [2.4, 5.5] },
  { id: 'CT', ten: 'Cho thuê', loai: 'Nhà thuê', g: [0.006, 0.02] },
  { id: 'HS', ten: 'Homestay', loai: 'Quản lý nhà cho chủ', g: [0.002, 0.006] },
];

/* ======= Nhân sự: tên | nhóm | dự án được giao | số ngày đã làm | sức làm việc mẫu ======= */
var NS =
  'Lan|1|MB|430|95,Minh|1|MB|240|0,Thảo|1|CT|45|62,Hùng|1|MB|125|5,Duy|1|CT|310|70,An|1|MB|150|55,Bình|1|MB|520|80,Châu|1|HS|98|75,Phát|1|MB|400|85,Quân|1|HS|200|50,Tú|1|MB|300|30,Khang|1|CT|160|25'
    .split(',')
    .map(function (x) {
      x = x.split('|');
      return { ten: x[0], nhom: +x[1], da: x[2], vao: new Date(TODAY - x[3] * 864e5), nghi: null, _g: x[4] / 100 };
    });

var MA = {};

NS.forEach(function (p) {
  MA[p.ten] = p;
});

[
  ['Tú', D(1, 12), 'Chuyển về quê'],
  ['Khang', D(14, 12), 'Chuyển nghề'],
].forEach(function (x) {
  MA[x[0]].nghi = x[1];
  MA[x[0]].lydo = x[2];
});

/* ======= Hoa hồng 3 mảng: GIẢ ĐỊNH, chủ công ty chưa chốt. Chuyển người thì 50/50 ======= */
var HH = { MB: 1.5, CT: 1, HS: 20 },
  HHOK = {},
  HHD = { MB: '% giá bán', CT: ' tháng tiền thuê', HS: '% tiền khách ở' };

/* ======= Căn nhà: mã, mảng, đặc điểm (giả định). Khách cọc hoặc ký giữ riêng một căn, khách đang xem dùng chung ======= */
var CAN = [];

/* Bảo mật: che số, ghi ai đã xem số */
var AUDIT = [{ d: D(18, 12), who: 'Minh', c: 'KH-0148', t: 'Xem số để gọi' }];
export { AUDIT, CAN, DA, HH, HHD, HHOK, KH, MA, NS };
