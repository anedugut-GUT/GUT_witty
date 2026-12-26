import { ngayCo } from './customers.js';
import { HH, HHD, HHOK, KH } from './records.js';

function hhGoc(c) {
  var g = c.gia || 0,
    m = c.da;
  return m === 'CT' ? g * HH.CT : (g * (HH[m] != null ? HH[m] : HH.MB)) / 100;
}

function hhTxt(m) {
  return String(HH[m]).replace('.', ',') + HHD[m];
}

function hhNhan() {
  return HHOK.MB && HHOK.CT && HHOK.HS ? 'mức chủ công ty điền' : 'có mức thử, chưa chốt';
}

function chia(c) {
  if (c.chot) return c.chot;
  var o = {},
    t = (c.truoc || []).filter(function (x, i, a) {
      return x !== c.carer && a.indexOf(x) === i;
    });
  if (!t.length) {
    o[c.carer] = 1;
    return o;
  }
  o[c.carer] = 0.5;
  t.forEach(function (x) {
    o[x] = 0.5 / t.length;
  });
  return o;
}

function hhCan(c, ten) {
  return hhGoc(c) * (chia(c)[ten] || 0);
}

function hoaHong(ten, tu, den) {
  return KH.filter(function (c) {
    var d = ngayCo(c, 'ky');
    return d && d >= tu && (!den || d < den) && chia(c)[ten];
  })
    .map(function (c) {
      return { c: c, phan: chia(c)[ten], tien: hhCan(c, ten), d: ngayCo(c, 'ky') };
    })
    .sort(function (a, b) {
      return b.d - a.d;
    });
}

function tien(ty) {
  if (!ty) return '0 đồng';
  return ty >= 1
    ? ty.toLocaleString('vi-VN', { maximumFractionDigits: 3 }) + ' tỷ'
    : (ty * 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' triệu';
}
export { chia, hhCan, hhGoc, hhNhan, hhTxt, hoaHong, tien };
