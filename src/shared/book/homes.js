import { escapeHtml } from '../escape-html.js';
import { TODAY } from './clock.js';
import { formatMoney } from './commission.js';
import { lineOf, stageOf } from './customers.js';
import { PIN_ICON, PICTURE_NAMES, homePicture, photoCredit } from './home-pictures.js';
import { HOMES, CUSTOMERS, MOVED_CUSTOMERS } from './records.js';
import { REQUIRED_HOME_FIELDS, homeStepName } from './steps.js';

function formatPrice(c) {
  if (!c.price) return '';
  if (c.line === 'CT') return formatMoney(c.price) + '/tháng';
  if (c.line === 'HS') return formatMoney(c.price) + '/kỳ ở';
  // A price of a home is told in full. formatMoney rounds, which is fine for a commission.
  return c.price >= 1 ? c.price.toLocaleString('vi-VN', { maximumFractionDigits: 6 }) + ' tỷ' : formatMoney(c.price);
}

function missingFields(x) {
  return REQUIRED_HOME_FIELDS.filter(function (b) {
    var v = x[b[0]];
    return b[0] === 'photos' ? !(v && v.length) : !v;
  }).map(function (b) {
    return b[1];
  });
}

function findHome(id) {
  return (
    HOMES.filter(function (x) {
      return x.id === id;
    })[0] || { id: '', name: 'Chưa chọn căn', line: '', step: -1 }
  );
}

function homePrice(x) {
  if (x.line === 'HS') return x.nightlyPrice ? (x.nightlyPrice * 1000).toLocaleString('vi-VN') + ' nghìn/đêm' : 'Chưa ghi giá';
  return x.price ? formatPrice(x) : 'Chưa ghi giá';
}

function areaOf(x) {
  return x.district || (x.location ? 'Đã lưu vị trí' : 'Chưa ghi khu vực');
}

function areaBadge(x) {
  return (
    '<span style="position:absolute;left:0;top:0;display:inline-flex;align-items:center;gap:4px;background:#1F5FA8;color:#fff;font-size:12px;font-weight:700;padding:5px 9px;border-radius:0 0 10px 0">' +
    PIN_ICON +
    String(areaOf(x)).replace(/</g, '&lt;') +
    '</span>'
  );
}

function homeSummary(x) {
  return [
    [x.rooms, 'phòng'],
    [x.toilet, 'toilet'],
    [x.area ? x.area + ' m²' : '—', 'diện tích'],
    [x.direction || '—', 'hướng'],
  ]
    .map(function (a) {
      return (
        '<span style="flex:1;min-width:0;text-align:center"><b style="display:block;font-size:15px">' +
        escapeHtml(a[0]) +
        '</b><span style="font-size:12px;color:var(--sub,#5E6573)">' +
        a[1] +
        '</span></span>'
      );
    })
    .join('');
}

function photoGallery(x) {
  var n = x.photos.length;
  if (!n) return '<div style="padding:12px">Chưa có ảnh.</div>';
  return (
    '<div data-gallery="' +
    x.id +
    '"><div style="position:relative;border-radius:14px;overflow:hidden"><div data-main-photo data-index="0" role="button" tabindex="0" aria-label="Xem ảnh tiếp theo" style="height:220px;cursor:pointer">' +
    homePicture(x, 0) +
    '</div>' +
    areaBadge(x) +
    '<span data-photo-count style="position:absolute;right:8px;bottom:8px;background:rgba(27,42,78,.82);color:#fff;font-size:12px;font-weight:700;padding:3px 9px;border-radius:99px">1/' +
    n +
    '</span></div><div style="display:flex;gap:6px;margin-top:6px;overflow-x:auto">' +
    x.photos
      .map(function (h, i) {
        return (
          '<button data-photo="' +
          i +
          '" aria-label="Xem ảnh ' +
          (i + 1) +
          '" style="flex:1 0 22%;min-width:0;border:0;background:none;padding:0;font:inherit;text-align:center"><span style="display:block;height:54px;border-radius:10px;overflow:hidden">' +
          homePicture(x, i, true) +
          '</span><span style="font-size:12px;color:var(--sub,#5E6573)">' +
          (h.url ? 'Ảnh ' + (i + 1) : PICTURE_NAMES[i % 4]) +
          '</span></button>'
        );
      })
      .join('') +
    '</div>' +
    '<div data-photo-credit style="font-size:12px;color:var(--sub,#5E6573);margin-top:4px">' +
    photoCredit(x, 0) +
    '</div>' +
    '<div style="display:flex;gap:4px;background:var(--card,#fff);border:1px solid var(--line,#E1E4EA);border-radius:14px;padding:10px 6px;margin-top:10px">' +
    homeSummary(x) +
    '</div></div>'
  );
}

