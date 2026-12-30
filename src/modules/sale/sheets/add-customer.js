import { escapeHtml, formatDay } from '../format.js';
import { readMessage } from '../read-message.js';
import { findByMaskedPhone } from '../find-customers.js';
import { book, CURRENT_AGENT, state, lastContact } from '../state.js';

var LINES = [
  ['MB', 'Mua nhà'],
  ['CT', 'Thuê nhà'],
  ['HS', 'Homestay'],
];

/* Quick choices, so the agent taps instead of typing. What they pick is written into the customer's story, which the book already saves. */
var KINDS = {
  MB: ['Căn hộ', 'Nhà phố', 'Đất'],
  CT: ['Phòng', 'Căn hộ', 'Nhà nguyên căn'],
  HS: ['Căn hộ', 'Nhà phố', 'Biệt thự'],
};
var BUDGETS = {
  MB: ['Dưới 2 tỷ', '2 đến 4 tỷ', '4 đến 7 tỷ', 'Trên 7 tỷ'],
  CT: ['Dưới 5 triệu', '5 đến 10 triệu', '10 đến 20 triệu', 'Trên 20 triệu'],
  HS: [],
};
var WHEN = {
  MB: ['Trong tháng này', '1 đến 3 tháng', 'Chưa vội'],
  CT: ['Trong tháng này', '1 đến 3 tháng', 'Chưa vội'],
  HS: ['Giao nhà ngay', '1 đến 3 tháng', 'Chưa vội'],
};

/* The districts where the company has homes, the most common first. */
function commonAreas() {
  var count = {};
  book.HOMES.forEach(function (home) {
    if (home.district) count[home.district] = (count[home.district] || 0) + 1;
  });
  return Object.keys(count)
    .sort(function (a, b) {
      return count[b] - count[a];
    })
    .slice(0, 6);
}

function quickPills(field, options) {
  if (!options.length) return '';
  return (
    '<div class="pills" role="group">' +
    options
      .map(function (option) {
        var isOn = state.add[field] === option;
        return (
          '<button data-quick="' +
          field +
          '|' +
          escapeHtml(option) +
          '" aria-pressed="' +
          isOn +
          '" class="' +
          (isOn ? 'on' : '') +
          '">' +
          escapeHtml(option) +
          '</button>'
        );
      })
      .join('') +
    '</div>'
  );
}

/** "Cần căn hộ · 2 đến 4 tỷ · Bình Thạnh. Muốn gần trường cho con." Empty when nothing was picked or written. */
function storyOf(draft) {
  var parts = [draft.kind && (draft.line === 'HS' ? 'Nhà: ' : 'Cần ') + draft.kind.toLowerCase(), draft.budget, draft.area].filter(Boolean);
  var note = (draft.note || '').trim();
  return [parts.length ? parts.join(' · ') + '.' : '', note].filter(Boolean).join(' ');
}

/* The server found the number in the book. It does not say whose customer it is, and neither does this. Only the agent's own customers are named. */
function samePhonePart(draft) {
  var mine = findByMaskedPhone(book.CUSTOMERS, draft.phone);
  return (
    '<div class="card" style="padding:16px;display:flex;flex-direction:column;gap:6px;border:2px solid #B42318"><b style="font-size:18px">Chưa lưu khách này</b><div style="font-size:15px;line-height:1.5">' +
    escapeHtml(draft.samePhone) +
    '<br>Số vừa nhập: ' +
    escapeHtml(draft.phone) +
    '</div></div>' +
    (mine
      ? '<button class="btn w" data-open="' + mine.id + '">Có thể là khách của bạn: ' + escapeHtml(mine.name) + '. Mở xem</button>'
      : '') +
    // The agent's own customer: there is nobody to ask for them.
    (/bạn đang chăm/.test(draft.samePhone)
      ? ''
      : draft.isAsked
        ? '<div class="done-note">Đã gửi lời xin tới chủ công ty</div>'
        : '<button class="btn y" data-act="askForCustomer"' +
          (draft.isAsking ? ' disabled' : '') +
          '>' +
          (draft.isAsking ? 'Đang gửi…' : 'Xin chủ công ty giao khách này') +
          '</button>') +
    '<button class="btn w" data-act="backToForm">Quay lại phần đã ghi để sửa số</button>'
  );
}

