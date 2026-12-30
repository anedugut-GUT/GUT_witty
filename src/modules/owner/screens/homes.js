import { whyFixed } from '../../../shared/change-prices.js';
import { book, escapeHtml, formatDay, topBar } from '../format.js';
import { approvalButtons } from '../handover.js';
import { homeRow, linesByStaff, needsAttention, customerRow, funnel, staffRow, byPotential } from '../parts.js';
import { ui } from '../state.js';
import { homestayMonthsCard, homestayPlanCard, runningHomesCard } from './running-homes.js';
import { rateInput } from '../../../shared/widgets/commission-rules.js';
import { homeGridWithFilters } from '../../../shared/widgets/home-grid.js';

const homeDetailScreen = (id) => {
  const x = book.findHome(id),
    z = book.homeStatus(id),
    customers = book.customersOfHome(id);
  return (
    topBar(escapeHtml(x.name)) +
    `<div class="body">${book.photoGallery(x)}<div class="cd"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:20px">${book.homePrice(x)}</b><span class="pill ${z[0]}">${z[1]}</span></div><span class="lb">${x.id} · ${book.lineOf(x.line).name} · ${x.agent} phụ trách</span>${whyFixed(x, { hasDeposit: Boolean(book.depositHolder(x.id)), isOwner: true }) ? '' : `<button class="go ghost" style="margin-top:10px" data-go="prices:${x.id}">Sửa giá</button>`}<div class="steps">${book.HOME_STEPS.map(
      (_, i) => [book.homeStepName(x, i), i],
    )
      .map(([t, i]) => `<div class="${i < x.step ? 'done' : i === x.step ? 'now' : ''}"><i></i>${t}</div>`)
      .join('')}</div></div>
 ${x.step === 1 ? `<div>${approvalButtons(x)}</div>` : ''}
 ${x.line === 'HS' && x.step >= 4 ? homestayMonthsCard(x) : ''}
 ${book.needsAgent(x) ? `<button class="go ghost" style="text-align:center" data-go="assignHome:${x.id}">Giao căn cho người khác</button>` : ''}
 <div class="cd"><b>Phí môi giới</b><div style="display:flex;justify-content:space-between;padding:7px 0"><span class="lb">${book.commissionText(x.line)}${book.COMMISSION_CONFIRMED[x.line] ? '' : ' · mức thử'}</span><b>${x.line === 'HS' ? 'Tính khi khách ở' : book.formatMoney(book.baseCommission(x))}</b></div>${x.line === 'HS' ? '' : `<div style="display:flex;justify-content:space-between;padding:7px 0;border-top:1px solid var(--line)"><span class="lb">Công ty giữ</span><b>${book.formatMoney(book.companyPart(x))}</b></div>`}${x.line === 'MB' ? `<div style="display:flex;justify-content:space-between;padding:7px 0;border-top:1px solid var(--line)"><span class="lb">Khách cần vay (tùy chọn)</span><b>${customers.filter((c) => c.loan && !/không/i.test(c.loan)).length}/${customers.length}</b></div>` : ''}</div>
 ${book
   .homeFieldGroups(x)
   .map(
     (g, i) =>
       `<div class="cd"><b>${g[0]}</b>${i ? '' : '<span class="lb"> · thiếu là không lưu được</span>'}${g[1].map((r) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid var(--line)"><span class="lb">${r[0]}</span><b style="text-align:right">${r[1] === '' || r[1] == null ? '<span class="lb">Chưa ghi</span>' : escapeHtml(r[1])}</b></div>`).join('')}</div>`,
   )
   .join('')}
 <div class="sec">${x.line === 'HS' ? 'Chủ nhà' : 'Khách của căn này'} · ${customers.length}</div><div class="cd" style="padding:2px 12px">${customers.map((c) => customerRow(c)).join('') || '<div class="lb" style="padding:12px 0">Chưa có khách.</div>'}</div>
 <div class="cd"><b>Lịch sử căn</b>${x.history
   .slice()
   .reverse()
   .map(
     (h) => `<div style="padding:6px 0"><span class="lb">${formatDay(h.date)} · ${escapeHtml(h.who)}</span><br>${escapeHtml(h.text)}</div>`,
   )
   .join('')}</div></div>`
  );
};

const homesScreen = () => {
  const m = ui.filters.homeLine,
    lineHomes = book.HOMES.filter((k) => !m || k.line === m),
    bought = book.CUSTOMERS.filter((c) => c.line === 'MB' && book.isActive(c)),
    withLoan = bought.filter((c) => c.loan && !/không/i.test(c.loan)).length,
    dayOffset = book
      .activeStaff()
      .map((p) => [p.name, lineHomes.filter((k) => k.agent === p.name && book.needsAgent(k)).length])
      .filter((a) => a[1])
      .sort((a, b) => b[1] - a[1]);
  const levelButton = (t, s, r) =>
    `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line)"><span><b>${t}</b>${s ? `<br><span class="lb">${s}</span>` : ''}</span><span style="flex:none;text-align:right">${r}</span></div>`;
  return `<div class="hero" style="padding-bottom:18px"><h1>Căn nhà</h1><p>${book.HOMES.length} căn · dữ liệu mẫu giả định</p></div><div class="body">
 <div class="chips scroll-x" id="month-filter"><button data-home-line="" class="${m ? '' : 'on'}">Cả 3 mảng · ${book.HOMES.length}</button>${book.BUSINESS_LINES.map((d) => `<button data-home-line="${d.id}" class="${m === d.id ? 'on' : ''}">${d.name} · ${book.HOMES.filter((k) => k.line === d.id).length}</button>`).join('')}</div>
 <div>${homeGridWithFilters(lineHomes, (id) => `data-go="home:${id}"`)}</div>
 <div class="cd"><b style="font-size:17px">Hoa hồng</b> <span class="lb">bấm vào số để điền</span>${book.BUSINESS_LINES.filter(
   (d) => !m || d.id === m,
 )
   .map((d) => levelButton(d.name, book.COMMISSION_CONFIRMED[d.id] ? 'Chủ công ty đã điền' : 'Mức thử, chưa chốt', rateInput(d.id)))
   .join('')}</div>
 ${m && m !== 'MB' ? '' : `<div class="cd"><b style="font-size:17px">Vay ngân hàng</b> <span class="lb">chỉ khách mua, tùy chọn</span>${levelButton('Khách mua có vay', 'Khách thuê và homestay không cần bước này', `<b style="font-size:18px">${withLoan}/${bought.length}</b>`)}</div>`}
 <div class="cd"><b style="font-size:17px">Ai phụ trách căn</b> <span class="lb">bấm tên để xem</span><div class="chips" style="margin-top:8px">${dayOffset.map((a) => `<button data-go="agent:${a[0]}">${a[0]} · ${a[1]} căn</button>`).join('') || '<span class="lb">Chưa có ai.</span>'}</div></div>
 ${m ? `<button class="go ghost" style="text-align:center" data-go="line:${m}">Xem khách của mảng này</button>` : ''}</div>`;
};

