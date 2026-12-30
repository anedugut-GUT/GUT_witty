/* One list of homes: my own first, then the other homes of the company. Searching always looks through all of them. */
import { escapeHtml } from './format.js';
import { book, CURRENT_AGENT, state } from './state.js';
import { foldText } from '../../shared/widgets/home-grid.js';

const SHOWN_AT_FIRST = 6;
const LINE_ORDER = { MB: 0, CT: 1, HS: 2 };
const TAG_LOOK = { sos: 'hot', warn: 'warm' };

const SORTS = {
  todo: (a, b) => (a.step >= 4) - (b.step >= 4) || a.step - b.step || b.recordedOn - a.recordedOn,
  newest: (a, b) => b.recordedOn - a.recordedOn,
  customers: (a, b) => book.customersOfHome(b.id).length - book.customersOfHome(a.id).length,
  price: (a, b) => LINE_ORDER[a.line] - LINE_ORDER[b.line] || priceOf(a) - priceOf(b),
};
const priceOf = (home) => (home.line === 'HS' ? +home.nightlyPrice : home.price) || Infinity;

/** { mine, others } that match the search and the filters, in the chosen order. */
export function findHomes(homes, agent, { query = '', line = '', step = '', area = '', sort = 'todo' } = {}) {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  const found = homes
    .filter((home) => {
      const text = foldText([home.name, home.id, home.district, home.agent].join(' '));
      return (
        (!line || home.line === line) &&
        (step === '' || String(home.step) === String(step)) &&
        (!area || home.district === area) &&
        words.every((word) => text.includes(word))
      );
    })
    .sort(SORTS[sort]);
  return { mine: found.filter((home) => home.agent === agent), others: found.filter((home) => home.agent !== agent) };
}

function homeRow(home) {
  const [tone, words] = book.homeStatus(home.id);
  const visitors = book.customersOfHome(home.id);
  // The names of other agents' customers stay with those agents.
  const mine = visitors.filter(({ carer }) => carer === CURRENT_AGENT).map(({ name }) => name);
  const others = visitors.length - mine.length;
  const facts = [
    home.rooms && `${home.rooms} phòng`,
    home.area && `${String(home.area).replace('.', ',')} m²`,
    mine.length && `khách: ${mine.join(', ')}`,
    others && home.line !== 'HS' && `${others} khách của bạn khác`,
  ];
  const tag = TAG_LOOK[tone] ?? (home.step >= 4 ? 'cold' : home.step < 2 ? 'warm' : 'done');
  return `<button class="home-row" data-home="${escapeHtml(home.id)}"><span class="home-row-photo">${book.homePicture(home, 0, true)}</span>
  <span class="row-text"><b>${escapeHtml(home.name)}</b><strong>${escapeHtml(book.homePrice(home))}</strong><small>${escapeHtml(facts.filter(Boolean).join(' · '))}</small>
  <small>${escapeHtml(home.id)} · ${home.agent === CURRENT_AGENT ? 'bạn' : escapeHtml(home.agent)} phụ trách</small><span class="chip ${tag}">${escapeHtml(words)}</span></span></button>`;
}

function homeGroup(title, homes, key) {
  if (!homes.length) return '';
  const isWhole = state.wholeHomeList === key;
  const hidden = homes.length - SHOWN_AT_FIRST;
  return `<h2 class="section-title">${title}<span>${homes.length} căn</span></h2><div class="card home-rows">${homes
    .slice(0, isWhole ? homes.length : SHOWN_AT_FIRST)
    .map(homeRow)
    .join(
      '',
    )}</div>${hidden > 0 ? `<button class="btn w" data-more-homes="${key}">${isWhole ? 'Thu gọn' : `Xem thêm ${hidden} căn`}</button>` : ''}`;
}

const filtersNow = () => ({ query: state.homeQuery, ...state.homeFilters });

/** Drawn on its own while someone types, so the search box keeps its place. */
export function homeGroups() {
  const { mine, others } = findHomes(book.HOMES, CURRENT_AGENT, filtersNow());
  const all = [...mine, ...others];
  if (!all.length) return '<div role="status" class="card empty">Không có căn nào khớp. Thử gõ ít chữ hơn hoặc bỏ bớt bộ lọc.</div>';
  const hasStandIn = all.some(({ photos }) => !photos?.[0]?.url);
  return `${homeGroup('Tôi phụ trách', mine, 'mine')}${homeGroup('Căn khác của công ty', others, 'others')}
  ${hasStandIn ? '<p class="sub">Căn chưa chụp thì dùng ảnh minh họa, chưa phải nhà thật.</p>' : ''}`;
}

export function redrawHomes() {
  const box = document.getElementById('home-list');
  if (box) box.innerHTML = homeGroups();
}

function choice(name, label, options) {
  const chosen = String(state.homeFilters[name] ?? '');
  return `<select class="home-filter${chosen ? ' on' : ''}" data-home-filter="${name}" aria-label="${label}">${[['', label], ...options]
    .map(
      ([value, text]) =>
        `<option value="${escapeHtml(String(value))}"${String(value) === chosen ? ' selected' : ''}>${escapeHtml(text)}</option>`,
    )
    .join('')}</select>`;
}

/** The search box, and one row with the four filters. */
export function homeSearch() {
  const areas = [...new Set(book.HOMES.map(({ district }) => district).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  const isFiltered = Object.keys(state.homeFilters).length > 0;
  return `<input id="home-search" class="grid-search" type="search" aria-label="Tìm căn trong cả công ty" placeholder="Tìm tên căn, mã, khu vực" value="${escapeHtml(state.homeQuery)}">
  <div class="home-filters" role="group" aria-label="Lọc căn nhà">${choice(
    'line',
    'Mảng',
    book.BUSINESS_LINES.map(({ id, name }) => [id, name]),
  )}${choice(
    'step',
    'Trạng thái',
    book.HOME_STEPS.map((name, i) => [i, name]),
  )}${choice(
    'area',
    'Khu vực',
    areas.map((area) => [area, area]),
  )}${choice('sort', 'Sắp xếp', [
    ['newest', 'Mới ghi nhất'],
    ['customers', 'Nhiều khách xem'],
    ['price', 'Giá thấp trước'],
  ])}</div>${isFiltered ? '<button class="link-button" data-act="clearHomeFilters">Bỏ hết bộ lọc</button>' : ''}`;
}
