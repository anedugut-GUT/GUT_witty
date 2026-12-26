import { C, esc, ten } from './format.js';
import { ui } from './state.js';
import { toast } from './view.js';
import { KHO } from '../../shared/frame.js';

const nguoiNhan = (c) =>
  C.dangLam()
    .map((p) => p.ten)
    .filter((n) => n !== (c && c.carer))
    .filter((n) => ['cao', 'co'].includes(C.muc(n).k))
    .sort((a, b) => (c ? (C.MA[b].da === c.da) - (C.MA[a].da === c.da) : 0) || C.diem(b) - C.diem(a))
    .slice(0, 6);

const nho = (c) => {
  const x = C.canNha(c.can);
  return { c, carer: c.carer, truoc: (c.truoc || []).slice(), chot: c.chot, h: c.hist.length, x, phu: x.phu, l: x.ls ? x.ls.length : 0 };
};

function giaoCho(ds, ai, t) {
  ui.gLast = { t, tin: KHO.sale.length, ds: ds.map(nho) };
  ds.forEach((c, i) => {
    const to = ai(c, i);
    C.giao(c, to);
    KHO.sale.push({ to, kind: 'nhac', t: 'Chủ công ty giao cho bạn: ' + c.name + '. Đọc lịch sử rồi gọi nhé.', seen: false });
  });
  ui.gPick = '';
  try {
    parent.FEED.unshift({ t: 'Chủ công ty ' + t, w: 'Chủ công ty' });
  } catch (_) {}
  toast('Đã ' + t);
}

function xuLyGiao(b) {
  const d = b.dataset;
  if ('gp' in d) {
    ui.gPick = d.gp;
    return 1;
  }
  if (d.gv) {
    const [id, n] = d.gv.split('|'),
      c = C.tim(id);
    giaoCho([c], () => n, 'giao ' + c.name + ' cho ' + n);
    return 1;
  }
  if ('gall' in d) {
    const dem = {},
      ds = C.KH.filter(C.choNhan);
    giaoCho(
      ds,
      d.gall
        ? () => d.gall
        : (c) => {
            const r = nguoiNhan(c),
              n = r.slice().sort((a, b) => (dem[a] || 0) - (dem[b] || 0))[0];
            dem[n] = (dem[n] || 0) + 1;
            return n;
          },
      'giao hết ' + ds.length + ' khách' + (d.gall ? ' cho ' + d.gall : ', chia đều'),
    );
    return 1;
  }
  if ('gundo' in d && ui.gLast) {
    ui.gLast.ds.forEach((o) => {
      const c = o.c;
      c.carer = o.carer;
      c.truoc = o.truoc;
      c.chot = o.chot;
      c.hist.length = o.h;
      if (o.x.id) {
        o.x.phu = o.phu;
        o.x.ls.length = o.l;
      }
    });
    KHO.sale.length = ui.gLast.tin;
    ui.gLast = null;
    toast('Đã hoàn tác');
    return 1;
  }
  if (d.ok || d.no) {
    const x = KHO.lead[+(d.ok || d.no) - 1];
    if (!x) return 1;
    x.done = true;
    const id = x.xin || x.chuyen;
    if (d.ok && id) {
      const c = C.tim(id);
      giaoCho([c], () => (x.xin ? x.by : x.to), 'giao ' + c.name + ' cho ' + (x.xin ? x.by : x.to));
      if (x.chuyen) KHO.sale.push({ to: x.by, kind: 'nhac', t: 'Chủ công ty đồng ý chuyển ' + c.name + ' cho ' + x.to + '.', seen: false });
    } else if (d.no && id) {
      const c = C.tim(id);
      c.xin = false;
      KHO.sale.push({ to: x.by, kind: 'nhac', t: 'Chủ công ty chưa đồng ý chuyển ' + c.name + '.', seen: false });
      toast('Đã giữ nguyên người chăm');
    }
    return 1;
  }
  if (d.dan) {
    const i = document.getElementById('dan'),
      v = i ? i.value.trim() : '';
    if (!v) {
      toast('Ghi lời dặn trước nhé');
      return 1;
    }
    KHO.sale.push({ to: d.dan, kind: 'dan', t: v, seen: false });
    try {
      parent.FEED.unshift({ t: 'Chủ công ty dặn ' + d.dan + ': ' + v.replace(/[&<>]/g, ''), w: 'Chủ công ty' });
    } catch (_) {}
    toast('Đã gửi lời dặn cho ' + d.dan);
    return 1;
  }
  return 0;
}

