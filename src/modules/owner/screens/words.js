import { escapeHtml, topBar } from '../format.js';

/* After a customer was deleted: where the same name still stands in words about somebody else. The owner reads each place and decides. */
const state = { places: null, error: '', isBusy: false };
export const wordsState = state;

const placeCard = ({ id, title, text, canWipe, isByHand }) =>
  `<div class="cd word-place"><span class="lb">${escapeHtml(title)}</span><b>“${escapeHtml(text)}”</b>${
    canWipe
      ? `<button class="go danger" data-word="${id}" data-same="yes" ${state.isBusy ? 'disabled' : ''}>Đúng người đó, xóa lời này</button>`
      : `<span class="lb">${isByHand ? 'Nếu đúng người đó, mở chỗ này ra sửa tay. Sửa xong nó tự hết ở đây.' : 'Sổ đang dùng dòng này nên chưa xóa được. Nếu đúng người đó thì báo nhóm IT.'}</span>`
  }<button class="go ghost" data-word="${id}" data-same="no" ${state.isBusy ? 'disabled' : ''}>Đây là người khác, giữ lại</button></div>`;

const explain = (count) =>
  count
    ? `<div class="cd"><b style="font-size:18px">Còn ${count} chỗ có thể nhắc tới khách đã xóa</b><p class="reading">Hai người có thể trùng tên, nên bạn đọc rồi quyết. Xóa thì mất khỏi sổ và khỏi mọi bản sao, không lấy lại được.</p></div>`
    : '<div class="cd"><b style="font-size:18px">Không còn chỗ nào cần xem</b><p class="reading">Khi xóa một khách, chỗ nào còn nhắc tên họ sẽ hiện ở đây.</p></div>';

export const wordsScreen = () =>
  topBar('Chỗ còn nhắc tên khách đã xóa') +
  `<div class="body">${
    state.error
      ? `<div class="cd" role="alert">${escapeHtml(state.error)}</div>`
      : state.places
        ? explain(state.places.length) + state.places.map(placeCard).join('')
        : '<div class="cd lb">Đang mở…</div>'
  }</div>`;
