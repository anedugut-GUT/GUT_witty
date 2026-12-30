import { sampleDate, TODAY } from './clock.js';

var CUSTOMERS = [
  {
    id: 'KH-0148',
    line: 'MB',
    price: 3.4,
    previousAgents: [],
    phone: '0900000148',
    name: 'Anh Tuấn',
    from: 'Zalo',
    carer: 'Minh',
    story: 'Sắp cưới, muốn có nhà trước Tết. Vợ chưa đi xem.',
    when: 'Trước Tết',
    loan: '70%',
    hist: [
      { date: sampleDate(12, 12), who: 'Minh', channel: 'Gọi', said: 'Anh cưới tháng 2, cần nhà trước Tết.', mood: 3, signals: [] },
      { date: sampleDate(14, 12), who: 'Minh', channel: 'Zalo', said: 'Ngân hàng duyệt khoảng 70%.', mood: 2, signals: ['loan'] },
      {
        date: sampleDate(18, 12),
        who: 'Minh',
        channel: 'Zalo',
        said: 'Hình đẹp nhưng không biết nhà thật trông thế nào.',
        mood: 1,
        signals: ['appointment'],
        guess: 'Khách sẽ chê giá',
      },
    ],
  },
  {
    id: 'KH-0152',
    line: 'CT',
    price: 0.009,
    previousAgents: [],
    phone: '0900000152',
    name: 'Chị Hạnh',
    from: 'Fanpage',
    carer: 'Thảo',
    story: 'Để lại số trên fanpage. Chưa ai nói chuyện với chị.',
    when: '',
    loan: '',
    hist: [
      {
        date: sampleDate(20, 12),
        who: 'Hệ thống',
        channel: 'Tự động',
        said: '',
        mood: 0,
        signals: [],
        note: 'Khách để lại số, giao cho Thảo',
      },
    ],
  },
  {
    id: 'KH-0131',
    line: 'MB',
    price: 4.1,
    previousAgents: [],
    phone: '0900000131',
    name: 'Anh Phong',
    from: 'Hùng tự tìm',
    carer: 'Hùng',
    story: 'Vợ là người quyết. Thích hẻm yên, sợ ồn.',
    when: '6 tháng',
    loan: '40%',
    hist: [
      { date: sampleDate(28, 11), who: 'Hùng', channel: 'Zalo', said: 'Anh cần căn 2 phòng ngủ cho con nhỏ.', mood: 2, signals: [] },
      { date: sampleDate(30, 11), who: 'Hùng', channel: 'Gọi', said: 'Vợ anh quyết. Gần đường ồn thì thôi.', mood: 2, signals: [] },
      { date: sampleDate(3, 12), who: 'Hùng', channel: 'Zalo', said: 'Có sẵn 60%, vay thêm 40%.', mood: 2, signals: ['loan'] },
    ],
  },
  {
    id: 'KH-0097',
    line: 'MB',
    price: 3.2,
    previousAgents: [],
    phone: '0900000097',
    name: 'Cô Mai',
    from: 'Đại lý bạn',
    carer: 'Minh',
    story: 'Mua cho con gái đi làm ở thành phố.',
    when: 'Ngay',
    loan: 'Không vay',
    hist: [
      { date: sampleDate(25, 11), who: 'Minh', channel: 'Gọi', said: 'Cô mua cho con gái, cần gần chỗ làm.', mood: 2, signals: [] },
      {
        date: sampleDate(2, 12),
        who: 'Minh',
        channel: 'Gặp',
        said: 'Căn góc này sáng, cô ưng.',
        mood: 3,
        signals: ['appointment', 'viewed'],
      },
      { date: sampleDate(10, 12), who: 'Minh', channel: 'Gặp', said: 'Cọc luôn cho chắc.', mood: 3, signals: ['deposit'] },
    ],
  },
  {
    id: 'KH-0042',
    line: 'MB',
    price: 3.8,
    previousAgents: [],
    phone: '0900000042',
    name: 'Anh Khoa',
    from: 'Lan tự tìm',
    carer: 'Lan',
    story: 'Đã ở nhà mới 6 tháng. Hài lòng, hay giới thiệu bạn.',
    when: 'Đã mua',
    loan: 'Đã giải ngân',
    hist: [
      {
        date: sampleDate(15, 3),
        who: 'Lan',
        channel: 'Gặp',
        said: 'Ký luôn, anh tin em.',
        mood: 3,
        signals: ['viewed', 'deposit', 'signed'],
      },
      { date: sampleDate(20, 6), who: 'Lan', channel: 'Gặp', said: 'Nhận nhà đúng hẹn, vui.', mood: 3, signals: ['handover'] },
      {
        date: sampleDate(10, 12),
        who: 'Lan',
        channel: 'Gọi',
        said: 'Để anh giới thiệu chị Trâm, bạn anh.',
        mood: 3,
        signals: ['referral'],
      },
    ],
  },
  {
    id: 'KH-0150',
    line: 'MB',
    price: 3.5,
    previousAgents: [],
    phone: '0900000150',
    name: 'Chị Trâm',
    from: 'Anh Khoa giới thiệu',
    carer: 'Lan',
    story: 'Bạn của anh Khoa. Đang tìm hiểu cho năm sau.',
    when: '',
    loan: '',
    hist: [
      { date: sampleDate(11, 12), who: 'Lan', channel: 'Gọi', said: 'Cảm ơn em, để chị xem thông tin nhà.', mood: 2, signals: [] },
      { date: sampleDate(17, 12), who: 'Lan', channel: 'Zalo', said: 'Chị mới tìm hiểu, năm sau mới mua.', mood: 2, signals: [] },
    ],
  },
  {
    id: 'KH-0139',
    line: 'MB',
    price: 3.6,
    previousAgents: ['Tú'],
    phone: '0900000139',
    name: 'Anh Dương',
    from: 'Fanpage',
    carer: 'Minh',
    story: 'Tú chăm trước, Minh nhận lại khi Tú nghỉ.',
    when: '3 tháng',
    loan: '50%',
    hist: [
      { date: sampleDate(20, 11), who: 'Tú', channel: 'Gọi', said: 'Anh cần căn gần trường con.', mood: 2, signals: [] },
      {
        date: sampleDate(26, 11),
        who: 'Tú',
        channel: 'Gặp',
        said: 'Ngân hàng cho vay một nửa.',
        mood: 2,
        signals: ['loan', 'appointment', 'viewed'],
      },
      {
        date: sampleDate(1, 12),
        who: 'Hệ thống',
        channel: 'Bàn giao',
        said: '',
        mood: 0,
        signals: [],
        note: 'Tú nghỉ. Chủ công ty giao cho Minh. Bán được thì Minh và Tú chia đôi phần của sale.',
      },
      { date: sampleDate(8, 12), who: 'Minh', channel: 'Gặp', said: 'Anh chọn căn này.', mood: 3, signals: ['deposit'] },
      { date: sampleDate(16, 12), who: 'Minh', channel: 'Gặp', said: 'Ký rồi, cảm ơn em.', mood: 3, signals: ['signed'] },
    ],
  },
  {
    id: 'KH-0126',
    line: 'MB',
    price: 4.2,
    previousAgents: [],
    phone: '0900000126',
    name: 'Chị Vy',
    from: 'Minh tự tìm',
    carer: 'Minh',
    story: 'Mua để ở, thích căn góc.',
    when: 'Ngay',
    loan: '30%',
    hist: [
      { date: sampleDate(5, 11), who: 'Minh', channel: 'Gọi', said: 'Chị cần nhà sớm.', mood: 2, signals: ['loan'] },
      { date: sampleDate(12, 11), who: 'Minh', channel: 'Gặp', said: 'Căn góc thoáng quá.', mood: 3, signals: ['appointment', 'viewed'] },
      { date: sampleDate(28, 11), who: 'Minh', channel: 'Gặp', said: 'Chị cọc nhé.', mood: 3, signals: ['deposit'] },
      { date: sampleDate(5, 12), who: 'Minh', channel: 'Gặp', said: 'Ký xong nhẹ cả người.', mood: 3, signals: ['signed'] },
    ],
  },
  {
    id: 'KH-0118',
    line: 'CT',
    price: 0.007,
    previousAgents: [],
    phone: '0900000118',
    name: 'Chị Ngân',
    from: 'Trang web',
    carer: 'Minh',
    story: 'Cần thuê căn nhỏ. Bận ngày thường.',
    when: '',
    loan: '7 triệu một tháng',
    hist: [
      {
        date: sampleDate(4, 12),
        who: 'Hệ thống',
        channel: 'Tự động',
        said: '',
        mood: 0,
        signals: [],
        note: 'Khách để lại số, giao cho Minh',
      },
      { date: sampleDate(8, 12), who: 'Minh', channel: 'Gọi', said: 'Cuối tuần chị mới rảnh.', mood: 2, signals: [] },
    ],
  },
  {
    id: 'KH-0101',
    line: 'CT',
    price: 0.025,
    previousAgents: [],
    phone: '0900000101',
    name: 'Cô Diệu',
    from: 'Anh Khoa giới thiệu',
    carer: 'Lan',
    story: 'Thuê nhà rộng cho gia đình ba thế hệ.',
    when: '3 tháng',
    loan: 'Không vay',
    hist: [
      { date: sampleDate(20, 10), who: 'Lan', channel: 'Gọi', said: 'Cô cần chỗ rộng cho ông bà.', mood: 2, signals: [] },
      {
        date: sampleDate(2, 11),
        who: 'Lan',
        channel: 'Gặp',
        said: 'Vườn này ông bà thích lắm.',
        mood: 3,
        signals: ['appointment', 'viewed'],
      },
      { date: sampleDate(27, 11), who: 'Lan', channel: 'Gặp', said: 'Cô giữ căn này.', mood: 3, signals: ['deposit'] },
      { date: sampleDate(9, 12), who: 'Lan', channel: 'Gặp', said: 'Ký xong rồi con.', mood: 3, signals: ['signed'] },
    ],
  },
];

