import { book, chevron } from '../format.js';
import { customerScreensRow } from './customer-screens.js';
import { decisionsCard } from '../handover.js';
import { linesByStaff, lineCard, feedCard } from '../parts.js';
import { ui } from '../state.js';
import { houseDrawing } from '../../../shared/widgets/house.js';

const loginScreen =
  () => `<div class="login"><div class="logo">▲</div><div class="h1" style="color:#fff;font-size:24px">Màn hình chủ công ty</div>
 <div style="color:#B8BEC8;text-align:center">Số liệu khách hàng và nhân sự chỉ dành cho chủ doanh nghiệp</div>
 <button class="gbtn" data-login><span class="gdot">G</span>Đăng nhập bằng Google</button>
 <div style="color:#B8BEC8;font-size:13px;text-align:center">Chỉ tài khoản được chủ công ty cấp quyền mới vào được</div>
 <div class="demo">Bản mẫu: nút này chưa đăng nhập thật và không thu thông tin nào. Chạm để vào xem thử.</div></div>`;

const overviewScreen = () => {
  const y = book.PERIODS[ui.period],
    customers = book.signedSince(y[1]),
    overdue = book.CUSTOMERS.filter(book.isOverdue).length,
    needHelp = book
      .activeStaff()
      .filter((p) => book.levelOf(p.name).kind === 'help')
      .map((p) => p.name),
    list = linesByStaff(),
    weakest = needHelp.includes('Hùng') ? 'Hùng' : needHelp[0];
  return `<div class="hero" style="padding-bottom:16px"><div class="hl"><span class="who">Chủ công ty</span><span style="display:flex;gap:8px"><button class="hbtn" data-tour aria-label="Xem hướng dẫn">?</button><button class="hbtn" data-logout>${parent.person ? 'Đăng xuất' : 'Đổi vai'}</button></span></div><div class="period-tabs" role="group" aria-label="Xem theo">${Object.keys(
    book.PERIODS,
  )
    .map(
      (k) =>
        `<button data-period="${k}" aria-pressed="${k === ui.period}" class="${k === ui.period ? 'on' : ''}">${book.PERIODS[k][0]}</button>`,
    )
    .join('')}</div>
 <div class="hb" id="signed-count" style="margin-top:14px"><div><h1 style="font-size:18px;font-weight:600;line-height:1.1"><span style="font-size:52px;font-weight:800;color:#fff">${customers.length}</span><span style="font-size:22px;font-weight:600;color:#C9D0DE">/${y[2]}</span><br>căn đã chốt</h1></div>${houseDrawing(Math.min(customers.length, y[2]), y[2], y[2] > 5 ? 5 : y[2] > 1 ? 3 : 1, customers.length + ' trên ' + y[2] + ' căn')}</div>
 <button class="srch" style="min-height:48px;margin-top:0" data-go="search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>Tìm sale hoặc khách</button></div>
 <div class="body"><div id="decisions" style="display:flex;flex-direction:column;gap:10px">${decisionsCard()}</div><div class="sec">Mảng chính</div><div id="main-line">${lineCard(list[0], 0)}</div>
 <button class="go ghost" style="text-align:center" data-tab="homes">Xem cả 3 mảng</button>
 <div class="sec">Cần để ý</div>
 <div class="g2"><button class="tile" data-tab="customers"><em>${overdue}</em>khách quá hạn gọi lại</button><button class="tile" data-need-help><em>${needHelp.length}</em>sale cần giúp</button></div>
 <div class="sec">Hôm nay nên làm</div>
 ${weakest ? `<button class="go" data-go="coaching:${weakest}">Giúp ${weakest} gọi lại khách</button>` : ''}
 <button class="row rs" id="commission-rules" data-go="commissionRules"><span><b>Luật hoa hồng</b><br><span class="lb">${book.BUSINESS_LINES.map((d) => d.name + ' ' + book.commissionText(d.id)).join(' · ')}</span></span>${chevron}</button>
 ${customerScreensRow()}
 ${feedCard()}
 <div class="note"><b>Dữ liệu mẫu giả định: 50 khách.</b><br>Số chủ công ty cho biết: khoảng 10 sale, 240 khách và 3 căn chốt mỗi tháng.</div></div>`;
};
export { overviewScreen, loginScreen };
