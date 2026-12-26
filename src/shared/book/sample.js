import { TODAY } from './clock.js';
import { stageOf } from './customers.js';
import { canNha } from './homes.js';
import { CAN, DA, KH, MA, NS } from './records.js';

/* ======= Khách giả định sinh thêm cho đủ 50, luôn ra cùng một kết quả ======= */
var hat = 20261221;

function R() {
  hat = (hat + 0x6d2b79f5) | 0;
  var t = Math.imul(hat ^ (hat >>> 15), 1 | hat);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function pick(a) {
  return a[Math.floor(R() * a.length)];
}

var TN = [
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
  TU = [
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
  DEM_N = ['Quốc', 'Hữu', 'Đình', 'Gia', 'Thành', 'Trọng', 'Minh', 'Công', 'Xuân', 'Hoàng', 'Nhật', 'Thế'],
  DEM_U = ['Thu', 'Ngọc', 'Bích', 'Mỹ', 'Kim', 'Thanh'];

var NGUON = ['Fanpage', 'Zalo', 'Trang web', 'Người quen giới thiệu', 'Khách vãng lai'],
  LOI = [
    ['Anh chị đang tìm chỗ ở lâu dài.', 'Cho xem giá trước nhé.', 'Nhà mình cần gần trường.'],
    ['Thứ bảy mình rảnh, hẹn xem nhé.', 'Chiều chủ nhật qua xem được.'],
    ['Căn này sáng, thích.', 'Đường vào hơi nhỏ.', 'Nhà thoáng, ưng.'],
    ['Giữ căn này nhé.'],
    ['Ký xong rồi, cảm ơn em.'],
  ];

var so = 0,
  daco = {},
  thuTen = 0;

function sinh(p, tuoi, buoc, im, truoc) {
  var u = R() < 0.5,
    ten;
  do {
    ten = u ? 'Chị ' + pick(DEM_U) + ' ' + pick(TU) : 'Anh ' + pick(DEM_N) + ' ' + pick(TN);
  } while (daco[ten] && ++thuTen < 9999);
  daco[ten] = 1;
  so++;
  var da = R() < 0.82 ? p.da : pick(['MB', 'CT', 'HS']),
    dd = DA.filter(function (x) {
      return x.id === da;
    })[0],
    vong = da === 'MB' ? 10 : 2000,
    gia = Math.round((dd.g[0] + R() * (dd.g[1] - dd.g[0])) * vong) / vong,
    vayTien = da === 'MB' ? pick(['30%', '50%', '70%', 'Không vay']) : 'Không vay';
  var d0 = new Date(TODAY - tuoi * 864e5),
    h = [{ d: d0, who: 'Hệ thống', k: 'Tự động', said: '', mood: 0, sig: [], note: 'Khách để lại số, giao cho ' + p.ten }],
    hoi = buoc >= 2;
  if (buoc > 0) {
    var cham = R() < 0.5 + p._g * 0.5 ? Math.round(R()) : 2 + Math.floor(R() * 4),
      a = Math.min(tuoi - im, cham),
      n = buoc,
      S5 = [[], ['hen'], ['xem'], vayTien === 'Không vay' ? ['coc'] : ['coc', 'vay'], ['ky']];
    for (var i = 0; i < n; i++) {
      var ng = n === 1 ? a : Math.round(a + ((tuoi - im - a) * i) / (n - 1));
      if (n === 1) ng = tuoi - im;
      h.push({
        d: new Date(+d0 + ng * 864e5),
        who: truoc && i < n / 2 ? truoc : p.ten,
        k: i ? pick(['Gặp', 'Zalo', 'Gọi']) : 'Gọi',
        said: pick(LOI[i]),
        mood: i > 2 ? 3 : R() < 0.12 ? 1 : 2,
        sig: S5[i],
      });
    }
  }
  KH.push({
    id: 'KH-1' + ('00' + so).slice(-3),
    da: da,
    gia: gia,
    truoc: truoc ? [truoc] : [],
    sdt: '0900001' + ('00' + so).slice(-3),
    name: ten,
    from: pick(NGUON),
    carer: p.ten,
    story: buoc ? 'Đang tìm ' + dd.loai.toLowerCase() + '.' : 'Mới để lại số, chưa ai nói chuyện.',
    when: hoi ? pick(['Ngay', '3 tháng', '6 tháng']) : '',
    loan: hoi ? vayTien : '',
    hist: h,
  });
}

NS.forEach(function (p) {
  if (p.ten === 'Minh') return;
  var g = p._g,
    lam = Math.round((TODAY - p.vao) / 864e5),
    n = p.nghi ? 0 : p.ten === 'Lan' ? 2 : p.ten === 'Thảo' ? 3 : 4,
    xong = !p.nghi && g >= 0.7 && p.ten !== 'Lan' ? 1 : 0;
  n -= xong;
  for (var i = 0; i < n; i++) {
    var tuoi = Math.min(lam, 3 + Math.floor(R() * 85)),
      b = R() < 0.5 + g * 0.5 ? 1 : 0;
    if (b && R() < 0.35 + g * 0.5) b = 2;
    if (b === 2 && R() < 0.4 + g * 0.5) b = 3;
    if (b === 3 && R() < 0.12 + g * 0.4 && tuoi > 15) b = 4;
    if (p.ten === 'Hùng') b = Math.min(b, 1);
    sinh(p, tuoi, b, b ? Math.min(tuoi, Math.floor(R() * (g > 0.65 ? 7 : g > 0.4 ? 13 : 34)) + (g < 0.1 ? 9 : 0)) : 0);
  }
  if (xong) {
    var im = 24 + Math.floor(R() * 45);
    sinh(p, Math.min(lam, im + 22 + Math.floor(R() * 10)), 5, im);
  }
});

/* Khách của người đã nghỉ: Nam, Uyên đã giao xong; Tú, Khang còn chờ */

sinh(MA['Tú'], 40, 3, 21);

sinh(MA['Tú'], 35, 3, 22);

sinh(MA['Tú'], 38, 2, 23);

sinh(MA['Khang'], 30, 2, 9);

[
  ['Tú', 48],
  ['Tú', 75],
  ['Khang', 55],
].forEach(function (x) {
  sinh(MA[x[0]], x[1] + 30, 5, x[1]);
});

(function () {
  var dem = { MB: 0, CT: 0, HS: 0 },
    cho = {},
    H = ['Đông', 'Nam', 'Đông Nam', 'Tây Bắc', 'Bắc'],
    NG = NS.filter(function (p) {
      return !p.nghi;
    });
  function them(da, gia) {
    var i = ++dem[da],
      k = CAN.length,
      x = {
        id: da + '-' + ('0' + i).slice(-2),
        da: da,
        gia: gia,
        phong: da === 'HS' ? 1 + (k % 3) : 2 + (k % 3),
        wc: 1 + (k % 3),
        huong: H[k % 5],
        tim: NG[k % NG.length].ten,
      };
    var q = ['Gò Vấp', 'Bình Thạnh', 'Tân Bình', 'Phú Nhuận', 'Thủ Đức', 'Quận 7'][k % 6];
    x.toilet = x.wc;
    x.ten =
      (da === 'MB' ? ['Nhà hẻm', 'Nhà phố', 'Nhà góc hẻm'][k % 3] : da === 'CT' ? ['Căn 1 phòng', 'Nhà nguyên căn'][k % 2] : 'Homestay') +
      ' · ' +
      q;
    if (da === 'CT' && k % 2 === 0) {
      x.phong = 1;
      x.wc = x.toilet = 1;
    }
    x.quan = q;
    x.st = 2;
    x.phu = x.tim;
    x.ngay = new Date(TODAY - (6 + (k % 9)) * 864e5);
    x.hinh = ['mẫu', 'mẫu', 'mẫu', 'mẫu'];
    x.giaChu = da === 'MB' ? gia : '';
    x.giaThue = da === 'CT' ? Math.round(gia * 2000) / 2 : '';
    x.noiThat = ['Cơ bản', 'Đầy đủ', 'Không có'][k % 3];
    x.gioXem = ['Sau 17 giờ', 'Cuối tuần', '9 đến 17 giờ'][k % 3];
    x.viTri = q + ' (vị trí mẫu)';
    x.dt = 32 + ((k * 7) % 48);
    x.tang = 1 + (k % 3);
    x.mat = ['Hẻm 3m', 'Hẻm 5m', 'Mặt tiền'][k % 3];
    x.soGoc = 'Có';
    x.dungTen = da === 'MB' ? 'Chủ nhà đứng tên' : '';
    x.theChap = da === 'MB' ? (k % 5 === 4 ? 'Đang thế chấp' : 'Không') : '';
    x.giaSan = da === 'MB' ? Math.round(gia * 9.6) / 10 : '';
    x.han = da === 'CT' ? ['6 tháng', '12 tháng'][k % 2] : '';
    x.coc = da === 'CT' ? ['1 tháng', '2 tháng'][k % 2] : '';
    x.giuong = da === 'HS' ? 2 + (k % 4) : '';
    x.giaDem = da === 'HS' ? [0.6, 0.8, 0.9, 1.2][k % 4] : '';
    if (da === 'CT') x.giaSan = Math.floor(x.giaThue * 1.9) / 2;
    if (da === 'HS') x.giaSan = Math.round(x.giaDem * 900);
    x.tienNghi = da === 'HS' ? 'Wifi, máy lạnh' : '';
    x.ls = [
      { d: x.ngay, who: x.phu, t: 'Ghi căn tại nhà, đủ 5 thông tin' },
      { d: x.ngay, who: 'Chủ công ty', t: 'Đã xem giấy tờ bản gốc, cho chào' },
    ];
    CAN.push(x);
    return x;
  }
  KH.forEach(function (c) {
    var s = stageOf(c);
    if (s < 2) return;
    var x;
    if (s >= 4) x = them(c.da, c.gia);
    else {
      x = cho[c.da];
      if (x && x.n < 2) x.n++;
      else {
        x = them(c.da, c.gia);
        x.n = 1;
        cho[c.da] = x;
      }
      c.gia = x.gia;
    }
    c.can = x.id;
    if (s >= 5) x.st = 4;
    else if (s >= 2) x.st = Math.max(x.st, 3);
    if (s >= 4) {
      x.phu = NS.filter(function (p) {
        return p.ten === c.carer && !p.nghi;
      }).length
        ? c.carer
        : x.phu;
    }
  });
  [them('MB', 3.1), them('HS', 0.003)].forEach(function (x, i) {
    x.st = 1;
    x.soGoc = 'Chưa';
    x.phu = i ? 'Châu' : 'Minh';
    x.ls = [
      { d: x.ngay, who: x.phu, t: 'Ghi căn tại nhà, đủ 5 thông tin' },
      { d: x.ngay, who: x.phu, t: 'Gửi kiểm giấy tờ' },
    ];
  });
  them('CT', 0.008);
  KH.forEach(function (c) {
    c.dongY = { kenh: c.from === 'Zalo' ? 'Zalo' : 'Gọi', d: c.hist[0].d };
  });
})();

(function () {
  var LOI_HS = [
      ['Nhà @ để trống, muốn cho khách ở ngắn ngày.', 'Công ty lấy phí thế nào em?', '@ ở tỉnh, cần người trông nhà giúp.'],
      ['Thứ bảy em qua xem nhà giúp @ nhé.', 'Chiều chủ nhật em ghé khảo sát được.'],
      ['Giá một đêm vậy là hợp lý.', 'Sân hơi nhỏ, @ lo khó đón khách.', 'Công ty lo dọn phòng thì @ yên tâm.'],
      ['@ đồng ý giao công ty quản lý.'],
      ['Ký xong rồi, nhờ em lo nhà giúp @.'],
    ],
    co = {};
  function goi(c, t) {
    var x = c.name.split(' ')[0];
    return t.replace(/@/g, function (_, i) {
      return i ? x.toLowerCase() : x;
    });
  }
  KH.forEach(function (c) {
    if (c.da !== 'HS') return;
    if (c.can) {
      if (co[c.can]) {
        var m = canNha(c.can),
          n = {};
        for (var k in m) n[k] = m[k];
        n.id =
          'HS-' +
          (
            '0' +
            (CAN.filter(function (x) {
              return x.da === 'HS';
            }).length +
              1)
          ).slice(-2);
        n.hinh = m.hinh.slice();
        n.ls = m.ls.slice();
        n.phu = MA[c.carer].nghi ? m.phu : c.carer;
        CAN.push(n);
        c.can = n.id;
      }
      co[c.can] = 1;
    }
    c.hist.forEach(function (h) {
      if (!h.said) return;
      LOI.forEach(function (a, i) {
        var j = a.indexOf(h.said);
        if (j >= 0 && !h._hs) {
          h._hs = 1;
          h.said = goi(c, LOI_HS[i][j]);
        }
      });
      delete h._hs;
    });
    if (stageOf(c) > 0) c.story = 'Chủ nhà. Có nhà trống, muốn giao công ty quản lý homestay.';
    if (c.loan) {
      var x = canNha(c.can);
      c.loan = x.giaDem ? (x.giaDem * 1000).toLocaleString('vi-VN') + ' nghìn/đêm' : 'Đã nói giá';
    }
  });
  CAN.forEach(function (x) {
    if (x.da === 'HS')
      x.ls.forEach(function (h) {
        h.t = h.t.replace('cho chào', 'đủ điều kiện nhận quản lý');
      });
    /* căn đã chốt thì không thể còn thế chấp */
    if (x.st >= 4 && x.theChap === 'Đang thế chấp') x.theChap = 'Không';
  });
})();
