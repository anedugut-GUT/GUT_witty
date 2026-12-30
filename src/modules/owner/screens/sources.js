import { topBar } from '../format.js';

/* One address for each place, so the book knows where a customer came from. The words after "from" are the ones the server knows. */
const PLACES = [
  ['fanpage', 'Fanpage', 'Gắn vào nút "Gửi tin" hoặc bài ghim'],
  ['zalo', 'Zalo công ty', 'Gửi cho khách hỏi lần đầu'],
  ['post', 'Tin đăng', 'Để cuối mỗi tin bán, cho thuê'],
  ['card', 'Danh thiếp', 'Dùng để tạo mã QR'],
];

export const sourcesScreen = () =>
  topBar('Để khách tự vào sổ') +
  `<div class="body"><div class="cd"><b style="font-size:18px">Khách bấm link, để lại số</b><p class="reading">Sổ tự tạo khách, tự giao cho sale đang giữ ít khách nhất, và nhớ khách từ đâu tới. Sale khỏi gõ.</p></div>
 <div class="cd" style="padding:2px 12px">${PLACES.map(([code, name, hint]) => `<div class="row" style="padding:12px 0"><span><b>${name}</b><br><span class="lb">${hint}</span></span><button class="go ghost" style="width:auto;flex:none" data-copy-source="${code}">Chép link</button></div>`).join('')}</div>
 <div class="note">Tin khách nhắn trong Zalo riêng của sale thì máy chưa tự lấy được. Sale dán tin vào phiếu thêm khách.</div></div>`;
