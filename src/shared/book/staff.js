import { TODAY } from './clock.js';
import { cua, dangCham, days, duan, ngayCo, quaHan, stageOf } from './customers.js';
import { MA, NS } from './records.js';

/* ======= Thang đo tiềm năng: 5 việc trong 90 ngày, ai cũng xem được ======= */
var TU90 = new Date(TODAY - 90 * 864e5);

function thang(ten) {
  var a = cua(ten),
    moi = a.filter(function (c) {
      return c.hist[0].d >= TU90;
    }),
    dang = a.filter(dangCham),
    goi = a.filter(function (c) {
      return stageOf(c) >= 1;
    });
  var pt = function (x, y) {
    return y ? Math.round((100 * x) / y) : 0;
  };
  var g24 = pt(
      moi.filter(function (c) {
        var l = c.hist.filter(function (h) {
          return h.k !== 'Tự động' && h.k !== 'Bàn giao';
        })[0];
        return l && days(c.hist[0].d, l.d) <= 1;
      }).length,
      moi.length,
    ),
    giu = pt(
      dang.filter(function (c) {
        return !quaHan(c);
      }).length,
      dang.length,
    ),
    hoi = pt(
      goi.filter(function (c) {
        return c.when && c.loan;
      }).length,
      goi.length,
    );
  var xem = a.filter(function (c) {
      return ngayCo(c, 'xem') >= TU90;
    }).length,
    coc = a.filter(function (c) {
      return ngayCo(c, 'coc') >= TU90;
    }).length;
  return [
    { t: 'Gọi khách mới trong 1 ngày', v: g24 + '%', m: '80%', ok: g24 >= 80, x: 'Mở sổ lúc 8 giờ sáng, gọi khách mới trước.' },
    { t: 'Không để khách quá hạn gọi lại', v: giu + '%', m: '70%', ok: giu >= 70, x: 'Gọi lại các khách đang im, mỗi ngày 3 người.' },
    { t: 'Hỏi đủ: cần nhà khi nào, ngân sách', v: hoi + '%', m: '60%', ok: hoi >= 60, x: 'Hỏi 2 câu này ngay trong cuộc gọi đầu.' },
    { t: 'Dẫn khách đi xem nhà', v: xem + ' khách', m: '3 khách', ok: xem >= 3, x: 'Chọn 2 khách đã liên hệ, hẹn xem cuối tuần.' },
    { t: 'Có khách đặt cọc', v: coc + ' khách', m: '1 khách', ok: coc >= 1, x: 'Nhờ chủ công ty đi cùng buổi xem tới.' },
  ];
}

function diem(ten) {
  return thang(ten).filter(function (x) {
    return x.ok;
  }).length;
}

var MUC = [
  { k: 'cao', t: 'Tiềm năng cao', z: 'inf' },
  { k: 'co', t: 'Có tiềm năng', z: 'inf' },
  { k: 'kem', t: 'Cần kèm thêm', z: 'warn' },
  { k: 'giup', t: 'Cần giúp', z: 'sos' },
  { k: 'moi', t: 'Mới vào', z: 'warn' },
];

function muc(ten) {
  var d = diem(ten);
  if (MA[ten] && ngayLam(MA[ten]) < 90) return MUC[4];
  return MUC[d >= 4 ? 0 : d === 3 ? 1 : d === 2 ? 2 : 3];
}

function ngayLam(p) {
  return days(p.vao, p.nghi || TODAY);
}

/* Mảng chính của một người: nơi họ có nhiều khách nhất */
function daChinh(ten) {
  var m = {};
  cua(ten).forEach(function (c) {
    if (c.da) m[c.da] = (m[c.da] || 0) + 1;
  });
  var k = Object.keys(m).sort(function (a, b) {
    return m[b] - m[a];
  })[0];
  return duan(k || (MA[ten] || {}).da);
}

function dangLam() {
  return NS.filter(function (p) {
    return !p.nghi;
  });
}
export { MUC, daChinh, dangLam, diem, muc, ngayLam, thang };
