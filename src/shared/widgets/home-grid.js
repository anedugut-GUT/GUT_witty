import { sharedBook } from '../frame.js';

/* Home grid: search, filter, sort. Used by the owner and by sales. */
var homeGrid = { query: '', step: '', area: '', sort: 'todo', showAll: false, homes: [], openAttribute: null };

function foldText(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

function homeGridWithFilters(list, tt) {
  var book = sharedBook;
  homeGrid.homes = list;
  homeGrid.openAttribute = tt;
  var areas = [];
  list.forEach(function (x) {
    if (x.district && areas.indexOf(x.district) < 0) areas.push(x.district);
  });
  areas.sort();
  if (homeGrid.area && areas.indexOf(homeGrid.area) < 0) homeGrid.area = '';
  var sel = function (k, l, op) {
    return (
      '<select class="grid-select' +
      (homeGrid[k] && homeGrid[k] !== 'todo' ? ' on' : '') +
      '" data-grid-filter="' +
      k +
      '" aria-label="' +
      l +
      '">' +
      op
        .map(function (a) {
          return (
            '<option value="' +
            escapeHtml(a[0]) +
            '"' +
            (String(homeGrid[k]) === String(a[0]) ? ' selected' : '') +
            '>' +
            escapeHtml(a[1]) +
            '</option>'
          );
        })
        .join('') +
      '</select>'
    );
  };
  return (
    '<input id="grid-search" class="grid-search" type="search" aria-label="Tìm căn nhà" placeholder="Tìm tên căn, mã, khu vực" value="' +
    escapeHtml(homeGrid.query) +
    '"><div class="grid-filters">' +
    sel(
      'step',
      'Trạng thái',
      [['', 'Trạng thái']].concat(
        book.HOME_STEPS.map(function (s, i) {
          return [
            i,
            s +
              ' (' +
              list.filter(function (x) {
                return x.step === i;
              }).length +
              ')',
          ];
        }),
      ),
    ) +
    sel(
      'area',
      'Khu vực',
      [['', 'Khu vực']].concat(
        areas.map(function (k) {
          return [k, k];
        }),
      ),
    ) +
    sel('sort', 'Sắp xếp', [
      ['todo', 'Sắp xếp'],
      ['newest', 'Mới ghi nhất'],
      ['customers', sharedBook.scope.isOwnOnly ? 'Nhiều khách của tôi' : 'Nhiều khách xem'],
      ['price', 'Giá thấp trước'],
    ]) +
    '</div><div id="home-grid">' +
    homeGridCards() +
    '</div>'
  );
}

function homeGridCards() {
  var book = sharedBook,
    q = foldText(homeGrid.query.trim()),
    isOwnOnly = book.scope.isOwnOnly, // then only the customers of this agent are counted, and the words say so
    customerCount = function (x) {
      return book.customersOfHome(x.id).length;
    },
    sortPrice = function (x) {
      return { MB: 0, CT: 1e4, HS: 2e4 }[x.line] + (x.line === 'HS' ? +x.nightlyPrice || 99 : x.price || 999);
    };
  var a = homeGrid.homes.filter(function (x) {
    return (
      (homeGrid.step === '' || String(x.step) === String(homeGrid.step)) &&
      (!homeGrid.area || x.district === homeGrid.area) &&
      (!q || foldText([x.name, x.id, x.district, x.agent].join(' ')).indexOf(q) >= 0)
    );
  });
  a.sort(
    homeGrid.sort === 'newest'
      ? function (x, y) {
          return y.recordedOn - x.recordedOn;
        }
      : homeGrid.sort === 'customers'
        ? function (x, y) {
            return customerCount(y) - customerCount(x);
          }
        : homeGrid.sort === 'price'
          ? function (x, y) {
              return sortPrice(x) - sortPrice(y);
            }
          : function (x, y) {
              return (x.step >= 4) - (y.step >= 4) || x.step - y.step || y.recordedOn - x.recordedOn;
            },
  );
  var isFiltered = homeGrid.query || homeGrid.step !== '' || homeGrid.area,
    o = '<div class="grid-head"><b>' + a.length + ' căn</b>' + (isFiltered ? '<button data-grid-clear>Xóa lọc</button>' : '') + '</div>';
  if (!a.length) return o + '<div class="grid-empty">Không có căn nào khớp.<br>Thử bỏ bớt bộ lọc.</div>';
  var limit = 6;
  var hasStandIn = a.some(function (x) {
    return !(x.photos && x.photos[0] && x.photos[0].url);
  });
  if (hasStandIn) o += '<div class="grid-meta" style="margin:-6px 0 8px">Ảnh nhà lấy từ internet, giả định</div>';
  o +=
    '<div class="grid-cards">' +
    a
      .slice(0, homeGrid.showAll ? 999 : limit)
      .map(function (x) {
        var z = book.homeStatus(x.id),
          n = customerCount(x),
          ageDays = (book.TODAY - x.recordedOn) / 864e5;
        return (
          '<button class="grid-card" ' +
          homeGrid.openAttribute(x.id) +
          '><span class="grid-photo">' +
          book.homePicture(x, 0, true) +
          book.areaBadge(x) +
          '<span class="grid-tag ' +
          (z[0] === 'sos' ? 'stopped' : x.step < 2 ? 'waiting' : z[0] === 'warn' ? 'waiting' : x.step >= 4 ? 'closed' : '') +
          '">' +
          z[1] +
          '</span></span><span class="grid-body"><span class="grid-name">' +
          escapeHtml(x.name.replace(x.district ? ' · ' + x.district : '\u0000', '')) +
          ' <small>' +
          x.id +
          '</small></span><b class="grid-price">' +
          book.homePrice(x) +
          '</b><span class="grid-meta">' +
          escapeHtml(x.rooms) +
          '\u00a0phòng · ' +
          escapeHtml(x.toilet) +
          '\u00a0toilet' +
          (x.area ? ' · ' + x.area + '\u00a0m²' : '') +
          '</span><span class="grid-meta">' +
          (n
            ? '<b class="grid-count">' + (x.line === 'HS' ? 'Có chủ nhà' : n + (isOwnOnly ? ' khách của bạn' : ' khách xem')) + '</b>'
            : ageDays <= 7
              ? '<b class="grid-count">Mới ghi</b>'
              : isOwnOnly
                ? x.line === 'HS'
                  ? 'Homestay'
                  : 'Bạn chưa có khách'
                : 'Chưa có khách') +
          ' · ' +
          escapeHtml(x.agent) +
          '</span></span></button>'
        );
      })
      .join('') +
    '</div>';
  if (a.length > limit)
    o +=
      '<button class="grid-more" data-grid-more>' +
      (homeGrid.showAll ? 'Thu gọn' : 'Xem thêm ' + (a.length - limit) + ' căn') +
      '</button>';
  return o;
}

function redrawGrid() {
  var l = document.getElementById('home-grid');
  if (l) l.innerHTML = homeGridCards();
}

document.addEventListener('input', function (e) {
  if (e.target.id === 'grid-search') {
    homeGrid.query = e.target.value;
    homeGrid.showAll = false;
    redrawGrid();
  }
});

document.addEventListener('change', function (e) {
  var k = e.target.dataset && e.target.dataset.gridFilter;
  if (!k) return;
  homeGrid[k] = e.target.value;
  homeGrid.showAll = false;
  e.target.classList.toggle('on', !!e.target.value && e.target.value !== 'todo');
  redrawGrid();
});

document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-grid-clear],[data-grid-more]');
  if (!b) return;
  if ('gridMore' in b.dataset) homeGrid.showAll = !homeGrid.showAll;
  else {
    homeGrid.query = '';
    homeGrid.step = '';
    homeGrid.area = '';
    document.getElementById('grid-search').value = '';
    document.querySelectorAll('[data-grid-filter=step],[data-grid-filter=area]').forEach(function (s) {
      s.value = '';
      s.classList.remove('on');
    });
  }
  redrawGrid();
});
export { foldText, homeGrid, homeGridWithFilters };
