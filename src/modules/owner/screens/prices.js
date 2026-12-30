import { priceBoxes, priceFormOf } from '../../../shared/change-prices.js';
import { book, escapeHtml, topBar } from '../format.js';

/* The company owner puts a price right. What is typed stays here while the book is saved in between. */
let form = null;
export const openForm = () => form;
export const dropForm = () => (form = null);

export const readLine = ({ text, isClear }) => `<b style="color:var(${isClear ? '--good' : '--redText'})">${escapeHtml(text)}</b>`;

export const pricesScreen = (id) => {
  if (form?.id !== id) form = priceFormOf(book.findHome(id));
  return (
    topBar('Sửa giá') +
    `<div class="body"><div class="cd price-form"><b style="font-size:18px">${escapeHtml(book.findHome(id).name)}</b>${priceBoxes(form)
      .map(
        ({ field, label, example, value, read }) =>
          `<label for="new-${field}">${label}</label><input id="new-${field}" data-price-field="${field}" inputmode="decimal" placeholder="${example}" value="${escapeHtml(value)}"><span id="price-${field}" role="status">${readLine(read)}</span>`,
      )
      .join(
        '',
      )}<button class="go" data-save-prices="${id}">Lưu giá mới</button><span class="lb">Lịch sử căn ghi lại ai sửa và giá cũ.</span></div></div>`
  );
};
