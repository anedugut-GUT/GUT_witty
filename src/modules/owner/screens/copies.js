import { book, topBar } from '../format.js';

/* Copies of the book, made every night by the server. Filled in when the server answered. */
const state = { copies: null, error: '', sureAbout: '' };
export const copiesState = state;

const dayWords = (day) => day.split('-').reverse().join('/');
const row = ({ id, day, isBeforeRestore, customers, homes }) =>
  `<div class="copy-row"><span><b>${isBeforeRestore ? 'Trước lần khôi phục ' : 'Đêm '}${dayWords(day)}</b><br><span class="lb">${customers} khách, ${homes} căn</span></span>${
    state.sureAbout === id
      ? `<span class="copy-sure"><b>Đưa sổ về bản này?</b><span class="lb">Phần ghi sau đó sẽ mất khỏi sổ. Bản hôm nay được cất lại.</span><button class="go danger" data-copy-restore="${id}">Khôi phục</button><button class="go ghost" data-copy-ask="">Thôi</button></span>`
      : `<button class="go ghost" style="width:auto;flex:none" data-copy-ask="${id}">Khôi phục</button>`
  }</div>`;

export const copiesScreen = () =>
  topBar('Bản sao của sổ') +
  `<div class="body"><div class="cd"><b style="font-size:18px">Mỗi đêm sổ được cất một bản</b><p class="reading">Lỡ xóa hay sửa nhầm nhiều thì đưa sổ về một đêm trước. Sổ hiện có ${book.CUSTOMERS.length} khách.</p></div>
 <div class="cd" style="padding:2px 12px">${
   state.error
     ? `<div style="padding:12px 0">${state.error}</div>`
     : !state.copies
       ? '<div class="lb" style="padding:12px 0">Đang mở…</div>'
       : state.copies.map(row).join('') || '<div class="lb" style="padding:12px 0">Chưa có bản nào. Bản đầu tiên có sau đêm nay.</div>'
 }</div></div>`;
