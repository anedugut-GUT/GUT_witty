import { escapeHtml, formatDay, icon } from '../format.js';
import { book, CURRENT_AGENT, isConnected, state, stageOf } from '../state.js';
import { whyFixed } from '../../../shared/change-prices.js';
import { homeDealCard } from '../after-deposit.js';
import { cardPart } from '../home-card.js';
import { homeVisitCard } from './visits.js';
import { homeGridWithFilters } from '../../../shared/widgets/home-grid.js';

/* Homes: list and detail */
var STEP_BACKGROUNDS = ['#F5ECD3', '#FDE2E1', '#e6f4f1', '#e6f4f1', '#E1E4EA'],
  STEP_TEXT_COLORS = ['#5c4300', '#7A1F1F', '#0f5f58', '#0f5f58', '#1B2A4E'];

/* Same words as the list of homes: a home that holds a deposit says so, wherever it is shown. */
function homeStepChip(x) {
  var status = book.homeStatus(x.id),
    isHeld = x.step < 4 && status[0] === 'warn' && x.step >= 2;
  return (
    '<span class="chip" style="background:' +
    (isHeld ? '#FCE9C4' : STEP_BACKGROUNDS[x.step]) +
    ';color:' +
    (isHeld ? '#774400' : STEP_TEXT_COLORS[x.step]) +
    '">' +
    (isHeld ? status[1] : book.homeStepName(x, x.step)) +
    '</span>' +
    (x.step < 4 && x.mortgage === 'Đang thế chấp' ? ' <span class="chip" style="background:#B42318;color:#fff">Đang thế chấp</span>' : '')
  );
}

function homesScreen() {
  var lineId = state.homeLine || '',
    byCompany = state.showCompanyHomes
      ? book.HOMES
      : book.HOMES.filter(function (x) {
          return x.agent === CURRENT_AGENT;
        }),
    list = byCompany
      .filter(function (x) {
        return !lineId || x.line === lineId;
      })
      .sort(function (a, b) {
        return a.step - b.step || b.recordedOn - a.recordedOn;
      });
  var o = '<div class="hero" style="padding-bottom:18px"><h1>Căn nhà</h1><p>Đi xem nhà, ghi ngay tại chỗ.</p></div>';
  o += '<button id="add-home" class="btn y" data-act="addHome">' + icon('plus', 20) + 'Ghi căn khi đi xem</button>';
  o +=
    '<div class="seg" role="group" aria-label="Căn của ai"><button data-call="0" class="' +
    (state.showCompanyHomes ? '' : 'on') +
    '">Tôi phụ trách</button><button data-call="1" class="' +
    (state.showCompanyHomes ? 'on' : '') +
    '">Cả công ty</button></div>';
  o +=
    '<div class="pills scroll-x" role="group" aria-label="Lọc theo mảng"><button data-sale-home-line="" class="' +
    (lineId ? '' : 'on') +
    '">Cả 3 mảng</button>' +
    book.BUSINESS_LINES.map(function (m) {
      return '<button data-sale-home-line="' + m.id + '" class="' + (lineId === m.id ? 'on' : '') + '">' + m.name + '</button>';
    }).join('') +
    '</div>';
  o +=
    '<div>' +
    homeGridWithFilters(list, function (id) {
      return 'data-home="' + id + '"';
    }) +
    '</div>';
  return o;
}

/* A wrong price is put right here while the home is new. Afterwards the company owner does it. */
function priceButton(x) {
  var reason = whyFixed(x, { hasDeposit: Boolean(book.depositHolder(x.id)), isOwner: false });
  if (!reason) return '<button class="btn w" data-act="editPrices">Sửa giá</button>';
  return x.step < 4 ? '<div class="sub">' + reason + '</div>' : '';
}