/* The three business lines: MB = sales, CT = rentals, HS = homestay. Prices are invented, in billions of dong. */
var BUSINESS_LINES = [
  { id: 'MB', name: 'Mua bán', description: 'Nhà đất có sổ', priceRange: [2.4, 5.5] },
  { id: 'CT', name: 'Cho thuê', description: 'Nhà thuê', priceRange: [0.006, 0.02] },
  { id: 'HS', name: 'Homestay', description: 'Quản lý nhà cho chủ', priceRange: [0.002, 0.006] },
];

/* Staff: name | team | business line | days worked | sample strength */
var STAFF =
  'Lan|1|MB|430|95,Minh|1|MB|240|0,Thảo|1|CT|45|62,Hùng|1|MB|125|5,Duy|1|CT|310|70,An|1|MB|150|55,Bình|1|MB|520|80,Châu|1|HS|98|75,Phát|1|MB|400|85,Quân|1|HS|200|50,Tú|1|MB|300|30,Khang|1|CT|160|25'
    .split(',')
    .map(function (x) {
      x = x.split('|');
      return { name: x[0], team: +x[1], line: x[2], joinedOn: new Date(TODAY - x[3] * 864e5), leftOn: null, sampleStrength: x[4] / 100 };
    });

var STAFF_BY_NAME = {};

