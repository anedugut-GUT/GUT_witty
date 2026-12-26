import { C, T1, ngay, topBar } from '../format.js';
import { canRow, krow, srow, theoMuc, viec } from '../parts.js';
import { ui } from '../state.js';
import { luatHH } from '../../../shared/widgets/commission-rules.js';
import { thangDo } from '../../../shared/widgets/potential.js';

const scr_ns = () => {
  const lam = C.dangLam(),
    nghi = C.NS.filter((p) => p.nghi),
    loc = lam.filter((p) => (!ui.F.da || C.daChinh(p.ten).id === ui.F.da) && (!ui.F.nhom || p.nhom == ui.F.nhom)),
    dem = (k) => loc.filter((p) => C.muc(p.ten).k === k).length,
    ds = theoMuc(loc.filter((p) => !ui.F.muc || C.muc(p.ten).k === ui.F.muc).map((p) => p.ten));
  return `<div class="hero" style="padding-bottom:18px"><h1>${lam.length} người đang làm</h1><p>Giao việc theo căn và mảng</p></div><div class="body">
 <div class="seg2"><button data-nghi="0" class="${ui.F.nghi ? '' : 'on'}">Đang làm · ${lam.length}</button><button data-nghi="1" class="${ui.F.nghi ? 'on' : ''}">Đã nghỉ · ${nghi.length}</button></div>
 ${
   ui.F.nghi
     ? nghi
         .sort((a, b) => b.nghi - a.nghi)
         .map((p) => srow(p.ten))
         .join('') + '<div class="lb">Người nghỉ rồi, khách và lịch sử chăm vẫn ở lại công ty.</div>'
     : `
 <div class="loc"><select data-sel="da" aria-label="Lọc theo mảng"><option value="">Mọi mảng</option>${C.DA.map((d) => `<option value="${d.id}" ${ui.F.da === d.id ? 'selected' : ''}>${d.ten}</option>`).join('')}</select></div>
 <div class="mucs"><button data-muc="" class="${ui.F.muc ? '' : 'on'}">Tất cả · ${loc.length}</button>${C.MUC.filter(
   (m) => dem(m.k) || ui.F.muc === m.k,
 )
   .map((m) => `<button data-muc="${m.k}" class="${ui.F.muc === m.k ? 'on' : ''}">${m.t} · ${dem(m.k)}</button>`)
   .join('')}</div>
 ${
   ds
     .slice(0, ui.F.het ? 99 : 8)
     .map(srow)
     .join('') || '<div class="cd lb">Không có ai khớp bộ lọc này.</div>'
 }${ds.length > 8 ? `<button class="go ghost" style="text-align:center" data-het>${ui.F.het ? 'Thu gọn' : 'Xem cả ' + ds.length + ' người'}</button>` : ''}
 <div class="lb">Số 4/5 là số dấu hiệu tốt người đó đạt. Sale cũng thấy đúng bảng này.</div>`
 }</div>`;
};

const scr_luat = () =>
  topBar('Luật hoa hồng') +
  `<div class="body">${luatHH(true)}<div class="lb">Sale xem được đúng trang này, nên không ai phải hỏi lại.</div></div>`;

const scr_kem = (n) => {
  const t = C.thang(n).filter((x) => !x.ok),
    q = C.cua(n).filter(C.quaHan).length;
  return (
    topBar('Giúp ' + n) +
    `<div class="body"><div class="cd sos" style="border:none"><b>Vì sao cần giúp</b><br>${q} khách quá hạn gọi lại · đạt ${C.diem(n)}/5 dấu hiệu tốt</div>
 <div class="sec">Làm lần lượt</div>
 <div class="cd" style="line-height:1.6"><ol style="margin:0;padding-left:20px">${
   t
     .slice(0, 3)
     .map((x) => `<li style="padding:4px 0">${x.x}</li>`)
     .join('') || '<li>Đã đạt đủ, chỉ cần giữ nhịp.</li>'
 }</ol></div>
 ${viec('kem' + n, 'Hẹn 30 phút, 9 giờ sáng mai', 'Đã hẹn ' + n + ' 9 giờ sáng mai', 'Chủ công ty hẹn ' + n + ' 9 giờ sáng mai, 30 phút', '')}
 <button class="go ghost" style="text-align:center" data-go="p:${n}">Xem hồ sơ của ${n}</button></div>`
  );
};