function addCustomerSheet() {
  var A = state.add,
    o =
      '<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Thêm khách mới"><div class="grab"></div><div class="row" style="justify-content:space-between"><b style="font-size:20px">Thêm khách mới</b><button data-act="close" style="min-height:44px;padding:0 6px;font-weight:600;color:#5E6573">Huỷ</button></div>';
  if (A.samePhone) return o + samePhonePart(A) + '</div></div>';
  if (A.dup) {
    var d = A.dup,
      l = lastContact(d);
    o +=
      '<div class="card" style="padding:16px;display:flex;flex-direction:column;gap:6px;border:2px solid #B42318"><b style="font-size:18px">Số này đã có trong sổ</b><div style="font-size:15px;line-height:1.5">' +
      (d.carer === CURRENT_AGENT ? escapeHtml(d.name) + ', chính bạn' : escapeHtml(d.carer)) +
      ' đang chăm.' +
      (d.carer === CURRENT_AGENT ? '' : ' Tên khách được giấu.') +
      '<br>' +
      (l ? 'Lần gần nhất: ' + formatDay(l) : 'Chưa ai gọi khách này') +
      '</div></div>' +
      (d.carer === CURRENT_AGENT
        ? '<button class="btn y" data-open="' + d.id + '">Mở hồ sơ khách</button>'
        : d.requested
          ? '<div class="done-note">Đã báo chủ công ty</div>'
          : '<button class="btn y" data-act="requestCustomer">Xin nhận khách này</button>') +
      '<button class="btn w" data-act="again">Nhập số khác</button>';
    return o + '</div></div>';
  }
  var areas = commonAreas(),
    typedArea = areas.indexOf(A.area) < 0 ? A.area : '';
  if (!parent.person) o += '<div class="no-lock" role="note"><b>Bản demo.</b> Đừng nhập tên hay số điện thoại thật.</div>';
  o += messageBox(A);
  o +=
    '<label class="lbl" for="add-phone">Số điện thoại</label><input id="add-phone" class="inp" inputmode="tel" placeholder="10 số" value="' +
    escapeHtml(A.phone) +
    '"><label class="lbl" for="add-name">Tên khách</label><input id="add-name" class="inp" placeholder="Ví dụ: Chị Hương" value="' +
    escapeHtml(A.name) +
    '"><div class="lbl">Khách cần gì?</div><div class="seg" role="group">' +
    LINES.map(function (x) {
      return '<button data-quick="line|' + x[0] + '" class="' + (A.line === x[0] ? 'on' : '') + '">' + x[1] + '</button>';
    }).join('') +
    '</div><div class="lbl">Khách đồng ý liên lạc qua</div><div class="seg" role="group">' +
    ['Gọi', 'Zalo', 'Gặp']
      .map(function (k) {
        return '<button data-consent="' + k + '" class="' + (A.consentChannel === k ? 'on' : '') + '">' + k + '</button>';
      })
      .join('') +
    '</div>' +
    moreButton(A) +
    (A.isMoreOpen ? moreFields(A, areas, typedArea) : '') +
    '<button class="btn y" data-act="check">Lưu khách vào sổ</button>' +
    (book.scope.isOwnOnly
      ? ''
      : '<button data-act="demo" style="min-height:44px;font-size:14px;font-weight:600;color:#6B5110;text-decoration:underline">Thử một số đã có người chăm</button>');
  return o + '</div></div>';
}

/* The first thing in the form. One paste, and the rest is filled in; the agent only checks it. */
function messageBox(draft) {
  return (
    '<div class="paste-message"><label for="add-message"><b>Dán tin nhắn của khách, khỏi gõ</b></label>' +
    '<textarea id="add-message" placeholder="Ví dụ: Chị là Hương, cần mua căn hộ Bình Thạnh tầm 3 tỷ, số 0900 000 123">' +
    escapeHtml(draft.message) +
    '</textarea><div class="row"><button class="btn w" data-act="pasteMessage">Dán</button><button class="btn w" data-act="readMessage">Điền hộ tôi</button></div>' +
    (draft.isRead ? '<p role="status">Đã điền hộ bên dưới. Xem lại rồi bấm lưu.</p>' : '') +
    '</div><button class="btn w" data-act="ownLink">Hoặc gửi link của tôi, khách tự điền</button>'
  );
}

