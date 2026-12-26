import { CTY } from '../frame.js';

/* ======= Lưới căn nhà: tìm, lọc, xếp (dùng chung chủ công ty và sale) ======= */
var LC = { q: '', st: '', kv: '', sx: 'viec', het: false, ds: [], tt: null };

function boDau(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function lcEsc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

function boCan(ds, tt) {
  var C = CTY;
  LC.ds = ds;
  LC.tt = tt;
  var kv = [];
  ds.forEach(function (x) {
    if (x.quan && kv.indexOf(x.quan) < 0) kv.push(x.quan);
  });
  kv.sort();
  if (LC.kv && kv.indexOf(LC.kv) < 0) LC.kv = '';
  var sel = function (k, l, op) {
    return (
      '<select class="lcs' +
      (LC[k] && LC[k] !== 'viec' ? ' on' : '') +
      '" data-lc="' +
      k +
      '" aria-label="' +
      l +
      '">' +
      op
        .map(function (a) {
          return (
            '<option value="' + lcEsc(a[0]) + '"' + (String(LC[k]) === String(a[0]) ? ' selected' : '') + '>' + lcEsc(a[1]) + '</option>'
          );
        })
        .join('') +
      '</select>'
    );
  };
  return (
    '<input id="lcq" class="lcq" type="search" aria-label="Tìm căn nhà" placeholder="Tìm tên căn, mã, khu vực" value="' +
    lcEsc(LC.q) +
    '"><div class="lcr">' +
    sel(
      'st',
      'Trạng thái',
      [['', 'Trạng thái']].concat(
        C.CST.map(function (s, i) {
          return [
            i,
            s +
              ' (' +
              ds.filter(function (x) {
                return x.st === i;
              }).length +
              ')',
          ];
        }),
      ),
    ) +
    sel(
      'kv',
      'Khu vực',
      [['', 'Khu vực']].concat(
        kv.map(function (k) {
          return [k, k];
        }),
      ),
    ) +
    sel('sx', 'Sắp xếp', [
      ['viec', 'Sắp xếp'],
      ['moi', 'Mới ghi nhất'],
      ['khach', 'Nhiều khách xem'],
      ['gia', 'Giá thấp trước'],
    ]) +
    '</div><div id="luoi">' +
    luoiCan() +
    '</div>'
  );
}

function luoiCan() {
  var C = CTY,
    q = boDau(LC.q.trim()),
    nk = function (x) {
      return C.khCan(x.id).length;
    },
    gv = function (x) {
      return { MB: 0, CT: 1e4, HS: 2e4 }[x.da] + (x.da === 'HS' ? +x.giaDem || 99 : x.gia || 999);
    };
  var a = LC.ds.filter(function (x) {
    return (
      (LC.st === '' || String(x.st) === String(LC.st)) &&
      (!LC.kv || x.quan === LC.kv) &&
      (!q || boDau([x.ten, x.id, x.quan, x.phu].join(' ')).indexOf(q) >= 0)
    );
  });
  a.sort(
    LC.sx === 'moi'
      ? function (x, y) {
          return y.ngay - x.ngay;
        }
      : LC.sx === 'khach'
        ? function (x, y) {
            return nk(y) - nk(x);
          }
        : LC.sx === 'gia'
          ? function (x, y) {
              return gv(x) - gv(y);
            }
          : function (x, y) {
              return (x.st >= 4) - (y.st >= 4) || x.st - y.st || y.ngay - x.ngay;
            },
  );
  var loc = LC.q || LC.st !== '' || LC.kv,
    o = '<div class="lch"><b>' + a.length + ' căn</b>' + (loc ? '<button data-lcx>Xóa lọc</button>' : '') + '</div>';
  if (!a.length) return o + '<div class="lc0">Không có căn nào khớp.<br>Thử bỏ bớt bộ lọc.</div>';
  var mx = 6;
  o +=
    '<div class="lcg">' +
    a
      .slice(0, LC.het ? 999 : mx)
      .map(function (x) {
        var z = C.ttCan(x.id),
          n = nk(x),
          cu = (C.TODAY - x.ngay) / 864e5;
        return (
          '<button class="lcc" ' +
          LC.tt(x.id) +
          '><span class="lca">' +
          C.anhNha(x, 0) +
          C.nhanKhu(x) +
          '<span class="lct ' +
          (z[0] === 'sos' ? 'do' : x.st < 2 ? 'cho' : z[0] === 'warn' ? 'cho' : x.st >= 4 ? 'xong4' : '') +
          '">' +
          z[1] +
          '</span></span><span class="lcb"><span class="lcn">' +
          lcEsc(x.ten.replace(x.quan ? ' · ' + x.quan : '\u0000', '')) +
          ' <small>' +
          x.id +
          '</small></span><b class="lcp">' +
          C.giaNha(x) +
          '</b><span class="lcm">' +
          lcEsc(x.phong) +
          '\u00a0phòng · ' +
          lcEsc(x.toilet) +
          '\u00a0toilet' +
          (x.dt ? ' · ' + x.dt + '\u00a0m²' : '') +
          '</span><span class="lcm">' +
          (n
            ? '<b class="lck">' + (x.da === 'HS' ? 'Có chủ nhà' : n + ' khách xem') + '</b>'
            : cu <= 7
              ? '<b class="lck">Mới ghi</b>'
              : 'Chưa có khách') +
          ' · ' +
          lcEsc(x.phu) +
          '</span></span></button>'
        );
      })
      .join('') +
    '</div>';
  if (a.length > mx)
    o += '<button class="lcmore" data-lcmore>' + (LC.het ? 'Thu gọn' : 'Xem thêm ' + (a.length - mx) + ' căn') + '</button>';
  return o;
}

function veLuoi() {
  var l = document.getElementById('luoi');
  if (l) l.innerHTML = luoiCan();
}

document.addEventListener('input', function (e) {
  if (e.target.id === 'lcq') {
    LC.q = e.target.value;
    LC.het = false;
    veLuoi();
  }
});

document.addEventListener('change', function (e) {
  var k = e.target.dataset && e.target.dataset.lc;
  if (!k) return;
  LC[k] = e.target.value;
  LC.het = false;
  e.target.classList.toggle('on', !!e.target.value && e.target.value !== 'viec');
  veLuoi();
});

document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-lcx],[data-lcmore]');
  if (!b) return;
  if ('lcmore' in b.dataset) LC.het = !LC.het;
  else {
    LC.q = '';
    LC.st = '';
    LC.kv = '';
    document.getElementById('lcq').value = '';
    document.querySelectorAll('[data-lc=st],[data-lc=kv]').forEach(function (s) {
      s.value = '';
      s.classList.remove('on');
    });
  }
  veLuoi();
});
export { LC, boCan };