const assignHomeScreen = (id) => {
  const x = book.findHome(id),
    r = book
      .activeStaff()
      .map((p) => p.name)
      .filter((n) => n !== x.agent)
      .sort((a, b) => (book.STAFF_BY_NAME[b].line === x.line) - (book.STAFF_BY_NAME[a].line === x.line));
  return (
    topBar('Giao căn nhà') +
    `<div class="body"><div class="cd"><b style="font-size:18px">${escapeHtml(x.name)}</b><br><span class="lb">${x.id} · ${book.lineOf(x.line).name} · ${x.agent} đang phụ trách</span><div class="chips" style="margin-top:10px">${r.map((n) => `<button data-assign-home="${x.id}|${n}">${n} · ${book.lineOf(book.STAFF_BY_NAME[n].line).name}</button>`).join('')}</div></div><div class="lb">Chỉ đổi người phụ trách căn. Khách vẫn do sale đang chăm giữ.</div></div>`
  );
};

const lineDetailScreen = (id) => {
  const all = linesByStaff(),
    x = all.find((a) => a.line.id === id),
    p = funnel(x.customers),
    g = needsAttention(x.customers);
  return (
    topBar(x.line.name) +
    `<div class="body">${id === 'HS' ? '<div class="cd inf" style="border:none"><b>Khách ở mảng này là chủ nhà</b><br>Họ nhờ công ty quản lý homestay. </div>' + homestayPlanCard() : ''}
 ${id === 'MB' ? '' : runningHomesCard(id)}
 <div class="g2"><div class="cd st"><b>${x.signed.length}</b><span class="lb">căn tháng này</span></div><div class="cd st"><b style="font-size:19px">${book.formatMoney(book.totalPrice(x.signed)).replace('0 đồng', '0 tỷ')}</b><span class="lb">${{ MB: 'giá trị đã ký', CT: 'tiền thuê mỗi tháng', HS: 'tiền khách ở' }[id]}</span></div></div>
 <div class="sec">Căn nhà · ${book.HOMES.filter((k) => k.line === id).length}</div><div class="cd" style="padding:2px 12px">${book.HOMES.filter(
   (k) => k.line === id,
 )
   .map(homeRow)
   .join('')}</div>
 <div class="sec">Khách đi tới đâu</div><div class="cd">${p.html
   .replace(/<button class="fb "/g, '<div class="fb"')
   .replace(/<\/button>/g, '</div>')
   .replace(/ data-funnel="\d"/g, '')}</div>
 <div class="sec">${x.staff.length} người đang bán</div>${byPotential(x.staff)
   .slice(0, ui.filters.showAll ? 99 : 6)
   .map(staffRow)
   .join(
     '',
   )}${x.staff.length > 6 ? `<button class="go ghost" style="text-align:center" data-show-all>${ui.filters.showAll ? 'Thu gọn' : 'Xem cả ' + x.staff.length + ' người'}</button>` : ''}
 <div class="sec">Khách cần gọi lại · ${g.length}</div><div class="cd" style="padding:2px 12px">${
   g
     .slice(0, 5)
     .map((c) => customerRow(c))
     .join('') || '<div class="lb" style="padding:12px 0">Không ai bị bỏ quên.</div>'
 }</div></div>`
  );
};
export { homeDetailScreen, lineDetailScreen, homesScreen, assignHomeScreen };
