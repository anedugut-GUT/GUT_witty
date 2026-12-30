import { TODAY } from './clock.js';
import { stageOf } from './customers.js';
import { findHome } from './homes.js';
import { dayText } from './visits.js';
import { HOMES, BUSINESS_LINES, CUSTOMERS, STAFF_BY_NAME, STAFF } from './records.js';

/* Adds invented customers up to 50. The result is always the same. */
var seed = 20261221;

function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function pickOne(a) {
  return a[Math.floor(random() * a.length)];
}

var MALE_NAMES = [
    'Bảo',
    'Đức',
    'Hào',
    'Hiển',
    'Kha',
    'Lâm',
    'Lộc',
    'Nghĩa',
    'Nhân',
    'Phúc',
    'Sang',
    'Tài',
    'Thịnh',
    'Toàn',
    'Tùng',
    'Văn',
    'Vinh',
    'Bách',
    'Định',
    'Hiệp',
  ],
  FEMALE_NAMES = [
    'Cúc',
    'Giang',
    'Hằng',
    'Hương',
    'Lam',
    'Liên',
    'Oanh',
    'Quế',
    'Sen',
    'Thơ',
    'Thủy',
    'Trinh',
    'Tuyết',
    'Xuân',
    'Ánh',
    'Diễm',
    'Dung',
    'Hồng',
    'Mơ',
    'Phượng',
  ],
  MALE_MIDDLE_NAMES = ['Quốc', 'Hữu', 'Đình', 'Gia', 'Thành', 'Trọng', 'Minh', 'Công', 'Xuân', 'Hoàng', 'Nhật', 'Thế'],
  FEMALE_MIDDLE_NAMES = ['Thu', 'Ngọc', 'Bích', 'Mỹ', 'Kim', 'Thanh'];

var SOURCES = ['Fanpage', 'Zalo', 'Trang web', 'Người quen giới thiệu', 'Khách vãng lai'],
  QUOTES = [
    ['Anh chị đang tìm chỗ ở lâu dài.', 'Cho xem giá trước nhé.', 'Nhà mình cần gần trường.'],
    ['Thứ bảy mình rảnh, hẹn xem nhé.', 'Chiều chủ nhật qua xem được.'],
    ['Căn này sáng, thích.', 'Đường vào hơi nhỏ.', 'Nhà thoáng, ưng.'],
    ['Giữ căn này nhé.'],
    ['Ký xong rồi, cảm ơn em.'],
  ];

var madeCount = 0,
  usedNames = {},
  nameTries = 0;

