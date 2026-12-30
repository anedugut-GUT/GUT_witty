import { customersToRemind } from '../company-state.js';
import { SALE_STAGES, book, escapeHtml, channelIcon, formatDay, chevron, topBar, formatNumber } from '../format.js';
import { agentChoices, undoBar } from '../handover.js';
import {
  CUSTOMER_REQUESTS,
  needsAttention,
  homestayQuestion,
  customerRow,
  customerStatus,
  funnel,
  remindAllButton,
  remindButton,
} from '../parts.js';
import { privacyCard } from '../privacy.js';
import { ui } from '../state.js';

const changeAgentScreen = (id) => {
  const c = book.findCustomer(id);
  return (
    topBar('Đổi người chăm') +
    `<div class="body">${undoBar()}<div class="cd"><b style="font-size:18px">${escapeHtml(c.name)}</b><br><span class="lb">${escapeHtml(c.carer)} đang chăm</span>${book.stageOf(c) < 5 || book.needsNewAgent(c) ? agentChoices(c) : '<div class="lb" style="margin-top:8px">Khách đã ký, không cần đổi.</div>'}</div></div>`
  );
};

const customersScreen = () => {
  const all = book.CUSTOMERS.filter((c) => !ui.filters.customerLine || c.line === ui.filters.customerLine),
    p = funnel(all, ui.view.filter),
    list = ui.view.filter === null ? needsAttention(all) : all.filter((c) => Math.min(book.stageOf(c), 5) === ui.view.filter),
    overdue = all.filter(book.isOverdue).length;
  return `<div class="hero" style="padding-bottom:18px"><h1>Khách hàng</h1><p>${formatNumber(all.length)} khách trong sổ · dữ liệu mẫu giả định</p></div><div class="body">
 <div class="filters"><select data-list-filter="customerLine" aria-label="Lọc theo mảng"><option value="">Mọi mảng</option>${book.BUSINESS_LINES.map((d) => `<option value="${d.id}" ${ui.filters.customerLine === d.id ? 'selected' : ''}>${d.name}</option>`).join('')}</select></div>
 <div class="cd sos" style="border:none"><div style="font-size:14px">Chỗ rơi khách nhiều nhất</div><b style="font-size:17px">${p.counts[p.worst - 1] - p.counts[p.worst]} khách dừng trước bước ${SALE_STAGES[p.worst]}</b></div>
 ${overdue ? remindAllButton(ui.filters.customerLine, customersToRemind(ui.filters.customerLine).length) : ''}
 <div class="sec">Khách đi qua 6 bước</div><div class="cd">${p.html}<div class="lb" style="margin-top:6px">Bấm một bước để xem khách ở bước đó</div></div>
 <div class="sec">${ui.view.filter === null ? 'Khách cần gọi lại' : 'Đang ở bước ' + SALE_STAGES[ui.view.filter]} · ${list.length}</div>
 <div class="cd" style="padding:2px 12px">${
   list
     .slice(0, ui.filters.showAll ? 999 : 8)
     .map((c) => customerRow(c))
     .join('') || '<div class="lb" style="padding:12px 0">Không có khách nào.</div>'
 }</div>${list.length > 8 ? `<button class="go ghost" style="text-align:center" data-show-all>${ui.filters.showAll ? 'Thu gọn' : 'Xem cả ' + list.length + ' khách'}</button>` : ''}</div>`;
};

const searchScreen = () =>
  topBar('Tìm kiếm') +
  `<div class="body"><input id="q" placeholder="Gõ tên sale hoặc khách, ví dụ Lan" autocomplete="off"><div id="res" style="display:flex;flex-direction:column;gap:8px"></div></div>`;

