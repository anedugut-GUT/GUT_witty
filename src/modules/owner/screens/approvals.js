import { tellFloor } from '../../../shared/home-prices.js';
import { daysWithoutAgent } from '../company-state.js';
import { book, escapeHtml, topBar } from '../format.js';
import { agentChoices, approvalButtons, homesWithoutAgent, undoBar, suitableAgents } from '../handover.js';
import { ui } from '../state.js';

const paperCheckScreen = () => {
  const list = book.HOMES.filter((x) => x.step === 1);
  return (
    topBar('Kiểm giấy tờ') +
    `<div class="body">${list.map((x) => `<div class="cd"><b style="font-size:17px">${escapeHtml(x.name)}</b><br><span class="lb">${x.id} · ${book.homePrice(x)} · ${x.agent} ghi</span><br><span class="lb">Giá sàn: ${x.floorPrice ? tellFloor(Number(x.floorPrice), x.line) : 'chưa ghi'}</span>${x.line === 'MB' ? `<br><span class="lb">Sổ: ${escapeHtml(x.titleHolder || 'chưa ghi')}</span>` : ''}${approvalButtons(x)}<button class="go ghost" style="margin-top:8px;text-align:center" data-go="home:${x.id}">Xem căn nhà</button></div>`).join('') || '<div class="done-note">Không còn căn nào chờ kiểm.</div>'}</div>`
  );
};

/* Who cannot wait: somebody was promised a call, then who waits longest. A signed customer has no hurry. */
const comesFirst = (one, other) =>
  book.stageOf(one) >= 5 !== book.stageOf(other) >= 5
    ? book.stageOf(one) - book.stageOf(other)
    : (one.callbackAt || '9').localeCompare(other.callbackAt || '9') || daysWithoutAgent(other.carer) - daysWithoutAgent(one.carer);

const handoverScreen = () => {
  const list = book.CUSTOMERS.filter(book.needsNewAgent).sort(comesFirst),
    homes = homesWithoutAgent(),
    // One person can take everyone only when all of them are in the same line.
    oneLineAgents = list.length && list.every((c) => c.line === list[0].line) ? suitableAgents(list[0]).slice(0, 4) : [];
  return (
    topBar('Giao khách và căn nhà') +
    `<div class="body">${undoBar()}${
      list.length
        ? `<div class="cd"><b style="font-size:18px">Giao hết ${list.length} khách một lần</b><div class="chips" style="margin-top:8px"><button data-assign-all="" class="on">Chia đều, đúng mảng</button>${oneLineAgents.map((n) => `<button data-assign-all="${n}">Hết cho ${n}</button>`).join('')}</div></div><div class="sec">Hoặc giao từng khách</div>`
        : '<div class="done-note">Khách nào cũng có người chăm.</div>'
    }
 ${list.map((c) => `<div class="cd"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:17px">${escapeHtml(c.name)}</b><span class="pill sos">chờ ${daysWithoutAgent(c.carer)} ngày</span></div><span class="lb">${book.stageName(c, book.stageOf(c))} · ${book.lineOf(c.line).name} · ${c.carer} đã nghỉ${c.price ? ' · ' + book.formatPrice(c) : ''}</span>${ui.pickedCustomer === c.id ? agentChoices(c) : `<button class="go ghost" style="margin-top:8px;text-align:center" data-pick-agent="${c.id}">Chọn người nhận</button>`}</div>`).join('')}
 ${homes.length ? `<div class="sec">Căn chưa có ai phụ trách · ${homes.length}</div><div class="cd"><button class="go" style="text-align:center" data-assign-all-homes>Giao hết ${homes.length} căn, chia đều</button><div class="lb" style="margin-top:8px">Mỗi căn về người cùng mảng đang giữ ít căn nhất.</div></div>${homes.map((home) => `<button class="row rs" data-go="assignHome:${home.id}"><span><b>${escapeHtml(home.name)}</b><br><span class="lb">${home.id} · ${home.agent} nghỉ ${daysWithoutAgent(home.agent)} ngày trước · bấm để chọn người</span></span></button>`).join('')}` : ''}
 <div class="lb">Lịch sử chăm đi theo khách. Bán được nhà thì sale đang chăm nhận một nửa phần của sale, các sale trước nhận nửa còn lại. Khách đã ký thì hoa hồng giữ như lúc ký.</div></div>`
  );
};
export { handoverScreen, paperCheckScreen };
