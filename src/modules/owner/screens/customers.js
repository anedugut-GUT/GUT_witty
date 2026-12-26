import { BUOC, C, esc, kIc, ngay, ten, topBar, vn } from '../format.js';
import { chon, hoanTac } from '../handover.js';
import { YC, gap, hoiHS, krow, kst, pheu, viec } from '../parts.js';
import { ui } from '../state.js';

const scr_giao1 = (id) => {
  const c = C.tim(id);
  return (
    topBar('Đổi người chăm') +
    `<div class="body">${hoanTac()}<div class="cd"><b style="font-size:18px">${esc(c.name)}</b><br><span class="lb">${esc(c.carer)} đang chăm</span>${C.stageOf(c) < 5 ? chon(c) : '<div class="lb" style="margin-top:8px">Khách đã ký, không cần đổi.</div>'}</div></div>`
  );
};

const scr_kh = () => {
  const all = C.KH.filter((c) => !ui.F.kda || c.da === ui.F.kda),
    p = pheu(all, ui.st.filter),
    ds = ui.st.filter === null ? gap(all) : all.filter((c) => Math.min(C.stageOf(c), 5) === ui.st.filter),
    qh = all.filter(C.quaHan).length;
  return `<div class="hero" style="padding-bottom:18px"><h1>Khách hàng</h1><p>${vn(all.length)} khách trong sổ · dữ liệu mẫu giả định</p></div><div class="body">
 <div class="loc"><select data-sel="kda" aria-label="Lọc theo mảng"><option value="">Mọi mảng</option>${C.DA.map((d) => `<option value="${d.id}" ${ui.F.kda === d.id ? 'selected' : ''}>${d.ten}</option>`).join('')}</select></div>
 <div class="cd sos" style="border:none"><div style="font-size:14px">Chỗ rơi khách nhiều nhất</div><b style="font-size:17px">${p.v[p.w - 1] - p.v[p.w]} khách dừng trước bước ${BUOC[p.w]}</b></div>
 ${qh ? viec('chia', 'Nhắc sale gọi ' + qh + ' khách quá hạn', 'Đã nhắc sale', 'Chủ công ty nhắc sale gọi ' + qh + ' khách quá hạn', '').replace('data-do=', 'data-nhacall="1" data-do=') : ''}
 <div class="sec">Khách đi qua 6 bước</div><div class="cd">${p.h}<div class="lb" style="margin-top:6px">Bấm một bước để xem khách ở bước đó</div></div>
 <div class="sec">${ui.st.filter === null ? 'Khách cần gọi lại' : 'Đang ở bước ' + BUOC[ui.st.filter]} · ${ds.length}</div>
 <div class="cd" style="padding:2px 12px">${
   ds
     .slice(0, ui.F.het ? 999 : 8)
     .map(krow)
     .join('') || '<div class="lb" style="padding:12px 0">Không có khách nào.</div>'
 }</div>${ds.length > 8 ? `<button class="go ghost" style="text-align:center" data-het>${ui.F.het ? 'Thu gọn' : 'Xem cả ' + ds.length + ' khách'}</button>` : ''}</div>`;
};

const scr_search = () =>
  topBar('Tìm kiếm') +
  `<div class="body"><input id="q" placeholder="Gõ tên sale hoặc khách, ví dụ Lan" autocomplete="off"><div id="res" style="display:flex;flex-direction:column;gap:8px"></div></div>`;