function addSampleCustomer(p, ageDays, stepCount, quietFor, previousAgent) {
  var isWoman = random() < 0.5,
    name;
  do {
    name = isWoman
      ? 'Chị ' + pickOne(FEMALE_MIDDLE_NAMES) + ' ' + pickOne(FEMALE_NAMES)
      : 'Anh ' + pickOne(MALE_MIDDLE_NAMES) + ' ' + pickOne(MALE_NAMES);
  } while (usedNames[name] && ++nameTries < 9999);
  usedNames[name] = 1;
  madeCount++;
  var line = random() < 0.82 ? p.line : pickOne(['MB', 'CT', 'HS']),
    lineInfo = BUSINESS_LINES.filter(function (x) {
      return x.id === line;
    })[0],
    rounding = line === 'MB' ? 10 : 2000,
    price = Math.round((lineInfo.priceRange[0] + random() * (lineInfo.priceRange[1] - lineInfo.priceRange[0])) * rounding) / rounding,
    loanAnswer = line === 'MB' ? pickOne(['30%', '50%', '70%', 'Không vay']) : 'Không vay';
  var firstDay = new Date(TODAY - ageDays * 864e5),
    hist = [
      { date: firstDay, who: 'Hệ thống', channel: 'Tự động', said: '', mood: 0, signals: [], note: 'Khách để lại số, giao cho ' + p.name },
    ],
    askedBoth = stepCount >= 2;
  if (stepCount > 0) {
    var firstDelay = random() < 0.5 + p.sampleStrength * 0.5 ? Math.round(random()) : 2 + Math.floor(random() * 4),
      a = Math.min(ageDays - quietFor, firstDelay),
      n = stepCount,
      stepSignals = [[], ['appointment'], ['viewed'], loanAnswer === 'Không vay' ? ['deposit'] : ['deposit', 'loan'], ['signed']];
    for (var i = 0; i < n; i++) {
      var dayOffset = n === 1 ? a : Math.round(a + ((ageDays - quietFor - a) * i) / (n - 1));
      if (n === 1) dayOffset = ageDays - quietFor;
      hist.push({
        date: new Date(+firstDay + dayOffset * 864e5),
        who: previousAgent && i < n / 2 ? previousAgent : p.name,
        channel: i ? pickOne(['Gặp', 'Zalo', 'Gọi']) : 'Gọi',
        said: pickOne(QUOTES[i]),
        mood: i > 2 ? 3 : random() < 0.12 ? 1 : 2,
        signals: stepSignals[i],
      });
    }
  }
  CUSTOMERS.push({
    id: 'KH-1' + ('00' + madeCount).slice(-3),
    line: line,
    price: price,
    previousAgents: previousAgent ? [previousAgent] : [],
    phone: '0900001' + ('00' + madeCount).slice(-3),
    name: name,
    from: pickOne(SOURCES),
    carer: p.name,
    story: stepCount ? 'Đang tìm ' + lineInfo.description.toLowerCase() + '.' : 'Mới để lại số, chưa ai nói chuyện.',
    when: askedBoth ? pickOne(['Ngay', '3 tháng', '6 tháng']) : '',
    loan: askedBoth ? loanAnswer : '',
    hist: hist,
  });
}

STAFF.forEach(function (p) {
  if (p.name === 'Minh') return;
  var g = p.sampleStrength,
    daysWorked = Math.round((TODAY - p.joinedOn) / 864e5),
    n = p.leftOn ? 0 : p.name === 'Lan' ? 2 : p.name === 'Thảo' ? 3 : 4,
    finished = !p.leftOn && g >= 0.7 && p.name !== 'Lan' ? 1 : 0;
  n -= finished;
  for (var i = 0; i < n; i++) {
    var ageDays = Math.min(daysWorked, 3 + Math.floor(random() * 85)),
      b = random() < 0.5 + g * 0.5 ? 1 : 0;
    if (b && random() < 0.35 + g * 0.5) b = 2;
    if (b === 2 && random() < 0.4 + g * 0.5) b = 3;
    if (b === 3 && random() < 0.12 + g * 0.4 && ageDays > 15) b = 4;
    if (p.name === 'Hùng') b = Math.min(b, 1);
    addSampleCustomer(
      p,
      ageDays,
      b,
      b ? Math.min(ageDays, Math.floor(random() * (g > 0.65 ? 7 : g > 0.4 ? 13 : 34)) + (g < 0.1 ? 9 : 0)) : 0,
    );
  }
  if (finished) {
    var quietFor = 24 + Math.floor(random() * 45);
    addSampleCustomer(p, Math.min(daysWorked, quietFor + 22 + Math.floor(random() * 10)), 5, quietFor);
  }
});

/* Customers of agents who left and still wait for someone new */

addSampleCustomer(STAFF_BY_NAME['Tú'], 40, 3, 21);

addSampleCustomer(STAFF_BY_NAME['Tú'], 35, 3, 22);

addSampleCustomer(STAFF_BY_NAME['Tú'], 38, 2, 23);

addSampleCustomer(STAFF_BY_NAME['Khang'], 30, 2, 9);

[
  ['Tú', 48],
  ['Tú', 75],
  ['Khang', 55],
].forEach(function (x) {
  addSampleCustomer(STAFF_BY_NAME[x[0]], x[1] + 30, 5, x[1]);
});