function choCard() {
  const n = C.KH.filter(C.choNhan).length,
    k = C.CAN.filter((x) => x.st === 1).length,
    ds = KHO.lead.map((x, i) => [x, i + 1]).filter((a) => !a[0].done && (a[0].xin || a[0].chuyen));
  if (!n && !k && !ds.length) return '<div class="xong">Không còn việc nào chờ quyết định.</div>';
  return `<div class="sec" style="margin-top:0">Chờ chủ công ty quyết định</div>${ds.map(([x, i]) => `<div class="cd"><b>${esc(x.t)}</b><div class="lb">Đồng ý thì hoa hồng chia 50/50.</div><button class="go" style="margin-top:8px;text-align:center" data-ok="${i}">Đồng ý</button><button class="go ghost" style="margin-top:8px;text-align:center" data-no="${i}">Giữ nguyên</button></div>`).join('')}
 ${n ? `<button class="row rs" data-go="giao"><span><b>${n} khách chưa có người chăm</b><br><span class="lb">Sale cũ đã nghỉ. Bấm để giao.</span></span>${ten}</button>` : ''}
 ${k ? `<button class="row rs" data-go="kiem"><span><b>${k} căn chờ kiểm giấy tờ</b><br><span class="lb">Xem sổ hồng bản gốc rồi mới cho chào</span></span>${ten}</button>` : ''}`;
}

const hoanTac = () =>
  ui.gLast
    ? `<div class="xong" style="justify-content:space-between"><span>Đã ${esc(ui.gLast.t)}</span><button data-gundo style="font-weight:800;min-height:44px;padding:0 8px;text-decoration:underline">Hoàn tác</button></div>`
    : '';

const chon = (c) =>
  `<div class="mucs" style="margin-top:8px">${nguoiNhan(c)
    .map((n) => `<button data-gv="${c.id}|${n}">${n} · ${C.duan(C.MA[n].da).ten}</button>`)
    .join('')}</div>`;

const duyet = (x) => {
  const ok = x.da === 'HS' ? 'Đã xem bản gốc, cho nhận quản lý' : 'Đã xem bản gốc, cho chào';
  if (C.tcOk(x)) return `<button class="go" style="margin-top:8px;text-align:center" data-ck="${x.id}">${ok}</button>`;
  const dang = x.theChap === 'Đang thế chấp';
  return (
    `<div style="background:#FDECEA;color:#7A1F1F;border:2px solid #B42318;border-radius:14px;padding:12px 14px;font-size:15px;line-height:1.45;margin-top:8px"><b>${dang ? 'Căn đang thế chấp ngân hàng' : 'Chưa rõ căn có thế chấp không'}</b><br>${dang ? 'Dừng lại: chưa cho chào, không nhận cọc.' : 'Hỏi chủ nhà rồi bấm một nút dưới đây.'}</div>` +
    (dang
      ? `<button class="go ghost" style="margin-top:8px;text-align:center" data-tc="${x.id}|Đã giải chấp">Ngân hàng đã giải chấp, tôi đã xem giấy</button>`
      : `<button class="go ghost" style="margin-top:8px;text-align:center" data-tc="${x.id}|Không">Không thế chấp</button><button class="go ghost" style="margin-top:8px;text-align:center" data-tc="${x.id}|Đang thế chấp">Đang thế chấp</button>`)
  );
};
export { choCard, chon, duyet, hoanTac, nguoiNhan, xuLyGiao };
