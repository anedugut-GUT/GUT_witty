import { priceBoxes } from '../../../shared/change-prices.js';
import { escapeHtml } from '../format.js';
import { book, state } from '../state.js';

/* What the book understood, under the box while the agent types. */
const readLine = ({ text, isClear }) => `<span style="font-weight:700;color:${isClear ? '#0f5f58' : '#B42318'}">${escapeHtml(text)}</span>`;

document.addEventListener('input', (event) => {
  const field = event.target.dataset?.priceField;
  if (!field || !state.priceForm) return;
  state.priceForm[field] = event.target.value;
  document.getElementById(`price-${field}`).innerHTML = readLine(priceBoxes(state.priceForm).find((box) => box.field === field).read);
});

export const priceSheet = () =>
  `<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Sửa giá"><div class="grab"></div><div class="row" style="justify-content:space-between"><b style="font-size:20px">Sửa giá</b><button data-act="close" style="min-height:48px;padding:0 6px;font-weight:600;color:#5E6573">Huỷ</button></div>
  <div class="sub">${escapeHtml(book.findHome(state.priceForm.id).name)}</div>${priceBoxes(state.priceForm)
    .map(
      ({ field, label, example, value, read }) =>
        `<label class="lbl" for="new-${field}">${label}</label><input class="inp" id="new-${field}" data-price-field="${field}" inputmode="decimal" placeholder="${example}" value="${escapeHtml(value)}"><div class="sub" id="price-${field}" role="status">${readLine(read)}</div>`,
    )
    .join(
      '',
    )}<button class="btn y" data-act="savePrices">Lưu giá mới</button><div class="sub">Lịch sử căn ghi lại ai sửa và giá cũ.</div></div></div>`;