(function () {
  var counts = { MB: 0, CT: 0, HS: 0 },
    openHomes = {},
    directions = ['Đông', 'Nam', 'Đông Nam', 'Tây Bắc', 'Bắc'],
    staff = STAFF.filter(function (p) {
      return !p.leftOn;
    });
  function addHome(line, price) {
    var i = ++counts[line],
      k = HOMES.length,
      x = {
        id: line + '-' + ('0' + i).slice(-2),
        line: line,
        price: price,
        rooms: line === 'HS' ? 1 + (k % 3) : 2 + (k % 3),
        wc: 1 + (k % 3),
        direction: directions[k % 5],
        foundBy: staff[k % staff.length].name,
      };
    var q = ['Gò Vấp', 'Bình Thạnh', 'Tân Bình', 'Phú Nhuận', 'Thủ Đức', 'Quận 7'][k % 6];
    x.toilet = x.wc;
    x.name =
      (line === 'MB'
        ? ['Nhà hẻm', 'Nhà phố', 'Nhà góc hẻm'][k % 3]
        : line === 'CT'
          ? ['Căn 1 phòng', 'Nhà nguyên căn'][k % 2]
          : 'Homestay') +
      ' · ' +
      q;
    if (line === 'CT' && k % 2 === 0) {
      x.rooms = 1;
      x.wc = x.toilet = 1;
    }
    x.district = q;
    x.step = 2;
    x.agent = x.foundBy;
    x.recordedOn = new Date(TODAY - (6 + (k % 9)) * 864e5);
    x.photos = ['mẫu', 'mẫu', 'mẫu', 'mẫu'];
    x.ownerPrice = line === 'MB' ? price : '';
    x.rent = line === 'CT' ? Math.round(price * 2000) / 2 : '';
    x.furniture = ['Cơ bản', 'Đầy đủ', 'Không có'][k % 3];
    x.viewingHours = ['Sau 17 giờ', 'Cuối tuần', '9 đến 17 giờ'][k % 3];
    x.location = q + ' (vị trí mẫu)';
    x.area = 32 + ((k * 7) % 48);
    x.floors = 1 + (k % 3);
    // The name and the frontage tell the same story: "Nhà phố" is on the street, the others are in an alley.
    x.frontage = line === 'MB' ? ['Hẻm 3m', 'Mặt tiền', 'Hẻm 5m'][k % 3] : ['Hẻm 3m', 'Hẻm 5m', 'Mặt tiền'][k % 3];
    x.papersSeen = 'Có';
    x.titleHolder = line === 'MB' ? 'Chủ nhà đứng tên' : '';
    x.mortgage = line === 'MB' ? (k % 5 === 4 ? 'Đang thế chấp' : 'Không') : '';
    // The first home waits for the planning office, as in the sample of the server.
    x.planningStatus = line === 'MB' ? (x.id === 'MB-01' ? 'Đang chờ kết quả' : 'Không vướng') : '';
    x.planningCheckedOn = x.planningStatus === 'Không vướng' ? dayText(x.recordedOn) : '';
    x.floorPrice = line === 'MB' ? Math.round(price * 9.6) / 10 : '';
    x.leaseTerm = line === 'CT' ? ['6 tháng', '12 tháng'][k % 2] : '';
    x.deposit = line === 'CT' ? ['1 tháng', '2 tháng'][k % 2] : '';
    x.beds = line === 'HS' ? 2 + (k % 4) : '';
    x.nightlyPrice = line === 'HS' ? [0.6, 0.8, 0.9, 1.2][k % 4] : '';
    if (line === 'CT') x.floorPrice = Math.floor(x.rent * 1.9) / 2;
    if (line === 'HS') x.floorPrice = Math.round(x.nightlyPrice * 900);
    x.amenities = line === 'HS' ? 'Wifi, máy lạnh' : '';
    x.history = [
      { date: x.recordedOn, who: x.agent, text: 'Ghi căn tại nhà, đủ 5 thông tin' },
      { date: x.recordedOn, who: 'Chủ công ty', text: 'Đã xem giấy tờ bản gốc, cho chào' },
    ];
    HOMES.push(x);
    return x;
  }
  CUSTOMERS.forEach(function (c) {
    var s = stageOf(c);
    if (s < 2) return;
    var x;
    if (s >= 4) x = addHome(c.line, c.price);
    else {
      x = openHomes[c.line];
      if (x && x.viewers < 2) x.viewers++;
      else {
        x = addHome(c.line, c.price);
        x.viewers = 1;
        openHomes[c.line] = x;
      }
      c.price = x.price;
    }
    c.homeId = x.id;
    if (s >= 5) x.step = 4;
    else if (s >= 2) x.step = Math.max(x.step, 3);
    if (s >= 4) {
      x.agent = STAFF.filter(function (p) {
        return p.name === c.carer && !p.leftOn;
      }).length
        ? c.carer
        : x.agent;
    }
  });
  [addHome('MB', 3.1), addHome('HS', 0.003)].forEach(function (x, i) {
    x.step = 1;
    x.papersSeen = 'Chưa';
    x.planningStatus = i ? '' : 'Đang chờ kết quả';
    x.planningCheckedOn = '';
    x.agent = i ? 'Châu' : 'Minh';
    x.history = [
      { date: x.recordedOn, who: x.agent, text: 'Ghi căn tại nhà, đủ 5 thông tin' },
      { date: x.recordedOn, who: x.agent, text: 'Gửi kiểm giấy tờ' },
    ];
  });
  addHome('CT', 0.008);
  CUSTOMERS.forEach(function (c) {
    c.consent = { channel: c.from === 'Zalo' ? 'Zalo' : 'Gọi', date: c.hist[0].date };
  });
})();

