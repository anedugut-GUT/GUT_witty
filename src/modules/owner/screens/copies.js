import { escapeHtml, topBar } from '../format.js';
import { ui } from '../state.js';

const dayText = (day) => day.split('-').reverse().join('/');
const SHOWN_AT_FIRST = 10;

const copiesScreen = () =>
  topBar('Sao lưu') +
  `<div class="body">${
    ui.copies.length
      ? `<div class="lb">Chọn ngày sổ còn đủ.</div>${ui.copies
          .map(
            ({ day, count }) =>
              `<button class="cd copy-day" data-copy="${escapeHtml(day)}"><b>${escapeHtml(dayText(day))}</b><span>${count} khách</span></button>`,
          )
          .join('')}`
      : '<div class="cd">Chưa có bản nào. Chủ công ty đăng nhập thì mỗi ngày sổ tự chép một bản.</div>'
  }<div class="lb">Giữ 14 ngày, chỉ trên trình duyệt này. Xóa dữ liệu trình duyệt là mất.</div></div>`;

const copyScreen = (day) => {
  const { missing, changed } = ui.copyCheck;
  const shownChanges = changed.slice(0, ui.filters.showAll ? undefined : SHOWN_AT_FIRST);
  return (
    topBar(`Bản ngày ${escapeHtml(dayText(day))}`) +
    `<div class="body">${
      missing.length
        ? `<div class="cd"><b>Mất ${missing.length} khách</b><p>Khách đã xin xóa thông tin thì đừng lấy lại.</p><button class="go" data-restore="${escapeHtml(day)}">Lấy lại tất cả</button>${missing
            .map(
              ({ id, name }) =>
                `<div class="lost-customer"><span>${escapeHtml(name)}</span><button data-restore="${escapeHtml(`${day}|${id}`)}">Lấy lại</button></div>`,
            )
            .join('')}</div>`
        : '<div class="cd"><b>Không mất khách nào</b></div>'
    }${changed.length ? `<div class="lb">Chỗ đã đổi so với bản này. Chỉ lấy lại chỗ ghi nhầm.</div>` : ''}${shownChanges
      .map(
        (change) =>
          `<div class="cd"><b>${escapeHtml(change.name)}</b><p>${change.label}: đang là “${escapeHtml(change.current)}”</p><button class="go ghost" data-restore="${escapeHtml(`${day}|${change.id}|${change.field}`)}">Lấy lại “${escapeHtml(change.before)}”</button></div>`,
      )
      .join(
        '',
      )}${changed.length > shownChanges.length ? `<button class="go ghost" data-show-all>Xem thêm ${changed.length - shownChanges.length} chỗ</button>` : ''}</div>`
  );
};
export { copiesScreen, copyScreen };
