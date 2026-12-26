import { TODAY } from './clock.js';
import { tien } from './commission.js';
import { duan, stageOf } from './customers.js';
import { GHIM, TANH, anhNha } from './home-pictures.js';
import { CAN, KH } from './records.js';
import { BAT, tenCST } from './steps.js';

function giaCan(c) {
  if (!c.gia) return '';
  if (c.da === 'CT') return tien(c.gia) + '/tháng';
  if (c.da === 'HS') return tien(c.gia) + '/kỳ ở';
  return tien(c.gia);
}

function canThieu(x) {
  return BAT.filter(function (b) {
    var v = x[b[0]];
    return b[0] === 'hinh' ? !(v && v.length) : !v;
  }).map(function (b) {
    return b[1];
  });
}

function canNha(id) {
  return (
    CAN.filter(function (x) {
      return x.id === id;
    })[0] || { id: '', ten: 'Chưa chọn căn', da: '', st: -1 }
  );
}

function giaNha(x) {
  if (x.da === 'HS') return x.giaDem ? (x.giaDem * 1000).toLocaleString('vi-VN') + ' nghìn/đêm' : 'Chưa ghi giá';
  return x.gia ? giaCan(x) : 'Chưa ghi giá';
}

function khuCan(x) {
  return x.quan || (x.viTri ? 'Đã lưu vị trí' : 'Chưa ghi khu vực');
}

function nhanKhu(x) {
  return (
    '<span style="position:absolute;left:0;top:0;display:inline-flex;align-items:center;gap:4px;background:#1F5FA8;color:#fff;font-size:12px;font-weight:700;padding:5px 9px;border-radius:0 0 10px 0">' +
    GHIM +
    String(khuCan(x)).replace(/</g, '&lt;') +
    '</span>'
  );
}

function tomCan(x) {
  return [
    [x.phong, 'phòng'],
    [x.toilet, 'toilet'],
    [x.dt ? x.dt + ' m²' : '—', 'diện tích'],
    [x.huong || '—', 'hướng'],
  ]
    .map(function (a) {
      return (
        '<span style="flex:1;min-width:0;text-align:center"><b style="display:block;font-size:15px">' +
        a[0] +
        '</b><span style="font-size:12px;color:#5E6573">' +
        a[1] +
        '</span></span>'
      );
    })
    .join('');
}

function boAnh(x) {
  var n = x.hinh.length;
  if (!n) return '<div style="padding:12px">Chưa có ảnh.</div>';
  return (
    '<div data-boanh="' +
    x.id +
    '"><div style="position:relative;border-radius:14px;overflow:hidden"><div data-anhlon data-i="0" role="button" tabindex="0" aria-label="Xem ảnh tiếp theo" style="height:220px;cursor:pointer">' +
    anhNha(x, 0) +
    '</div>' +
    nhanKhu(x) +
    '<span data-dem style="position:absolute;right:8px;bottom:8px;background:rgba(27,42,78,.82);color:#fff;font-size:12px;font-weight:700;padding:3px 9px;border-radius:99px">1/' +
    Math.min(n, 4) +
    '</span></div><div style="display:flex;gap:6px;margin-top:6px">' +
    x.hinh
      .slice(0, 4)
      .map(function (h, i) {
        return (
          '<button data-anh="' +
          i +
          '" aria-label="Xem ảnh ' +
          (i + 1) +
          '" style="flex:1;min-width:0;border:0;background:none;padding:0;font:inherit;text-align:center"><span style="display:block;height:54px;border-radius:10px;overflow:hidden">' +
          anhNha(x, i) +
          '</span><span style="font-size:12px;color:#5E6573">' +
          (h.url ? 'Ảnh ' + (i + 1) : TANH[i % 4]) +
          '</span></button>'
        );
      })
      .join('') +
    '</div>' +
    (x.hinh.some(function (h) {
      return !h.url;
    })
      ? '<div style="font-size:12px;color:#5E6573;margin-top:4px">Ảnh minh họa, không phải nhà thật</div>'
      : '') +
    '<div style="display:flex;gap:4px;background:#fff;border:1px solid #E1E4EA;border-radius:14px;padding:10px 6px;margin-top:10px">' +
    tomCan(x) +
    '</div></div>'
  );
}

/* Đủ các ô: bắt buộc, ghi thêm, riêng từng mảng */
function oCan(x) {
  var so = function (v, d) {
      return v === '' || v == null || v === 0 ? '' : String(v).replace('.', ',') + d;
    },
    ng = function (v) {
      return v ? Math.round(v).toLocaleString('vi-VN') + ' nghìn/đêm' : '';
    },
    m = x.da;
  return [
    [
      'Bắt buộc',
      [
        ['Hình nhà', x.hinh.length ? x.hinh.length + ' ảnh' : ''],
        ['Hướng', x.huong],
        ['Số phòng', x.phong],
        ['Số toilet', x.toilet],
        ['Vị trí', x.viTri],
      ],
    ],
    [
      'Ghi thêm',
      [
        ['Diện tích', so(x.dt, ' m²')],
        ['Số tầng', x.tang],
        ['Mặt tiền hay hẻm', x.mat],
        ['Giá chủ muốn', m === 'MB' ? so(x.giaChu, ' tỷ') : m === 'CT' ? so(x.giaThue, ' triệu/tháng') : ng(x.giaDem * 1000)],
        ['Giá sàn', m === 'MB' ? so(x.giaSan, ' tỷ') : m === 'CT' ? so(x.giaSan, ' triệu/tháng') : ng(x.giaSan)],
        ['Nội thất', x.noiThat],
        ['Sổ hồng: đã xem bản gốc?', x.soGoc],
        ['Giờ vào xem được', x.gioXem],
      ],
    ],
    [
      'Riêng mảng ' + duan(m).ten.toLowerCase(),
      m === 'MB'
        ? [
            ['Sổ đứng tên ai', x.dungTen],
            ['Giá sàn', so(x.giaSan, ' tỷ')],
            ['Có thế chấp không', x.theChap],
          ]
        : m === 'CT'
          ? [
              ['Giá thuê', so(x.giaThue, ' triệu/tháng')],
              ['Thời hạn tối thiểu', x.han],
              ['Tiền cọc', x.coc],
            ]
          : [
              ['Số giường', x.giuong],
              ['Giá đêm chủ muốn', ng(x.giaDem * 1000)],
              ['Tiện nghi', x.tienNghi],
            ],
    ],
  ];
}

function doiCan(x, st, who, t) {
  if (!x || !x.id || x.st >= st) return;
  x.st = st;
  x.ls.push({ d: TODAY, who: who, t: t });
}

function khCan(id) {
  return KH.filter(function (c) {
    return c.can === id;
  });
}

function ttCan(id) {
  var m = 0,
    x = canNha(id);
  khCan(id).forEach(function (c) {
    m = Math.max(m, stageOf(c));
  });
  if (x.st < 4 && x.id && x.theChap === 'Đang thế chấp') return ['sos', 'Đang thế chấp'];
  if (x.st < 4 && m === 4) return ['warn', x.da === 'HS' ? 'Đã đồng ý' : 'Đã cọc'];
  return [x.st < 2 ? 'warn' : 'inf', tenCST(x, x.st) || ''];
}
export { boAnh, canNha, canThieu, doiCan, giaCan, giaNha, khCan, khuCan, nhanKhu, oCan, ttCan };
