import { C } from './format.js';
import { xuLyGiao } from './handover.js';
import { YC } from './parts.js';
import { XONG, ui } from './state.js';
import { startTour } from './tour.js';
import { goBack, nav, render, switchTab, toast } from './view.js';
import { KHO } from '../../shared/frame.js';
import { LC } from '../../shared/widgets/home-grid.js';

window.baoHH = (m, ok) => {
  toast(m);
  if (ok) {
    const y = scrollY;
    render(ui.st.cur);
    scrollTo(0, y);
  }
};

document.getElementById('shell').addEventListener('click', (e) => {
  const b = e.target.closest(
    '[data-go],[data-tab],[data-back],[data-toast],[data-f],[data-login],[data-logout],[data-tour],[data-ky],[data-do],[data-het],[data-muc],[data-nghi],[data-giup],[data-gp],[data-gv],[data-gall],[data-gundo],[data-ok],[data-no],[data-dan],[data-ck],[data-tc],[data-yc],[data-mg],[data-cv]',
  );
  if (!b) return;
  const lai = () => {
    const y = scrollY;
    render(ui.st.cur);
    scrollTo(0, y);
  };
  if ('het' in b.dataset) {
    ui.F.het = !ui.F.het;
    lai();
    return;
  }
  if ('mg' in b.dataset) {
    ui.F.mg = b.dataset.mg;
    LC.het = false;
    ui.F.het = false;
    lai();
    return;
  }
  if (b.dataset.cv) {
    const [id, n] = b.dataset.cv.split('|'),
      x = C.canNha(id),
      cu = x.phu;
    x.phu = n;
    x.ls.push({ d: C.TODAY, who: 'Chủ công ty', t: 'Giao căn từ ' + cu + ' cho ' + n });
    KHO.sale.push({ to: n, kind: 'nhac', t: 'Chủ công ty giao cho bạn căn ' + x.ten + ' (' + x.id + ').', seen: false });
    try {
      parent.FEED.unshift({ t: 'Giao căn ' + x.ten + ' cho ' + n, w: 'Chủ công ty' });
    } catch (_) {}
    goBack();
    toast('Đã giao căn cho ' + n);
    return;
  }
  if (xuLyGiao(b)) {
    lai();
    return;
  }
  if (b.dataset.tc) {
    const [id, v] = b.dataset.tc.split('|'),
      x = C.canNha(id);
    x.theChap = v;
    x.ls.push({
      d: C.TODAY,
      who: 'Chủ công ty',
      t:
        v === 'Đang thế chấp'
          ? 'Căn đang thế chấp. Tạm dừng, chưa cho chào'
          : v === 'Không'
            ? 'Đã hỏi: căn không thế chấp'
            : 'Đã xem giấy giải chấp của ngân hàng',
    });
    lai();
    toast(v === 'Đang thế chấp' ? 'Đã dừng căn này' : 'Đã ghi. Giờ kiểm sổ gốc rồi cho chào');
    return;
  }
  if (b.dataset.ck) {
    const x = C.canNha(b.dataset.ck);
    if (!C.tcOk(x)) {
      toast('Căn đang vướng thế chấp, chưa cho chào');
      return;
    }
    x.soGoc = 'Có';
    C.doiCan(x, 2, 'Chủ công ty', x.da === 'HS' ? 'Đã xem giấy tờ bản gốc, đủ điều kiện nhận quản lý' : 'Đã xem giấy tờ bản gốc, cho chào');
    KHO.sale.push({
      to: x.phu,
      kind: 'nhac',
      t:
        'Căn ' +
        x.ten +
        (x.da === 'HS' ? ' đã kiểm giấy tờ, bạn bàn tiếp với chủ nhà được rồi.' : ' đã kiểm giấy tờ, bạn chào khách được rồi.'),
      seen: false,
    });
    try {
      parent.FEED.unshift({ t: 'Kiểm giấy tờ xong: ' + x.ten, w: 'Chủ công ty' });
    } catch (_) {}
    lai();
    toast(x.da === 'HS' ? 'Nhà này đủ điều kiện nhận quản lý' : 'Căn này được chào khách');
    return;
  }
  if (b.dataset.yc) {
    const [id, i] = b.dataset.yc.split('|'),
      c = C.tim(id),
      y = YC[+i];
    c.hist.push({ d: C.TODAY, who: 'Hệ thống', k: 'Tự động', said: '', mood: 0, sig: [], note: 'Khách yêu cầu: ' + y });
    lai();
    toast('Đã ghi yêu cầu của khách');
    return;
  }
  if ('muc' in b.dataset) {
    ui.F.muc = b.dataset.muc;
    ui.F.het = false;
    lai();
    return;
  }
  if (b.dataset.nghi) {
    ui.F.nghi = b.dataset.nghi === '1';
    lai();
    return;
  }
  if ('giup' in b.dataset) {
    switchTab('ns');
    ui.F.muc = 'giup';
    lai();
    return;
  }
  if (b.dataset.ky) {
    ui.ky = b.dataset.ky;
    render('home');
    return;
  }
  if (b.dataset.do) {
    const d = b.dataset;
    XONG[d.do] = 1;
    try {
      parent.FEED.unshift({ t: d.feed, w: 'Chủ công ty' });
    } catch (_) {}
    if (d.lead) KHO.lead.push({ by: 'Chủ công ty', t: d.lead });
    if (d.nhacall) {
      const q = {};
      C.KH.filter((c) => C.quaHan(c) && !C.choNhan(c)).forEach((c) => {
        q[c.carer] = (q[c.carer] || []).concat(c.name);
      });
      Object.keys(q).forEach((n) => KHO.sale.push({ to: n, kind: 'nhac', t: 'Chủ công ty nhắc: gọi lại ' + q[n].join(', '), seen: false }));
    }
    if (d.nhac)
      KHO.sale.push({
        to: d.nhac,
        kind: 'nhac',
        t: d.feed.replace('Chủ công ty nhắc ' + d.nhac + ': ', 'Chủ công ty nhắc: gọi lại '),
        seen: false,
      });
    const y = scrollY;
    render(ui.st.cur);
    scrollTo(0, y);
    toast(d.done);
    return;
  }
  if ('tour' in b.dataset) {
    startTour();
    return;
  }
  if ('login' in b.dataset) {
    ui.st.tab = 'home';
    ui.st.hist = [];
    render('home', 'fwd');
    let seen = false;
    try {
      seen = localStorage.getItem('tourSeen') === '1';
    } catch (_) {}
    if (!seen) setTimeout(startTour, 450);
    else toast('Chạm nút ? ở góc trên nếu cần xem lại hướng dẫn');
    return;
  }
  if ('logout' in b.dataset) {
    try {
      parent.showLogin();
    } catch (_) {}
    return;
  }
  if (b.dataset.go) nav(b.dataset.go);
  else if (b.dataset.tab) switchTab(b.dataset.tab);
  else if ('back' in b.dataset) goBack();
  else if (b.dataset.toast) toast(b.dataset.toast);
  else if (b.dataset.f !== undefined) {
    const f = +b.dataset.f;
    ui.st.filter = ui.st.filter === f ? null : f;
    ui.F.het = false;
    lai();
  }
});

document.addEventListener('change', (e) => {
  const k = e.target.dataset.sel;
  if (!k) return;
  ui.F[k] = e.target.value;
  ui.F.het = false;
  const y = scrollY;
  render(ui.st.cur);
  scrollTo(0, y);
});