const customerDetailScreen = (id) => {
  const c = book.findCustomer(id),
    s = book.stageOf(c),
    z = customerStatus(c),
    n = book.nextTask(c),
    split = book.commissionSplit(c),
    sharers = Object.keys(split);
  return (
    topBar('Hồ sơ khách') +
    `<div class="body">
 <div style="display:flex;align-items:center;gap:12px"><div class="av ${z[0]}">${c.name.split(' ').pop()[0]}</div><div><div class="h1" style="margin:0">${escapeHtml(c.name)}</div><span class="pill ${z[0]}">${z[1]}</span></div></div>
 <div class="cd"><div class="lb">${book.lineOf(c.line).name}${c.homeId ? ' · căn ' + c.homeId : ' · chưa chọn căn'}${c.price ? ' · ' + book.formatPrice(c) : ''}</div><div class="steps">${SALE_STAGES.map(
   (_, i) => [book.stageName(c, i), i],
 )
   .map(([x, i]) => `<div class="${i < s ? 'done' : i === s ? (z[0] === 'sos' ? 'stuck' : 'now') : ''}"><i></i>${x}</div>`)
   .join('')}</div></div>
 ${c.line === 'HS' && s >= 5 ? homestayQuestion : ''}
 ${s < 5 || book.needsNewAgent(c) ? `<div class="cd ${z[0]}" style="border:none"><div style="font-size:14px">Việc tiếp theo</div><b>${book.needsNewAgent(c) ? 'Giao cho người mới' : escapeHtml(n.text)}</b></div>${book.needsNewAgent(c) ? `<button class="go" data-go="handover">Chọn người nhận khách</button>` : remindButton(c, 'Nhắc ' + c.carer + ' làm hôm nay')}` : ''}
 <div class="cd"><div class="lb">Hoa hồng tạm tính${s < 5 ? ' nếu khách ký' : ''}${book.COMMISSION_CONFIRMED[c.line] ? '' : ' · chưa chốt mức'}</div>${c.price ? `<div style="display:flex;justify-content:space-between;padding:4px 0"><span>Khách trả phí</span><b>${book.formatMoney(book.baseCommission(c))}</b></div><div style="display:flex;justify-content:space-between;padding:4px 0"><span>Công ty giữ · ${100 - book.agentShareOf(c)}%</span><b>${book.formatMoney(book.companyPart(c))}</b></div>` + sharers.map((x) => `<div style="display:flex;justify-content:space-between;padding:4px 0"><span>${x} · ${Math.round(split[x] * 100)}%</span><b>${book.formatMoney(book.commissionOf(c, x))}</b></div>`).join('') + (sharers.length > 1 ? '<span class="lb">Chia như đã chốt lúc ký.</span>' : '') : 'Chưa có giá căn'}</div>
 <div class="cd"><div class="lb">Chuyện đã xảy ra</div>${c.hist
   .slice(-6)
   .map(
     (h) =>
       `<div style="padding:5px 0"><span class="lb">${channelIcon(h.channel, 15)} ${formatDay(h.date)} · ${escapeHtml(h.who)}${['Gọi', 'Zalo', 'Gặp'].includes(h.channel) ? ' · ' + h.channel : ''}</span><br>${escapeHtml(h.said ? '“' + h.said + '”' : h.note || h.signals.map((x) => book.signalName(c, x)).join(', ') || h.channel)}</div>`,
   )
   .join('')}</div>
 ${c.homeId ? `<button class="row rs" data-go="home:${c.homeId}"><span>${c.line === 'HS' ? 'Nhà của khách' : 'Căn khách xem'}: <b>${escapeHtml(book.findHome(c.homeId).name)}</b></span>${chevron}</button>` : ''}
 <div class="cd"><b>Bảo mật</b><div style="padding:4px 0">Khách đồng ý liên lạc qua <b>${c.consent.channel}</b> từ ${formatDay(c.consent.date)}</div><div class="lb">Ai đã xem số điện thoại</div>${
   book.PHONE_VIEWS.filter((a) => a.customerId === c.id)
     .slice(0, 4)
     .map((a) => `<div style="padding:3px 0">${formatDay(a.date)} · ${escapeHtml(a.who)}</div>`)
     .join('') || '<div style="padding:3px 0">Chưa ai xem.</div>'
 }<div class="lb" style="margin-top:6px">Khách yêu cầu</div><div class="chips" style="margin-top:4px">${CUSTOMER_REQUESTS.map((y, i) => `<button data-request="${c.id}|${i}">${y}</button>`).join('')}</div></div>
 ${s < 5 || book.needsNewAgent(c) ? `<button class="go ghost" style="text-align:center" data-go="changeAgent:${c.id}">Đổi người chăm</button>` : ''}
 ${book.stopped.careStateOf(c) === 'active' ? '' : `<button class="go ghost" data-resume-care="${c.id}">Mở lại, ${escapeHtml(c.carer)} chăm tiếp</button>`}
 ${privacyCard(c)}
 <button class="row rs" data-go="agent:${c.carer}"><span>Người chăm: <b>${c.carer}</b></span>${chevron}</button></div>`
  );
};
export { changeAgentScreen, customerDetailScreen, customersScreen, searchScreen };
