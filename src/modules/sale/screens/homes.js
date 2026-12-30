import { escapeHtml, formatDay, icon } from '../format.js';
import { screenHead } from '../head.js';
import { book, CURRENT_AGENT, isConnected, state, stageOf } from '../state.js';
import { homeDealCard } from '../after-deposit.js';
import { foldedRows } from '../fold.js';
import { cardRow } from '../home-card.js';
import { homeGroups, homeSearch } from '../home-list.js';
import { homeLinkRow } from '../link-part.js';
import { customerRows } from './today-list.js';
import { homeVisitCard, infoLine } from './visits.js';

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
  return (
    screenHead('Căn nhà', book.HOMES.length + ' căn của công ty') +
    '<button id="add-home" class="btn y" data-act="addHome">' +
    icon('plus', 20) +
    'Ghi căn khi đi xem</button>' +
    homeSearch() +
    '<div id="home-list" class="list-box">' +
    homeGroups() +
    '</div>'
  );
}

/* Where the home stands between written down and closed. */
function homeSteps(home) {
  return (
    '<div class="home-steps">' +
    book.HOME_STEPS.map(function (_, i) {
      return '<i class="' + (i < home.step ? 'done' : i === home.step ? 'now' : '') + '"></i>';
    }).join('') +
    '</div><p class="sub">' +
    book.HOME_STEPS.map(function (_, i) {
      var name = book.homeStepName(home, i);
      return i === home.step ? '<b>' + name + '</b>' : name;
    }).join(' › ') +
    '</p>'
  );
}

function homeWarnings(home) {
  var o = '';
  if (home.step < 4 && !book.isMortgageClear(home))
    o +=
      '<div class="warning-box"><b>' +
      (home.mortgage === 'Đang thế chấp' ? 'Căn đang thế chấp ngân hàng.' : 'Chưa rõ căn có thế chấp không.') +
      '</b> Chưa chào khách, không nhận cọc.</div>';
  if (home.line === 'HS' && home.step >= 4)
    o += '<div class="owner-question"><b>Mỗi tháng mình làm gì cho chủ nhà</b><br>' + book.HOMESTAY_PLAN.join('<br>') + '</div>';
  if (home.step === 0 && home.agent === CURRENT_AGENT)
    o += '<button class="btn y" data-act="sendForCheck">Gửi chủ công ty kiểm giấy tờ</button>';
  if (home.step === 1)
    o +=
      '<div class="owner-question"><b>Đang chờ kiểm giấy tờ.</b> Chủ công ty xem sổ hồng bản gốc xong thì ' +
      (home.line === 'HS' ? 'công ty mới nhận quản lý.' : 'căn mới được chào khách.') +
      '</div>';
  return o;
}

/* My customers by name, those of other agents only by how far they are. */
function visitorsCard(home) {
  var customers = book.customersOfHome(home.id),
    mine = customers.filter(function (c) {
      return c.carer === CURRENT_AGENT;
    }),
    others = customers.filter(function (c) {
      return c.carer !== CURRENT_AGENT;
    });
  return (
    '<h2 class="section-title">' +
    (home.line === 'HS' ? 'Chủ nhà' : 'Khách của bạn xem căn này') +
    '</h2>' +
    (mine.length
      ? customerRows(mine)
      : '<div class="card empty">' + (home.line === 'HS' ? 'Chưa ghi chủ nhà.' : 'Chưa có khách nào của bạn.') + '</div>') +
    (others.length
      ? '<div class="card info-card">' +
        others
          .map(function (c) {
            return infoLine('Khách của ' + escapeHtml(c.carer), book.stageName(c, stageOf(c)));
          })
          .join('') +
        '</div>'
      : '')
  );
}

function photosRow(home) {
  if (home.agent !== CURRENT_AGENT) return null;
  var hasReal = home.photos.some(function (photo) {
    return photo.url;
  });
  return {
    id: 'photos',
    picture: 'camera',
    title: 'Thêm ảnh của căn',
    content:
      '<div class="card visit-card"><label class="btn w photo-button">' +
      icon('camera', 18) +
      'Chụp hoặc chọn ảnh<input id="more-photos-input" type="file" accept="image/*" multiple aria-label="Thêm ảnh"></label>' +
      (hasReal ? '<button class="btn w" data-act="removePhoto">Bỏ ảnh đang xem</button>' : '') +
      (isConnected() && !parent.person ? '<p class="sub">Bản thử chưa có khóa, ai cũng xem được. Chỉ dùng ảnh thử.</p>' : '') +
      '</div>',
  };
}

function detailsRow(home) {
  return {
    id: 'details',
    picture: 'home',
    title: 'Thông tin đầy đủ',
    content: book
      .homeFieldGroups(home)
      .map(function (group) {
        return (
          '<div class="card info-card"><b class="info-title">' +
          group[0] +
          '</b>' +
          group[1]
            .map(function (field) {
              return infoLine(field[0], field[1] == null ? '' : String(field[1]), 'Chưa ghi');
            })
            .join('') +
          '</div>'
        );
      })
      .join(''),
  };
}

function historyRow(home) {
  return {
    id: 'home-history',
    picture: 'calendar',
    title: 'Lịch sử căn',
    content:
      '<div class="card visit-card">' +
      homeSteps(home) +
      '<div class="timeline">' +
      home.history
        .slice()
        .reverse()
        .map(function (line) {
          return '<div><small>' + formatDay(line.date) + ' · ' + escapeHtml(line.who) + '</small>' + escapeHtml(line.text) + '</div>';
        })
        .join('') +
      '</div></div>',
  };
}

function homeDetailScreen() {
  var home = book.findHome(state.homeId);
  return (
    screenHead(
      escapeHtml(home.name),
      home.id + ' · ' + book.lineOf(home.line).name + ' · ' + escapeHtml(home.agent) + ' phụ trách',
      'closeHome',
    ) +
    '<div class="home-front">' +
    book.photoGallery(home) +
    '<div class="row home-top"><b>' +
    book.homePrice(home) +
    '</b><span>' +
    homeStepChip(home) +
    '</span></div><div class="home-warnings">' +
    homeWarnings(home) +
    '</div></div>' +
    homeVisitCard(home) +
    homeDealCard(home) +
    visitorsCard(home) +
    foldedRows([photosRow(home), cardRow(home), homeLinkRow(home), detailsRow(home), historyRow(home)])
  );
}
export { homeStepChip, homesScreen, homeDetailScreen };