/* What nobody has to fill in stays folded, with what is already known on the button. */
function moreButton(draft) {
  var known = [draft.kind, draft.budget, draft.area, draft.when].filter(Boolean).join(' · ');
  return (
    '<button class="quick-more" data-act="moreAboutCustomer" aria-expanded="' +
    draft.isMoreOpen +
    '"><b>' +
    (draft.isMoreOpen ? 'Thu gọn' : 'Ghi thêm, không bắt buộc') +
    '</b><span>' +
    (known ? escapeHtml(known) : 'Loại nhà, ngân sách, khu vực, lời khách nói') +
    '</span></button>'
  );
}

function moreFields(A, areas, typedArea) {
  return (
    '<div class="lbl">' +
    (A.line === 'HS' ? 'Nhà của chủ' : 'Loại nhà') +
    '</div>' +
    quickPills('kind', KINDS[A.line]) +
    (BUDGETS[A.line].length ? '<div class="lbl">Ngân sách</div>' + quickPills('budget', BUDGETS[A.line]) : '') +
    '<div class="lbl">Khu vực</div>' +
    quickPills('area', areas) +
    '<input id="add-area" class="inp" aria-label="Khu vực khác" placeholder="Khu khác, ví dụ: Quận 3" value="' +
    escapeHtml(typedArea) +
    '"><div class="lbl">' +
    (A.line === 'HS' ? 'Khi nào giao nhà?' : 'Cần nhà khi nào?') +
    '</div>' +
    quickPills('when', WHEN[A.line]) +
    '<label class="lbl" for="add-note">Một câu khách nói</label><textarea id="add-note" placeholder="Ví dụ: Muốn gần trường cho con. Không ghi số giấy tờ, tài khoản.">' +
    escapeHtml(A.note || '') +
    '</textarea>'
  );
}

/* A new draft. Everything starts empty except the line. */
function emptyDraft() {
  return {
    phone: '',
    name: '',
    line: 'MB',
    dup: null,
    consentChannel: '',
    message: '',
    isRead: false,
    isMoreOpen: false,
    kind: '',
    budget: '',
    area: '',
    when: '',
    note: '',
  };
}

/* A press on a quick choice. Pressing the chosen one again clears it. Changing the line clears what belonged to the old line. */
function pressQuick(value) {
  var cut = value.indexOf('|'),
    field = value.slice(0, cut),
    option = value.slice(cut + 1);
  if (field === 'line') {
    if (state.add.line !== option) state.add.kind = state.add.budget = state.add.when = '';
    state.add.line = option;
    return;
  }
  state.add[field] = state.add[field] === option ? '' : option;
}

/* Fills the form from the pasted message. A field the message does not name keeps what the agent put there. */
function fillFromMessage() {
  // Longer names first, so "Hòa Xuân, Cẩm Lệ" is not taken for "Cẩm Lệ".
  var areas = [...new Set(book.HOMES.map((home) => home.district).filter(Boolean))].sort((a, b) => b.length - a.length);
  var found = readMessage(state.add.message, { areas: areas, agent: CURRENT_AGENT });
  var isEmpty = !Object.keys(found).some(function (field) {
    return field !== 'note' && found[field];
  });
  if (isEmpty) return false;
  if (found.line && found.line !== state.add.line) pressQuick('line|' + found.line);
  Object.keys(found).forEach(function (field) {
    if (found[field]) state.add[field] = found[field];
  });
  state.add.isRead = true;
  return true;
}

/* Keeps what was typed in the sheet when it is drawn again. A district picked from the pills is kept while the box stays empty. */
function keepAddText() {
  var area = document.getElementById('add-area'),
    note = document.getElementById('add-note');
  if (area && (area.value.trim() || commonAreas().indexOf(state.add.area) < 0)) state.add.area = area.value.trim();
  if (note) state.add.note = note.value;
  var message = document.getElementById('add-message');
  if (message) state.add.message = message.value;
}
export { addCustomerSheet, emptyDraft, fillFromMessage, keepAddText, pressQuick, storyOf };