function homeDetailScreen() {
  var x = book.findHome(state.homeId),
    customers = book.customersOfHome(x.id);
  var o =
    '<div class="row"><button data-act="closeHome" aria-label="Quay lại" style="width:48px;height:48px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center">' +
    icon('back') +
    '</button><span class="sub" style="flex:1">' +
    x.id +
    '</span>' +
    homeStepChip(x) +
    '</div>';
  o +=
    '<div class="card" style="padding:16px;display:flex;flex-direction:column;gap:8px"><h1 class="h1">' +
    escapeHtml(x.name) +
    '</h1><div class="sub">' +
    book.lineOf(x.line).name +
    ' · ' +
    book.homePrice(x) +
    ' · ' +
    escapeHtml(x.agent) +
    ' phụ trách</div>' +
    (x.agent === CURRENT_AGENT ? priceButton(x) : '') +
    book.photoGallery(x) +
    (x.agent === CURRENT_AGENT
      ? '<div class="row" style="gap:8px"><label class="btn w" style="flex:1;position:relative;cursor:pointer">' +
        icon('camera', 18) +
        'Thêm ảnh<input id="more-photos-input" type="file" accept="image/*" multiple aria-label="Thêm ảnh" style="position:absolute;inset:0;opacity:0"></label>' +
        (x.photos.some(function (photo) {
          return photo.url;
        })
          ? '<button class="btn w" data-act="removePhoto" style="flex:1">Bỏ ảnh đang xem</button>'
          : '') +
        '</div>' +
        (isConnected() && !parent.person ? '<div class="sub">Bản thử chưa có khóa, ai cũng xem được. Chỉ dùng ảnh thử.</div>' : '')
      : '') +
    '<div style="display:flex;gap:4px">' +
    book.HOME_STEPS.map(function (t, i) {
      return (
        '<span style="flex:1;height:7px;border-radius:4px;background:' +
        (i < x.step ? '#0f766e' : i === x.step ? '#C9A54A' : '#DDE1E7') +
        '"></span>'
      );
    }).join('') +
    '</div><div class="sub" style="font-size:13px">' +
    book.HOME_STEPS.map(function (stepLabel, i) {
      var t = book.homeStepName(x, i);
      return i === x.step ? '<b style="color:#1B2A4E">' + t + '</b>' : t;
    }).join(' › ') +
    '</div></div>';
  if (x.step < 4 && !book.isMortgageClear(x))
    o +=
      '<div style="background:#FDECEA;color:#7A1F1F;border:2px solid #B42318;border-radius:14px;padding:12px 14px;font-size:15px;line-height:1.45"><b>' +
      (x.mortgage === 'Đang thế chấp' ? 'Căn đang thế chấp ngân hàng' : 'Chưa rõ căn có thế chấp không') +
      '</b><br>Dừng lại: chưa chào khách, không nhận cọc.</div>';
  if (x.line === 'HS' && x.step >= 4)
    o +=
      '<div class="card"><b>Mỗi tháng mình làm gì cho chủ nhà</b><ul style="margin:6px 0 0;padding-left:20px;line-height:1.6">' +
      book.running.HOMESTAY_PLAN.map((words) => '<li>' + words + '</li>').join('') +
      '</ul></div>';
  if (x.step === 0 && x.agent === CURRENT_AGENT) o += '<button class="btn y" data-act="sendForCheck">Gửi chủ công ty kiểm giấy tờ</button>';
  if (x.step === 1)
    o +=
      '<div class="advice"><span class="t">Đang chờ kiểm giấy tờ</span><span class="m">Chủ công ty xem sổ hồng bản gốc xong thì ' +
      (x.line === 'HS' ? 'công ty mới nhận quản lý.' : 'căn mới được chào khách.') +
      '</span></div>';
  o += homeVisitCard(x) + homeDealCard(x);
  o += cardPart(x);
  book.homeFieldGroups(x).forEach(function (g, i) {
    o +=
      '<div class="score-card"><b>' +
      g[0] +
      '</b>' +
      (i ? '' : '<span class="sub"> · thiếu là không lưu được</span>') +
      g[1]
        .map(function (r) {
          var v = r[1] === '' || r[1] == null;
          return (
            '<div class="score-row"><div>' +
            r[0] +
            '</div><div class="v">' +
            (v ? '<span class="sub">Chưa ghi</span>' : '<b>' + escapeHtml(r[1]) + '</b>') +
            '</div></div>'
          );
        })
        .join('') +
      '</div>';
  });
  o +=
    '<div class="card" style="padding:14px 16px"><b>' +
    (x.line === 'HS' ? 'Chủ nhà' : book.scope.isOwnOnly ? 'Khách của bạn xem căn' : 'Khách đã xem căn') +
    ' · ' +
    customers.length +
    '</b>' +
    (customers
      .map(function (c) {
        if (c.carer !== CURRENT_AGENT)
          return (
            '<div style="display:flex;justify-content:space-between;padding:12px 0;border-top:1px solid var(--line)"><span class="sub">Khách của ' +
            escapeHtml(c.carer) +
            '</span><span class="sub">' +
            book.stageName(c, stageOf(c)) +
            '</span></div>'
          );
        return (
          '<button data-open="' +
          c.id +
          '" style="display:flex;justify-content:space-between;width:100%;padding:10px 0;min-height:48px;text-align:left;border-top:1px solid var(--line)"><span>' +
          escapeHtml(c.name) +
          '</span><span class="sub">' +
          book.stageName(c, stageOf(c)) +
          '</span></button>'
        );
      })
      .join('') ||
      '<div class="sub" style="padding-top:6px">' +
        (x.line === 'HS'
          ? book.scope.isOwnOnly
            ? 'Chưa ghi, hoặc do bạn khác chăm.'
            : 'Chưa ghi chủ nhà.'
          : book.scope.isOwnOnly
            ? 'Bạn chưa có khách xem căn này.'
            : 'Chưa có khách xem căn này.') +
        '</div>') +
    '</div>';
  o +=
    '<div class="card" style="padding:14px 16px"><b>Lịch sử căn</b>' +
    x.history
      .slice()
      .reverse()
      .map(function (h) {
        return (
          '<div style="padding:6px 0;font-size:14px"><span class="sub">' +
          formatDay(h.date) +
          ' · ' +
          escapeHtml(h.who) +
          '</span><br>' +
          escapeHtml(h.text) +
          '</div>'
        );
      })
      .join('') +
    '</div>';
  return o;
}
export { homeStepChip, homesScreen, homeDetailScreen };
