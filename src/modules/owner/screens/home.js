import { C, ten } from '../format.js';
import { choCard } from '../handover.js';
import { daSort, dak, feedCard } from '../parts.js';
import { ui } from '../state.js';
import { nha } from '../../../shared/widgets/house.js';

const scr_login =
  () => `<div class="login"><div class="logo">▲</div><div class="h1" style="color:#fff;font-size:24px">Màn hình chủ công ty</div>
 <div style="color:#B8BEC8;text-align:center">Số liệu khách hàng và nhân sự chỉ dành cho chủ doanh nghiệp</div>
 <button class="gbtn" data-login><span class="gdot">G</span>Đăng nhập bằng Google</button>
 <div style="color:#B8BEC8;font-size:13px;text-align:center">Chỉ tài khoản được chủ công ty cấp quyền mới vào được</div>
 <div class="demo">Bản mẫu: nút này chưa đăng nhập thật và không thu thông tin nào. Chạm để vào xem thử.</div></div>`;

const scr_home = () => {
  const y = C.KYH[ui.ky],
    ks = C.kyTrong(y[1]),
    qh = C.KH.filter(C.quaHan).length,
    cg = C.dangLam()
      .filter((p) => C.muc(p.ten).k === 'giup')
      .map((p) => p.ten),
    ds = daSort(),
    yeu = cg.includes('Hùng') ? 'Hùng' : cg[0];
  return `<div class="hero" style="padding-bottom:16px"><div class="hl"><span class="who">Chủ công ty</span><span style="display:flex;gap:8px"><button class="hbtn" data-tour aria-label="Xem hướng dẫn">?</button><button class="hbtn" data-logout>Đổi vai</button></span></div><div class="kyl" role="group" aria-label="Xem theo">${Object.keys(
    C.KYH,
  )
    .map((k) => `<button data-ky="${k}" aria-pressed="${k === ui.ky}" class="${k === ui.ky ? 'on' : ''}">${C.KYH[k][0]}</button>`)
    .join('')}</div>
 <div class="hb" id="so" style="margin-top:14px"><div><h1 style="font-size:18px;font-weight:600;line-height:1.1"><span style="font-size:52px;font-weight:800;color:#fff">${ks.length}</span><span style="font-size:22px;font-weight:600;color:#C9D0DE">/${y[2]}</span><br>căn đã chốt</h1></div>${nha(Math.min(ks.length, y[2]), y[2], y[2] > 5 ? 5 : y[2] > 1 ? 3 : 1, ks.length + ' trên ' + y[2] + ' căn')}</div>
 <button class="srch" style="min-height:48px;margin-top:0" data-go="search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>Tìm sale hoặc khách</button></div>
 <div class="body"><div id="cho" style="display:flex;flex-direction:column;gap:10px">${choCard()}</div><div class="sec">Mảng chính</div><div id="duan">${dak(ds[0], 0)}</div>
 <button class="go ghost" style="text-align:center" data-tab="da">Xem cả 3 mảng</button>
 <div class="sec">Cần để ý</div>
 <div class="g2"><button class="tile" data-tab="kh"><em>${qh}</em>khách quá hạn gọi lại</button><button class="tile" data-giup><em>${cg.length}</em>sale cần giúp</button></div>
 <div class="sec">Hôm nay nên làm</div>
 ${yeu ? `<button class="go" data-go="kem:${yeu}">Giúp ${yeu} gọi lại khách</button>` : ''}
 <button class="row rs" id="luat" data-go="luat"><span><b>Luật hoa hồng</b><br><span class="lb">${C.DA.map((d) => d.ten + ' ' + C.hhTxt(d.id)).join(' · ')}</span></span>${ten}</button>
 ${feedCard()}
 <div class="note"><b>Dữ liệu mẫu giả định: 50 khách.</b><br>Số chủ công ty cho biết: khoảng 10 sale, 240 khách và 3 căn chốt mỗi tháng.</div></div>`;
};
export { scr_home, scr_login };