const scr_k = (id) => {
  const c = C.tim(id),
    s = C.stageOf(c),
    z = kst(c),
    n = C.next(c),
    ch = C.chia(c),
    gop = Object.keys(ch);
  return (
    topBar('Hồ sơ khách') +
    `<div class="body">
 <div style="display:flex;align-items:center;gap:12px"><div class="av ${z[0]}">${c.name.split(' ').pop()[0]}</div><div><div class="h1" style="margin:0">${esc(c.name)}</div><span class="pill ${z[0]}">${z[1]}</span></div></div>
 <div class="cd"><div class="lb">${C.duan(c.da).ten}${c.can ? ' · căn ' + c.can : ' · chưa chọn căn'}${c.gia ? ' · ' + C.giaCan(c) : ''}</div><div class="steps">${BUOC.map(
   (_, i) => [C.tenB(c, i), i],
 )
   .map(([x, i]) => `<div class="${i < s ? 'done' : i === s ? (z[0] === 'sos' ? 'stuck' : 'now') : ''}"><i></i>${x}</div>`)
   .join('')}</div></div>
 ${c.da === 'HS' && s >= 5 ? hoiHS : ''}
 ${s < 5 ? `<div class="cd ${z[0]}" style="border:none"><div style="font-size:14px">Việc tiếp theo</div><b>${C.choNhan(c) ? 'Giao cho người mới' : esc(n.t)}</b></div>${C.choNhan(c) ? `<button class="go" data-go="giao">Chọn người nhận khách</button>` : viec(c.id, 'Nhắc ' + c.carer + ' làm hôm nay', 'Đã nhắc ' + c.carer, 'Chủ công ty nhắc ' + c.carer + ': ' + c.name, '').replace('data-do=', 'data-nhac="' + c.carer + '" data-do=')}` : ''}
 <div class="cd"><div class="lb">Hoa hồng căn này${s < 5 ? ' nếu khách ký' : ''}${C.HHOK[c.da] ? '' : ' · mức thử'}</div>${c.gia ? gop.map((x) => `<div style="display:flex;justify-content:space-between;padding:4px 0"><span>${x} · ${Math.round(ch[x] * 100)}%</span><b>${C.tien(C.hhCan(c, x))}</b></div>`).join('') + (gop.length > 1 ? '<span class="lb">Khách đã chuyển người nên chia đôi, không cộng chồng.</span>' : '') : 'Chưa có giá căn'}</div>
 <div class="cd"><div class="lb">Chuyện đã xảy ra</div>${c.hist
   .slice(-6)
   .map(
     (h) =>
       `<div style="padding:5px 0"><span class="lb">${kIc(h.k, 15)} ${ngay(h.d)} · ${esc(h.who)}${['Gọi', 'Zalo', 'Gặp'].includes(h.k) ? ' · ' + h.k : ''}</span><br>${esc(h.said ? '“' + h.said + '”' : h.note || h.sig.map((x) => C.tenSig(c, x)).join(', ') || h.k)}</div>`,
   )
   .join('')}</div>
 ${c.can ? `<button class="row rs" data-go="c:${c.can}"><span>${c.da === 'HS' ? 'Nhà của khách' : 'Căn khách xem'}: <b>${esc(C.canNha(c.can).ten)}</b></span>${ten}</button>` : ''}
 <div class="cd"><b>Bảo mật</b><div style="padding:4px 0">Khách đồng ý liên lạc qua <b>${c.dongY.kenh}</b> từ ${ngay(c.dongY.d)}</div><div class="lb">Ai đã xem số điện thoại</div>${
   C.AUDIT.filter((a) => a.c === c.id)
     .slice(0, 4)
     .map((a) => `<div style="padding:3px 0">${ngay(a.d)} · ${esc(a.who)}</div>`)
     .join('') || '<div style="padding:3px 0">Chưa ai xem.</div>'
 }<div class="lb" style="margin-top:6px">Khách yêu cầu</div><div class="mucs" style="margin-top:4px">${YC.map((y, i) => `<button data-yc="${c.id}|${i}">${y}</button>`).join('')}</div></div>
 ${s < 5 ? `<button class="go ghost" style="text-align:center" data-go="giao1:${c.id}">Đổi người chăm</button>` : ''}
 <button class="row rs" data-go="p:${c.carer}"><span>Người chăm: <b>${c.carer}</b></span>${ten}</button></div>`
  );
};
export { scr_giao1, scr_k, scr_kh, scr_search };
