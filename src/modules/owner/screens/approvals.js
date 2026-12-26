import { C, esc, topBar } from '../format.js';
import { chon, duyet, hoanTac, nguoiNhan } from '../handover.js';
import { ui } from '../state.js';

const scr_kiem = () => {
  const ds = C.CAN.filter((x) => x.st === 1);
  return (
    topBar('Kiểm giấy tờ') +
    `<div class="body">${ds.map((x) => `<div class="cd"><b style="font-size:17px">${esc(x.ten)}</b><br><span class="lb">${x.id} · ${C.giaNha(x)} · ${x.phu} ghi</span>${x.da === 'MB' ? `<br><span class="lb">Sổ: ${esc(x.dungTen || 'chưa ghi')}</span>` : ''}${duyet(x)}<button class="go ghost" style="margin-top:8px;text-align:center" data-go="c:${x.id}">Xem căn nhà</button></div>`).join('') || '<div class="xong">Không còn căn nào chờ kiểm.</div>'}</div>`
  );
};

const scr_giao = () => {
  const ds = C.KH.filter(C.choNhan);
  return (
    topBar('Giao khách') +
    `<div class="body">${hoanTac()}${
      ds.length
        ? `<div class="cd"><b style="font-size:18px">Giao hết ${ds.length} khách một lần</b><div class="mucs" style="margin-top:8px"><button data-gall="" class="on">Chia đều</button>${nguoiNhan()
            .slice(0, 4)
            .map((n) => `<button data-gall="${n}">Hết cho ${n}</button>`)
            .join('')}</div></div><div class="sec">Hoặc giao từng khách</div>`
        : '<div class="xong">Khách nào cũng có người chăm.</div>'
    }
 ${ds.map((c) => `<div class="cd"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:17px">${esc(c.name)}</b><span class="pill sos">${c.carer} đã nghỉ</span></div><span class="lb">${C.tenB(c, C.stageOf(c))} · ${C.duan(c.da).ten}${c.gia ? ' · ' + C.giaCan(c) : ''}</span>${ui.gPick === c.id ? chon(c) : `<button class="go ghost" style="margin-top:8px;text-align:center" data-gp="${c.id}">Chọn người nhận</button>`}</div>`).join('')}
 <div class="lb">Lịch sử chăm đi theo khách. Khách ký thì hai sale chia 50/50.</div></div>`
  );
};
export { scr_giao, scr_kiem };
