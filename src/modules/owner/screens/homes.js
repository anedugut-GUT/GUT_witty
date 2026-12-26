import { C, esc, ngay, topBar } from '../format.js';
import { duyet } from '../handover.js';
import { canRow, daSort, gap, hoiHS, krow, pheu, srow, theoMuc } from '../parts.js';
import { ui } from '../state.js';
import { hhIn } from '../../../shared/widgets/commission-rules.js';
import { boCan } from '../../../shared/widgets/home-grid.js';

const scr_c = (id) => {
  const x = C.canNha(id),
    z = C.ttCan(id),
    ks = C.khCan(id);
  return (
    topBar(esc(x.ten)) +
    `<div class="body">${C.boAnh(x)}<div class="cd"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:20px">${C.giaNha(x)}</b><span class="pill ${z[0]}">${z[1]}</span></div><span class="lb">${x.id} · ${C.duan(x.da).ten} · ${x.phu} phụ trách</span><div class="steps">${C.CST.map(
      (_, i) => [C.tenCST(x, i), i],
    )
      .map(([t, i]) => `<div class="${i < x.st ? 'done' : i === x.st ? 'now' : ''}"><i></i>${t}</div>`)
      .join('')}</div></div>
 ${x.st === 1 ? `<div>${duyet(x)}</div>` : ''}
 ${x.da === 'HS' && x.st >= 4 ? hoiHS : ''}
 ${x.st < 4 ? `<button class="go ghost" style="text-align:center" data-go="gcan:${x.id}">Giao căn cho người khác</button>` : ''}
 <div class="cd"><b>Hoa hồng</b><div style="display:flex;justify-content:space-between;padding:7px 0"><span class="lb">${C.hhTxt(x.da)}${C.HHOK[x.da] ? '' : ' · mức thử'}</span><b>${x.da === 'HS' ? 'Tính khi khách ở' : C.tien(C.hhGoc(x))}</b></div>${x.da === 'MB' ? `<div style="display:flex;justify-content:space-between;padding:7px 0;border-top:1px solid #E1E4EA"><span class="lb">Khách cần vay (tùy chọn)</span><b>${ks.filter((c) => c.loan && !/không/i.test(c.loan)).length}/${ks.length}</b></div>` : ''}</div>
 ${C.oCan(x)
   .map(
     (g, i) =>
       `<div class="cd"><b>${g[0]}</b>${i ? '' : '<span class="lb"> · thiếu là không lưu được</span>'}${g[1].map((r) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid #E1E4EA"><span class="lb">${r[0]}</span><b style="text-align:right">${r[1] === '' || r[1] == null ? '<span class="lb">Chưa ghi</span>' : esc(r[1])}</b></div>`).join('')}</div>`,
   )
   .join('')}
 <div class="sec">${x.da === 'HS' ? 'Chủ nhà' : 'Khách của căn này'} · ${ks.length}</div><div class="cd" style="padding:2px 12px">${ks.map(krow).join('') || '<div class="lb" style="padding:12px 0">Chưa có khách.</div>'}</div>
 <div class="cd"><b>Lịch sử căn</b>${x.ls
   .slice()
   .reverse()
   .map((h) => `<div style="padding:6px 0"><span class="lb">${ngay(h.d)} · ${esc(h.who)}</span><br>${esc(h.t)}</div>`)
   .join('')}</div></div>`
  );
};

const scr_da = () => {
  const m = ui.F.mg,
    all0 = C.CAN.filter((k) => !m || k.da === m),
    mua = C.KH.filter((c) => c.da === 'MB' && C.dangCham(c)),
    vay = mua.filter((c) => c.loan && !/không/i.test(c.loan)).length,
    ng = C.dangLam()
      .map((p) => [p.ten, all0.filter((k) => k.phu === p.ten && k.st < 4).length])
      .filter((a) => a[1])
      .sort((a, b) => b[1] - a[1]);
  const muc = (t, s, r) =>
    `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #E1E4EA"><span><b>${t}</b>${s ? `<br><span class="lb">${s}</span>` : ''}</span><span style="flex:none;text-align:right">${r}</span></div>`;
  return `<div class="hero" style="padding-bottom:18px"><h1>Căn nhà</h1><p>${C.CAN.length} căn · dữ liệu mẫu giả định</p></div><div class="body">
 <div class="mucs truot" id="loc3"><button data-mg="" class="${m ? '' : 'on'}">Cả 3 mảng · ${C.CAN.length}</button>${C.DA.map((d) => `<button data-mg="${d.id}" class="${m === d.id ? 'on' : ''}">${d.ten} · ${C.CAN.filter((k) => k.da === d.id).length}</button>`).join('')}</div>
 <div>${boCan(all0, (id) => `data-go="c:${id}"`)}</div>
 <div class="cd"><b style="font-size:17px">Hoa hồng</b> <span class="lb">bấm vào số để điền</span>${C.DA.filter((d) => !m || d.id === m)
   .map((d) => muc(d.ten, C.HHOK[d.id] ? 'Chủ công ty đã điền' : 'Mức thử, chưa chốt', hhIn(d.id)))
   .join('')}</div>
 ${m && m !== 'MB' ? '' : `<div class="cd"><b style="font-size:17px">Vay ngân hàng</b> <span class="lb">chỉ khách mua, tùy chọn</span>${muc('Khách mua có vay', 'Khách thuê và homestay không cần bước này', `<b style="font-size:18px">${vay}/${mua.length}</b>`)}</div>`}
 <div class="cd"><b style="font-size:17px">Ai phụ trách căn</b> <span class="lb">bấm tên để xem</span><div class="mucs" style="margin-top:8px">${ng.map((a) => `<button data-go="p:${a[0]}">${a[0]} · ${a[1]} căn</button>`).join('') || '<span class="lb">Chưa có ai.</span>'}</div></div>
 ${m ? `<button class="go ghost" style="text-align:center" data-go="d:${m}">Xem khách của mảng này</button>` : ''}</div>`;
};

const scr_gcan = (id) => {
  const x = C.canNha(id),
    r = C.dangLam()
      .map((p) => p.ten)
      .filter((n) => n !== x.phu)
      .sort((a, b) => (C.MA[b].da === x.da) - (C.MA[a].da === x.da));
  return (
    topBar('Giao căn nhà') +
    `<div class="body"><div class="cd"><b style="font-size:18px">${esc(x.ten)}</b><br><span class="lb">${x.id} · ${C.duan(x.da).ten} · ${x.phu} đang phụ trách</span><div class="mucs" style="margin-top:10px">${r.map((n) => `<button data-cv="${x.id}|${n}">${n} · ${C.duan(C.MA[n].da).ten}</button>`).join('')}</div></div><div class="lb">Chỉ đổi người phụ trách căn. Khách vẫn do sale đang chăm giữ.</div></div>`
  );
};

const scr_d = (id) => {
  const all = daSort(),
    x = all.find((a) => a.d.id === id),
    p = pheu(x.ks),
    g = gap(x.ks);
  return (
    topBar(x.d.ten) +
    `<div class="body">${id === 'HS' ? '<div class="cd inf" style="border:none"><b>Khách ở mảng này là chủ nhà</b><br>Họ nhờ công ty quản lý homestay. Tên các bước là tạm.</div>' + hoiHS : ''}
 <div class="g2"><div class="cd st"><b>${x.ky.length}</b><span class="lb">căn tháng này</span></div><div class="cd st"><b style="font-size:19px">${C.tien(C.tong(x.ky)).replace('0 đồng', '0 tỷ')}</b><span class="lb">${{ MB: 'giá trị đã ký', CT: 'tiền thuê mỗi tháng', HS: 'tiền khách ở' }[id]}</span></div></div>
 <div class="sec">Căn nhà · ${C.CAN.filter((k) => k.da === id).length}</div><div class="cd" style="padding:2px 12px">${C.CAN.filter(
   (k) => k.da === id,
 )
   .map(canRow)
   .join('')}</div>
 <div class="sec">Khách đi tới đâu</div><div class="cd">${p.h
   .replace(/<button class="fb "/g, '<div class="fb"')
   .replace(/<\/button>/g, '</div>')
   .replace(/ data-f="\d"/g, '')}</div>
 <div class="sec">${x.n.length} người đang bán</div>${theoMuc(x.n)
   .slice(0, ui.F.het ? 99 : 6)
   .map(srow)
   .join(
     '',
   )}${x.n.length > 6 ? `<button class="go ghost" style="text-align:center" data-het>${ui.F.het ? 'Thu gọn' : 'Xem cả ' + x.n.length + ' người'}</button>` : ''}
 <div class="sec">Khách cần gọi lại · ${g.length}</div><div class="cd" style="padding:2px 12px">${g.slice(0, 5).map(krow).join('') || '<div class="lb" style="padding:12px 0">Không ai bị bỏ quên.</div>'}</div></div>`
  );
};
export { scr_c, scr_d, scr_da, scr_gcan };