const scr_p = (n) => {
  const p = C.MA[n],
    m = C.muc(n),
    ds = C.cua(n),
    dang = ds.filter(C.dangCham),
    t = [2, 1, 0].map(C.dauThang),
    c3 = [0, 1, 2].map(
      (i) =>
        C.KH.filter((c) => {
          const d = C.ngayCo(c, 'ky');
          return d && C.chia(c)[n] && d >= t[i] && (i === 2 || d < t[i + 1]);
        }).length,
    ),
    mx = Math.max(...c3, 1),
    hh = C.hoaHong(n, T1),
    hhT = C.hoaHong(n, new Date(C.TODAY.getFullYear(), 0, 1)),
    sum = (a) => a.reduce((x, y) => x + y.tien, 0);
  const dau = `<div style="display:flex;align-items:center;gap:12px"><div class="av ${p.nghi ? 'warn' : m.z}">${n[0]}</div><div><div class="h1" style="margin:0">${n}</div><span class="lb">Bán chính: ${C.daChinh(n).ten}</span></div></div>`;
  const cot = `<div class="cd"><div class="lb">Căn đã ký, 3 tháng gần nhất</div><div style="display:flex;align-items:flex-end;gap:14px;height:86px;margin-top:6px">${c3.map((v, i) => `<div style="flex:1;text-align:center"><b>${v}</b><div style="height:${Math.max((v / mx) * 46, 3)}px;background:${i === 2 ? 'var(--navy)' : '#B8BEC8'};border-radius:5px 5px 0 0"></div><span class="lb">T${t[i].getMonth() + 1}</span></div>`).join('')}</div></div>`;
  if (p.nghi) {
    const da = C.KH.filter((c) => c.carer !== n && (c.truoc || []).includes(n));
    return (
      topBar('Hồ sơ người đã nghỉ') +
      `<div class="body">${dau}
 <div class="cd warn" style="border:none"><b>Nghỉ từ ${ngay(p.nghi)} · đã làm ${C.ngayLam(p)} ngày</b><br>Lý do: ${p.lydo}. Tài khoản đã khóa, không xem được khách nữa.</div>
 <div class="g2"><div class="cd st"><b>${dang.length}</b><span class="lb">khách chờ người nhận</span></div><div class="cd st"><b>${da.length}</b><span class="lb">khách đã giao lại</span></div></div>
 ${dang.length ? `<button class="go" data-go="giao">Giao ${dang.length} khách cho người khác</button>` + `<div class="cd" style="padding:2px 12px">${dang.map(krow).join('')}</div>` : ''}
 ${da.length ? `<div class="sec">Khách đã giao lại</div><div class="cd" style="padding:2px 12px">${da.map(krow).join('')}</div>` : ''}
 <div class="sec">Hoa hồng</div><div class="cd"><b style="font-size:19px">${C.tien(sum(hhT))}</b><br><span class="lb">từ ${hhT.length} căn trong năm. Khách đã giao mà ký sau này: ${n} hưởng một nửa.</span></div>${cot}</div>`
    );
  }
  return (
    topBar('Hồ sơ sale') +
    `<div class="body">${dau}
 <div class="sec">Có tiềm năng không?</div>${thangDo(n, true)}
 ${m.k === 'giup' || m.k === 'kem' ? `<button class="go" data-go="kem:${n}">Xem cách giúp ${n}</button>` : ''}
 <div class="g2"><div class="cd st"><b>${C.ngayLam(p)}</b><span class="lb">ngày làm việc</span></div><div class="cd st"><b style="font-size:19px">${C.tien(sum(hh))}</b><span class="lb">hoa hồng tháng này</span></div></div>
 ${cot}
 <div class="sec">Căn đang phụ trách · ${C.CAN.filter((k) => k.phu === n && k.st < 4).length}</div><div class="cd" style="padding:2px 12px">${
   C.CAN.filter((k) => k.phu === n && k.st < 4)
     .map(canRow)
     .join('') || '<div class="lb" style="padding:12px 0">Chưa phụ trách căn nào.</div>'
 }</div>
 <div class="sec">Dặn ${n}</div><div class="cd"><input id="dan" aria-label="Lời dặn" placeholder="Ví dụ: Sáng mai gọi khách mới trước" style="width:100%;min-height:48px;border:1px solid #C3C8D0;border-radius:12px;padding:0 12px;font:inherit"><button class="go" style="margin-top:8px;text-align:center" data-dan="${n}">Gửi lời dặn</button></div>
 <div class="sec">Khách đang chăm · ${dang.length}</div><div class="cd" style="padding:2px 12px">${dang.map(krow).join('') || '<div class="lb" style="padding:12px 0">Chưa có khách.</div>'}</div></div>`
  );
};
export { scr_kem, scr_luat, scr_ns, scr_p };
