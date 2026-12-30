import { book, topBar } from '../format.js';
import { measure, mendFirst } from '../measures.js';

const WORDS = {
  cameByThemselves: ['Khách tự vào sổ, sale khỏi gõ', 'Gắn link công ty vào fanpage, Zalo và tin đăng.'],
  calledInADay: ['Khách mới được gọi trong một ngày', 'Xem khách mới có hiện đầu danh sách của sale không.'],
  hasNextStep: ['Khách nào cũng có ngày hẹn kế', 'Hỏi một sale vì sao bỏ trống ngày hẹn.'],
  stayed: ['Sale nghỉ, khách được người mới gọi', 'Giao khách ngay hôm sale nghỉ.'],
  agentsUsingIt: ['Sale có ghi sổ trong 7 ngày', 'Ngồi cạnh một sale không mở app, xem vướng ở đâu.'],
};

const row = ({ id, percent, count, enough, bar, isEnough, isGood }) => {
  const [name] = WORDS[id];
  const state = !isEnough ? 'few' : isGood ? 'good' : 'low';
  const words = !isEnough ? `Mới có ${count}, cần ${enough} mới kết luận được` : isGood ? `Đạt, mốc ${bar}%` : `Chưa đạt, mốc ${bar}%`;
  return `<div class="measure ${state}"><div class="measure-head"><b>${name}</b><strong>${isEnough ? percent + '%' : '…'}</strong></div>
 <div class="measure-bar" aria-hidden="true"><i style="width:${isEnough ? percent : 0}%"></i><u style="left:${bar}%"></u></div><span class="lb">${words}</span></div>`;
};

export const measuresScreen = () => {
  const measures = measure(book);
  const first = mendFirst(measures);
  return (
    topBar('App có đáng dùng không?') +
    `<div class="body"><div class="cd"><b style="font-size:18px">${first ? 'Sửa một chỗ này trước' : 'Chưa có chỗ nào phải sửa gấp'}</b><p class="reading">${first ? `<b>${WORDS[first.id][0]}</b>: ${first.percent}%. ${WORDS[first.id][1]}` : 'Chỗ nào ít số quá thì chờ thêm, đừng vội khen hay chê.'}</p></div>
 <div class="cd">${measures.map(row).join('')}</div>
 <div class="note"><b>Số này chấm app, không chấm người.</b><br>Mốc đặt ngày 30/12/2026, trước khi chạy thử, và là đề xuất của nhóm. Không đạt thì sửa app, đừng ép sale.</div></div>`
  );
};