(function () {
  var OWNER_QUOTES = [
      ['Nhà @ để trống, muốn cho khách ở ngắn ngày.', 'Công ty lấy phí thế nào em?', '@ ở tỉnh, cần người trông nhà giúp.'],
      ['Thứ bảy em qua xem nhà giúp @ nhé.', 'Chiều chủ nhật em ghé khảo sát được.'],
      ['Giá một đêm vậy là hợp lý.', 'Sân hơi nhỏ, @ lo khó đón khách.', 'Công ty lo dọn phòng thì @ yên tâm.'],
      ['@ đồng ý giao công ty quản lý.'],
      ['Ký xong rồi, nhờ em lo nhà giúp @.'],
    ],
    usedHomes = {};
  function fillName(c, t) {
    var x = c.name.split(' ')[0];
    return t.replace(/@/g, function (_, i) {
      return i ? x.toLowerCase() : x;
    });
  }
  CUSTOMERS.forEach(function (c) {
    if (c.line !== 'HS') return;
    if (c.homeId) {
      if (usedHomes[c.homeId]) {
        var m = findHome(c.homeId),
          n = {};
        for (var k in m) n[k] = m[k];
        n.id =
          'HS-' +
          (
            '0' +
            (HOMES.filter(function (x) {
              return x.line === 'HS';
            }).length +
              1)
          ).slice(-2);
        n.photos = m.photos.slice();
        n.history = m.history.slice();
        n.agent = STAFF_BY_NAME[c.carer].leftOn ? m.agent : c.carer;
        HOMES.push(n);
        c.homeId = n.id;
      }
      usedHomes[c.homeId] = 1;
    }
    c.hist.forEach(function (hist) {
      if (!hist.said) return;
      QUOTES.forEach(function (a, i) {
        var j = a.indexOf(hist.said);
        if (j >= 0 && !hist.replaced) {
          hist.replaced = 1;
          hist.said = fillName(c, OWNER_QUOTES[i][j]);
        }
      });
      delete hist.replaced;
    });
    if (stageOf(c) > 0) c.story = 'Chủ nhà. Có nhà trống, muốn giao công ty quản lý homestay.';
    if (c.loan) {
      var x = findHome(c.homeId);
      c.loan = x.nightlyPrice ? (x.nightlyPrice * 1000).toLocaleString('vi-VN') + ' nghìn/đêm' : 'Đã nói giá';
    }
  });
  HOMES.forEach(function (x) {
    if (x.line === 'HS')
      x.history.forEach(function (hist) {
        hist.text = hist.text.replace('cho chào', 'đủ điều kiện nhận quản lý');
      });
    /* a closed home cannot still be mortgaged */
    if (x.step >= 4 && x.mortgage === 'Đang thế chấp') x.mortgage = 'Không';
  });
})();