STAFF.forEach(function (p) {
  STAFF_BY_NAME[p.name] = p;
});

[
  ['Tú', sampleDate(1, 12), 'Chuyển về quê'],
  ['Khang', sampleDate(14, 12), 'Chuyển nghề'],
].forEach(function (x) {
  STAFF_BY_NAME[x[0]].leftOn = x[1];
  STAFF_BY_NAME[x[0]].leftReason = x[2];
});

/* Commission by business line. INVENTED: the owner has not confirmed it. The agent who sells takes the whole share of the agents. */
var COMMISSION_RATES = { MB: 1.5, CT: 1, HS: 20 },
  COMMISSION_CONFIRMED = {},
  COMMISSION_UNITS = { MB: '% giá bán', CT: ' tháng tiền thuê', HS: '% tiền khách ở' };

/* The customer pays the fee to the company. Of every 100 this much goes to the agents, and the company keeps the rest.
   PROPOSED by the team until the owner decides; AGENT_SHARES_DECIDED says for which lines she did. */
var AGENT_SHARES = { MB: 50, CT: 50, HS: 30 },
  AGENT_SHARES_DECIDED = {};

/* Homes (invented). A deposit or signature holds one home; customers who are only looking may share one. */
var HOMES = [];

/* Who looked at which phone number */
var PHONE_VIEWS = [{ date: sampleDate(18, 12), who: 'Minh', customerId: 'KH-0148', text: 'Xem số để gọi' }];

/* Someone who signed in as an agent gets only their own part of the book. isOwnOnly is true then, and nothing here may be read as the whole company. */
var SCOPE = { isOwnOnly: false };

/* Customers who moved to another agent and put down money. They have no name, phone or story. Only the commission of the earlier agent
   and the question whether a home is held read them. They stand apart from CUSTOMERS, so no list, count or search meets them and none is ever sent. */
var MOVED_CUSTOMERS = [];
export {
  SCOPE,
  MOVED_CUSTOMERS,
  PHONE_VIEWS,
  HOMES,
  BUSINESS_LINES,
  COMMISSION_RATES,
  COMMISSION_UNITS,
  COMMISSION_CONFIRMED,
  AGENT_SHARES,
  AGENT_SHARES_DECIDED,
  CUSTOMERS,
  STAFF_BY_NAME,
  STAFF,
};
