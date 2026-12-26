import { BUOC, C, T1, esc, ngay, ten, vn } from './format.js';
import { XONG } from './state.js';

const viec = (id, label, done, feed, lead) =>
  XONG[id]
    ? `<div class="xong"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>${done}</div>`
    : `<button class="go" data-do="${esc(id)}" data-done="${esc(done)}" data-feed="${esc(feed)}" data-lead="${esc(lead || '')}">${label}</button>`;

const can = (n) => C.kyTrong(T1, C.cua(n)).length;

const srow = (n) => {
  const p = C.MA[n],
    m = C.muc(n);
  if (p.nghi) {
    const w = C.cua(n).filter(C.dangCham).length;
    return `<button class="row rs" data-go="p:${n}"><span><b style="font-size:16px">${n}</b><br><span class="lb">Nghỉ từ ${ngay(p.nghi)}</span></span><span style="display:flex;align-items:center;gap:6px;flex:none"><span class="pill ${w ? 'sos' : 'inf'}">${w ? w + ' khách chờ giao' : 'Đã giao hết khách'}</span>${ten}</span></button>`;
  }
  return `<button class="row rs" data-go="p:${n}"><span><b style="font-size:16px">${n}</b><br><span class="lb">${C.duan(p.da).ten} · giữ ${C.CAN.filter((k) => k.phu === n && k.st < 4).length} căn · chốt ${can(n)} T${C.TODAY.getMonth() + 1}</span></span><span style="display:flex;align-items:center;gap:6px;flex:none"><span class="pill ${m.z}">${m.t} · ${C.diem(n)}/5</span>${ten}</span></button>`;
};

const kst = (c) =>
  C.choNhan(c)
    ? ['sos', 'Chờ người nhận']
    : C.vuaNhan(c)
      ? ['warn', 'Vừa nhận']
      : C.stageOf(c) >= 5
        ? ['inf', 'Đã ký']
        : !C.lastTouch(c)
          ? C.quaHan(c)
            ? ['sos', 'Chưa ai gọi']
            : ['warn', 'Khách mới']
          : C.quaHan(c)
            ? ['sos', C.im(c) + ' ngày chưa gọi']
            : ['inf', 'Đang chăm tốt'];

const krow = (c) => {
  const z = kst(c);
  return `<button class="krow" data-go="k:${c.id}"><span style="min-width:0"><b>${esc(c.name)}</b><br><span class="lb">${C.tenB(c, C.stageOf(c))} · ${c.carer} chăm</span></span><span style="display:flex;align-items:center;gap:6px;flex:none"><span class="pill ${z[0]}">${z[1]}</span>${ten}</span></button>`;
};

const gap = (ds) => ds.filter((c) => C.quaHan(c) || C.choNhan(c)).sort((a, b) => C.stageOf(b) - C.stageOf(a) || C.im(b) - C.im(a));

const nguoiO = (id) =>
  C.dangLam()
    .filter((p) => C.daChinh(p.ten).id === id)
    .map((p) => p.ten);

const daSort = () =>
  C.DA.map((d) => {
    const ks = C.KH.filter((c) => c.da === d.id),
      k = C.kyTrong(T1, ks);
    return { d, ks, ky: k, n: nguoiO(d.id) };
  }).sort((a, b) => b.n.length - a.n.length);

const dak = (x, i) =>
  `<button class="dak${i ? '' : ' ch'}" data-go="d:${x.d.id}"><span class="d1"><span><b style="font-size:17px">${x.d.ten}</b> <span class="lb">${x.d.loai}</span></span>${i ? ten : '<span class="pill inf">Đông người bán nhất</span>'}</span><span class="d3"><span><b>${x.n.length}</b>người bán</span><span><b>${x.ks.filter(C.dangCham).length}</b>đang chăm</span><span><b>${x.ky.length}</b>căn T${C.TODAY.getMonth() + 1}</span></span></button>`;

const hoiHS = `<div style="background:#FCE9C4;color:#774400;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.45"><b>Cần chủ công ty trả lời</b><br>${C.HOI_HS}</div>`;

const pheu = (ds, sel) => {
  const ten6 = BUOC.map((s, i) => (ds.length && ds.every((c) => c.da === 'HS') ? C.tenB({ da: 'HS' }, i) : s));
  const v = BUOC.map((_, i) => ds.filter((c) => C.stageOf(c) >= i).length);
  let w = 1;
  v.forEach((x, i) => {
    if (i && v[i - 1] - x > v[w - 1] - v[w]) w = i;
  });
  return {
    v,
    w,
    h: BUOC.map(
      (s, i) =>
        `<button class="fb ${sel === i ? 'sel' : ''}" data-f="${i}"><span style="width:62px">${ten6[i]}</span><span class="track"><span class="fill" style="display:block;width:${Math.max((v[i] / (v[0] || 1)) * 100, 2)}%;background:${i === w ? '#b42318' : '#C9A54A'}"></span></span><span style="width:36px;text-align:right">${vn(v[i])}</span></button>`,
    ).join(''),
  };
};

const theoMuc = (ns) => ns.slice().sort((a, b) => C.diem(b) - C.diem(a) || can(b) - can(a));

function feedCard() {
  let f = [];
  try {
    f = parent.FEED || [];
  } catch (_) {}
  return `<div class="sec">Vừa xảy ra trong công ty</div><div class="cd">${
    f.length
      ? f
          .slice(0, 4)
          .map(
            (x) =>
              `<div style="padding:6px 0;border-bottom:1px solid #E1E4EA">${String(x.t).replace(/[&<>]/g, '')} <span class="lb">· ${x.w}</span></div>`,
          )
          .join('')
      : '<div class="lb">Sale làm gì, hiện ngay ở đây.</div>'
  }</div>`;
}

const canRow = (k) => {
  const z = C.ttCan(k.id);
  return `<button class="krow" data-go="c:${k.id}"><span style="flex:0 0 64px;height:56px;border-radius:10px;overflow:hidden">${C.anhNha(k, 0)}</span><span style="min-width:0;flex:1;padding:0 4px 0 10px;text-align:left"><b>${esc(k.ten)}</b><br><span class="lb">${k.id} · ${C.giaNha(k)} · ${k.phu} phụ trách</span></span><span style="display:flex;align-items:center;gap:6px;flex:none"><span class="pill ${z[0]}">${z[1]}</span>${ten}</span></button>`;
};

const YC = ['Xem dữ liệu của mình', 'Sửa thông tin', 'Ngừng nhận tin', 'Xóa dữ liệu'];
export { YC, canRow, daSort, dak, feedCard, gap, hoiHS, krow, kst, pheu, srow, theoMuc, viec };