/* All details of a home: required, extra, and those of its business line */
function homeFieldGroups(x) {
  var withUnit = function (v, d) {
      return v === '' || v == null || v === 0 ? '' : String(v).replace('.', ',') + d;
    },
    perNight = function (v) {
      return v ? Math.round(v).toLocaleString('vi-VN') + ' nghìn/đêm' : '';
    },
    m = x.line;
  return [
    [
      'Bắt buộc',
      [
        ['Hình nhà', x.photos.length ? x.photos.length + ' ảnh' : ''],
        ['Hướng', x.direction],
        ['Số phòng', x.rooms],
        ['Số toilet', x.toilet],
        ['Vị trí', x.location],
      ],
    ],
    [
      'Ghi thêm',
      [
        ['Diện tích', withUnit(x.area, ' m²')],
        ['Số tầng', x.floors],
        ['Mặt tiền hay hẻm', x.frontage],
        [
          'Giá chủ muốn',
          m === 'MB' ? withUnit(x.ownerPrice, ' tỷ') : m === 'CT' ? withUnit(x.rent, ' triệu/tháng') : perNight(x.nightlyPrice * 1000),
        ],
        [
          'Giá sàn',
          m === 'MB' ? withUnit(x.floorPrice, ' tỷ') : m === 'CT' ? withUnit(x.floorPrice, ' triệu/tháng') : perNight(x.floorPrice),
        ],
        ['Nội thất', x.furniture],
        ['Sổ hồng: đã xem bản gốc?', x.papersSeen],
        ['Giờ vào xem được', x.viewingHours],
        // Everybody else gets this cell empty from the server.
        ['Số chủ nhà', x.ownerPhone],
      ],
    ],
    [
      'Riêng mảng ' + lineOf(m).name.toLowerCase(),
      m === 'MB'
        ? [
            ['Sổ đứng tên ai', x.titleHolder],
            ['Giá sàn', withUnit(x.floorPrice, ' tỷ')],
            ['Có thế chấp không', x.mortgage],
          ]
        : m === 'CT'
          ? [
              ['Giá thuê', withUnit(x.rent, ' triệu/tháng')],
              ['Thời hạn tối thiểu', x.leaseTerm],
              ['Tiền cọc', x.deposit],
            ]
          : [
              ['Số giường', x.beds],
              ['Giá đêm chủ muốn', perNight(x.nightlyPrice * 1000)],
              ['Tiện nghi', x.amenities],
            ],
    ],
  ];
}

/* An agent works for this home. A sold or rented one is done, a homestay is looked after as long as the company manages it. */
function needsAgent(x) {
  return x.step < 4 || x.line === 'HS';
}

function advanceHome(x, st, who, t) {
  if (!x || !x.id || x.step >= st) return;
  x.step = st;
  x.history.push({ date: TODAY, who: who, text: t });
}

function customersOfHome(id) {
  return CUSTOMERS.filter(function (c) {
    return c.homeId === id;
  });
}

function homeStatus(id) {
  var m = 0,
    x = findHome(id);
  CUSTOMERS.concat(MOVED_CUSTOMERS).forEach(function (c) {
    if (c.homeId === id) m = Math.max(m, stageOf(c));
  });
  if (x.step < 4 && x.id && x.mortgage === 'Đang thế chấp') return ['sos', 'Đang thế chấp'];
  if (x.step < 4 && m === 4) return ['warn', x.line === 'HS' ? 'Đã đồng ý' : 'Đã cọc'];
  return [x.step < 2 ? 'warn' : 'inf', homeStepName(x, x.step) || ''];
}
export {
  photoGallery,
  findHome,
  missingFields,
  advanceHome,
  needsAgent,
  formatPrice,
  homePrice,
  customersOfHome,
  areaOf,
  areaBadge,
  homeFieldGroups,
  homeStatus,
};
