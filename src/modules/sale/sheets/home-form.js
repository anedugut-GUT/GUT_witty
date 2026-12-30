import { escapeHtml, icon } from '../format.js';
import { readBack } from '../../../shared/home-prices.js';
import { book, isConnected, state } from '../state.js';

/* What the book understood stands under the box while the agent types. */
function readBackLine(field) {
  var read = readBack(state.homeForm, field);
  return '<span style="font-weight:700;color:' + (read.isClear ? '#0f5f58' : '#B42318') + '">' + escapeHtml(read.text) + '</span>';
}

document.addEventListener('input', function (e) {
  var field = e.target.dataset && e.target.dataset.field,
    line = field && document.getElementById('read-' + field);
  if (!line || !state.homeForm) return;
  state.homeForm[field] = e.target.value;
  line.innerHTML = readBackLine(field);
});

function homeFormSheet() {
  var form = state.homeForm,
    t = form.tried ? book.missingFields(form) : [],
    bad = function (n) {
      return t.indexOf(n) >= 0 ? 'missing' : '';
    },
    inp = function (k, ph, mode) {
      return (
        '<input class="inp" data-field="' +
        k +
        '" ' +
        (mode ? 'inputmode="' + mode + '" ' : '') +
        'aria-label="' +
        ph +
        '" placeholder="' +
        ph +
        '" value="' +
        escapeHtml(form[k] || '') +
        '">'
      );
    },
    price = function (k, ph, mode) {
      return inp(k, ph, mode) + '<div class="sub" id="read-' + k + '" role="status">' + readBackLine(k) + '</div>';
    },
    seg = function (k, arr) {
      return (
        '<div class="pills">' +
        arr
          .map(function (v) {
            return (
              '<button data-choice="' + k + '|' + v + '" class="' + (String(form[k]) === String(v) ? 'on' : '') + '">' + v + '</button>'
            );
          })
          .join('') +
        '</div>'
      );
    };
  var o =
    '<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Ghi căn khi đi xem" style="height:92%"><div class="grab"></div><div class="row" style="justify-content:space-between"><b style="font-size:20px">Ghi căn khi đi xem</b><button data-act="close" style="min-height:48px;padding:0 6px;font-weight:600;color:#5E6573">Huỷ</button></div>';
  o +=
    '<div class="lbl">Căn thuộc mảng nào?</div><div class="seg">' +
    book.BUSINESS_LINES.map(function (m) {
      return '<button data-choice="line|' + m.id + '" class="' + (form.line === m.id ? 'on' : '') + '">' + m.name + '</button>';
    }).join('') +
    '</div>';
  o += '<div class="card" style="padding:12px 14px;display:flex;flex-direction:column;gap:12px"><b>5 mục phải ghi</b>';
  o +=
    '<div id="form-photos" class="' +
    bad('Hình nhà') +
    '"><div class="lbl">Hình nhà</div><div class="row" style="gap:8px;flex-wrap:wrap">' +
    form.photos
      .map(function (h, i) {
        return (
          '<span style="width:56px;height:56px;border-radius:10px;overflow:hidden">' +
          book.homePicture({ id: 'new', line: form.line, rooms: form.rooms, photos: form.photos }, i) +
          '</span>'
        );
      })
      .join('') +
    '<label class="btn w" style="width:auto;padding:0 14px;min-height:48px;display:flex;align-items:center;gap:6px;cursor:pointer;position:relative">' +
    icon('camera', 18) +
    'Chụp hoặc chọn ảnh<input id="photo-input" type="file" accept="image/*" multiple style="position:absolute;inset:0;opacity:0"></label>' +
    // Photos from the internet are for trying things out. In the shared book only real photos count.
    (isConnected()
      ? ''
      : '<button data-act="samplePhotos" style="min-height:48px;font-size:14px;font-weight:600;color:#6B5110;text-decoration:underline">Thêm ảnh mẫu</button>') +
    '</div></div>';
  o += '<div class="' + bad('Hướng') + '"><div class="lbl">Hướng nhà</div>' + seg('direction', book.DIRECTIONS) + '</div>';
  o +=
    '<div class="row" style="gap:10px;align-items:flex-start"><div style="flex:1" class="' +
    bad('Số phòng') +
    '"><div class="lbl">Số phòng</div>' +
    inp('rooms', 'Ví dụ: 3', 'numeric') +
    '</div><div style="flex:1" class="' +
    bad('Số toilet') +
    '"><div class="lbl">Số toilet</div>' +
    inp('toilet', 'Ví dụ: 2', 'numeric') +
    '</div></div>';
  o += '<div class="lbl">Khu vực (không bắt buộc)</div>' + inp('district', 'Ví dụ: Gò Vấp');
  o +=
    '<div class="' +
    bad('Vị trí') +
    '"><div class="lbl">Vị trí (tự lấy từ điện thoại)</div>' +
    (form.location ? '<div class="done-note" style="margin-bottom:8px">' + icon('pin', 18) + escapeHtml(form.location) + '</div>' : '') +
    (form.geoMsg ? '<div class="sub" style="margin-bottom:8px">' + escapeHtml(form.geoMsg) + '</div>' : '') +
    '<div class="row" style="gap:8px"><button class="btn w" data-act="geo">' +
    icon('pin', 18) +
    (form.location ? 'Lấy lại vị trí' : 'Lấy vị trí bây giờ') +
    '</button>' +
    (form.geoMsg && !form.location ? '<button class="btn w" data-act="sampleLocation">Dùng vị trí mẫu</button>' : '') +
    '</div></div></div>';
  o +=
    '<div class="card" style="padding:12px 14px;display:flex;flex-direction:column;gap:8px"><b>Riêng mảng ' +
    book.lineOf(form.line).name.toLowerCase() +
    '</b>';
  if (form.line === 'MB')
    o +=
      '<div class="lbl">Sổ đứng tên ai</div>' +
      inp('titleHolder', 'Ví dụ: chủ nhà đứng tên') +
      '<div class="lbl">Giá bán (tỷ), khách sẽ thấy giá này</div>' +
      price('ownerPrice', 'Ví dụ: 4,2', 'decimal') +
      '<div class="lbl">Giá sàn (tỷ), khách không thấy</div>' +
      price('floorPrice', 'Giá thấp nhất chủ chịu bán', 'decimal') +
      '<div class="lbl">Có thế chấp không</div>' +
      seg('mortgage', ['Không', 'Đang thế chấp', 'Chưa rõ']);
  else if (form.line === 'CT')
    o +=
      '<div class="lbl">Giá thuê (triệu một tháng)</div>' +
      price('rent', 'Ví dụ: 9', 'decimal') +
      '<div class="lbl">Thời hạn thuê tối thiểu</div>' +
      seg('leaseTerm', ['3 tháng', '6 tháng', '12 tháng']) +
      '<div class="lbl">Tiền cọc</div>' +
      seg('deposit', ['1 tháng', '2 tháng', '3 tháng']);
  else
    o +=
      '<div class="lbl">Số giường</div>' +
      inp('beds', 'Ví dụ: 6', 'numeric') +
      '<div class="lbl">Giá một đêm chủ muốn (nghìn)</div>' +
      price('nightlyPriceInput', 'Ví dụ: 900', 'numeric') +
      '<div class="lbl">Tiện nghi</div>' +
      inp('amenities', 'Ví dụ: wifi, máy lạnh, bếp');
  o += '</div><button class="btn w" data-act="moreFields">' + (form.more ? 'Ẩn bớt' : 'Ghi thêm (không bắt buộc)') + '</button>';
  if (form.more)
    o +=
      '<div class="card" style="padding:12px 14px;display:flex;flex-direction:column;gap:8px"><div class="row" style="gap:10px"><div style="flex:1"><div class="lbl">Diện tích (m²)</div>' +
      inp('area', 'Ví dụ: 45', 'decimal') +
      '</div><div style="flex:1"><div class="lbl">Số tầng</div>' +
      inp('floors', 'Ví dụ: 3', 'numeric') +
      '</div></div><div class="lbl">Mặt tiền hay hẻm</div>' +
      seg('frontage', ['Mặt tiền', 'Hẻm xe hơi', 'Hẻm xe máy']) +
      (form.line === 'MB' ? '' : '<div class="lbl">Giá sàn</div>' + price('floorPrice', 'Giá thấp nhất chủ chịu')) +
      '<div class="lbl">Nội thất</div>' +
      seg('furniture', ['Không có', 'Cơ bản', 'Đầy đủ']) +
      '<div class="lbl">Sổ hồng đã xem bản gốc?</div>' +
      seg('papersSeen', ['Có', 'Chưa']) +
      '<div class="lbl">Giờ vào xem được</div>' +
      inp('viewingHours', 'Ví dụ: sau 17 giờ') +
      '</div>';
  o +=
    '<div class="lbl">Số chủ nhà (không bắt buộc)</div>' +
    inp('ownerPhone', 'Chỉ bạn và chủ công ty thấy', 'tel') +
    '<div class="sub">Số điện thoại chỉ ghi ở ô này.</div>';
  o += '<div class="lbl">Tên gọi căn (không bắt buộc)</div>' + inp('name', 'Ví dụ: Nhà hẻm 4m · Gò Vấp');
  if (t.length)
    o +=
      '<div class="card" style="padding:12px 14px;border:2px solid #B42318"><b>Chưa lưu được</b><div style="font-size:14px">Còn thiếu: ' +
      t.join(', ') +
      '</div></div>';
  o += '<button class="btn y" data-act="saveHome">Lưu căn vào sổ</button></div></div>';
  return o;
}
export { homeFormSheet };
