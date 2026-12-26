import { fmt, fmtCb } from './format.js';
import { QR } from './sheets/chat.js';
import { C, KH, ME, S, TODAY, curC, next, noiSheet, prio, scr, stageOf } from './state.js';
import { T, placeTour } from './tour.js';
import { feedPush, keepText, render, toast } from './view.js';
import { KHO } from '../../shared/frame.js';
import { LC } from '../../shared/widgets/home-grid.js';

document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  if (T.i >= 0) {
    T.i = -1;
    placeTour();
    return;
  }
  if (S.log || S.hand || S.help || S.chat || S.add) {
    keepText();
    S.chat = false;
    S.add = null;
    S.log = null;
    S.hand = false;
    S.help = false;
    render();
  }
});

document.getElementById('phone').addEventListener('change', function (e) {
  if (e.target.id === 'cimg' && S.cf) {
    keepText();
    [].slice.call(e.target.files || []).forEach(function (f) {
      var u = '';
      try {
        u = URL.createObjectURL(f);
      } catch (_) {}
      S.cf.hinh.push({ url: u });
    });
    render();
  }
});

document.getElementById('phone').addEventListener('click', function (e) {
  var t = e.target.closest(
    '[data-open],[data-tab],[data-filter],[data-act],[data-pick],[data-k],[data-mood],[data-sig],[data-to],[data-ces],[data-qr],[data-can],[data-mg2],[data-call],[data-lcan],[data-cfk],[data-ady]',
  );
  if (!t) return;
  var d = t.dataset;
  keepText();
  if (d.act === 'closebg' && e.target !== t) return;
  if (d.open) {
    var oc = KH.filter(function (x) {
      return x.id === d.open;
    })[0];
    if (oc && oc.carer !== ME) {
      toast('Khách này do ' + oc.carer + ' chăm. Bạn chỉ xem được khách của mình.');
      return;
    }
    S.add = null;
    S.cur = d.open;
    S.tab = 'list';
    scr.scrollTop = 0;
  } else if (d.tab) {
    S.tab = d.tab;
    S.cur = null;
    S.can = null;
  } else if (d.can) {
    S.can = d.can;
    S.tab = 'can';
    S.cur = null;
    scr.scrollTop = 0;
  } else if ('mg2' in d) {
    S.mg = d.mg2;
    LC.het = false;
  } else if ('call' in d) S.canAll = d.call === '1';
  else if (d.lcan) S.log.can = S.log.can === d.lcan ? '' : d.lcan;
  else if (d.ady) S.add.dy = d.ady;
  else if (d.cfk) {
    var kv = d.cfk.split('|');
    S.cf[kv[0]] = kv[1];
  } else if (d.filter) S.filter = d.filter;
  else if (d.pick) ((S.log.id = d.pick), (S.log.sig = []), (S.log.can = (C.tim(d.pick) || {}).can || ''));
  else if (d.k) S.log.k = d.k;
  else if (d.mood) S.log.mood = +d.mood;
  else if (d.sig) {
    var i = S.log.sig.indexOf(d.sig);
    i >= 0 ? S.log.sig.splice(i, 1) : S.log.sig.push(d.sig);
  } else if (d.to) S.to = d.to;
  else if (d.ces) S.log.ces = +d.ces;
  else if (d.qr != null) S.chatText = QR(curC())[+d.qr];
  else
    switch (d.act) {
      case 'back':
        S.cur = null;
        break;
      case 'add':
        S.add = { phone: '', name: '', da: 'MB', dup: null, dy: '' };
        break;
      case 'demo':
        S.add.phone = '0900000131';
        S.add.name = 'Anh Phong';
        break;
      case 'again':
        S.add = { phone: '', name: '', da: 'MB', dup: null, dy: '' };
        break;
      case 'check':
        var so = S.add.phone.replace(/[^0-9]/g, '');
        if (!/^0[0-9]{9}$/.test(so)) {
          toast('Số điện thoại cần đủ 10 số, bắt đầu bằng 0');
          return;
        }
        S.add.dup =
          KH.filter(function (x) {
            return x.sdt === so;
          })[0] || null;
        if (S.add.dup) break;
        if (!S.add.name.trim()) {
          toast('Ghi thêm tên khách nhé');
          return;
        }
        if (!S.add.dy) {
          toast('Khách đồng ý cho lưu số chưa? Bấm cách liên lạc khách chọn.');
          return;
        }
        var kn = {
          id: noiSheet() ? 'KH-2' + String(Math.random()).slice(2, 7) : 'KH-2' + ('00' + KH.length).slice(-3),
          da: S.add.da || 'MB',
          gia: 0,
          truoc: [],
          sdt: so,
          name: S.add.name.trim(),
          from: 'Minh tự tìm',
          carer: ME,
          dongY: { kenh: S.add.dy, d: TODAY },
          story: 'Khách mới, chưa nói chuyện lần nào.',
          when: '',
          loan: '',
          hist: [{ d: TODAY, who: 'Hệ thống', k: 'Tự động', said: '', mood: 0, sig: [], note: 'Minh thêm vào sổ' }],
        };
        KH.push(kn);
        S.add = null;
        S.cur = kn.id;
        scr.scrollTop = 0;
        feedPush('Minh thêm khách mới ' + kn.name, 'Sale Minh');
        toast('Đã thêm. Khách này ghi tên bạn chăm.');
        return;
      case 'xin':
        var kx = S.add ? S.add.dup : curC();
        kx.xin = true;
        KHO.lead.push({ by: ME, xin: kx.id, t: kx.name + ' do ' + kx.carer + ' đang chăm. Minh xin nhận khách này.' });
        feedPush('Minh xin nhận ' + kx.name + ' từ ' + kx.carer, 'Sale Minh');
        toast('Đã báo chủ công ty');
        return;
      case 'seen':
        KHO.sale.forEach(function (x) {
          if (x.to === ME && !x.seen) {
            x.seen = true;
            feedPush('Minh đã đọc: ' + x.t, 'Sale Minh');
          }
        });
        toast('Chủ công ty biết bạn đã đọc rồi');
        return;
      case 'logout':
        try {
          parent.showLogin();
        } catch (_) {}
        return;
      case 'call':
        var c0 = curC();
        C.xemSo(c0, ME);
        S.so = c0.id;
        feedPush(ME + ' xem số ' + c0.name + ' để gọi', 'Sale Minh');
        toast('Bản mẫu: gọi ' + c0.sdt + '. Sổ đã ghi ai xem số.');
        render();
        return;
      case 'tour':
        S.welcome = false;
        S.add = null;
        S.chat = false;
        S.help = false;
        S.log = null;
        S.hand = false;
        S.cur = null;
        S.tab = 'list';
        S.filter = 'ban';
        T.i = 0;
        scr.scrollTop = 0;
        break;
      case 'help':
        S.help = true;
        break;
      case 'mic':
        var mc = KH.filter(function (x) {
            return x.id === S.log.id;
          })[0],
          pr = mc.name.split(' ')[0].toLowerCase();
        S.log.said =
          S.log.said ||
          (mc.da === 'HS'
            ? 'Cuối tuần em qua khảo sát nhà giúp ' + pr + ' nhé.'
            : 'Gửi thêm video căn thật giúp ' + pr + ', cuối tuần ' + pr + ' muốn đi xem.');
        toast('Demo: thật ra sổ sẽ nghe và tự ghi chữ');
        return;
      case 'go':
        S.welcome = false;
        break;
      case 'guess':
        S.log.showGuess = true;
        break;
      case 'log':
        var cur0 =
          S.tab === 'list' && S.cur
            ? KH.filter(function (x) {
                return x.id === S.cur;
              })[0]
            : null;
        if (cur0 && cur0.carer !== ME) {
          toast('Khách này do ' + cur0.carer + ' chăm, bạn không ghi thay được.');
          return;
        }
        S.log = {
          can: '',
          tra: '',
          miss: false,
          cb: '',
          id: (
            cur0 ||
            KH.filter(function (x) {
              return x.carer === ME;
            }).sort(function (a, b) {
              return prio(a) - prio(b);
            })[0] ||
            {}
          ).id,
          k: 'Gọi',
          said: '',
          mood: 0,
          sig: [],
          when: '',
          loan: '',
          guess: '',
          ces: 0,
          showGuess: false,
        };
        if (!S.log.id) {
          S.log = null;
          toast('Bạn chưa có khách nào. Bấm "Thêm khách mới" trước nhé.');
          return;
        }
        S.log.can = (C.tim(S.log.id) || {}).can || '';
        break;
      case 'chat':
        S.chat = true;
        S.chatText = '';
        break;
      case 'send':
        var ch = curC(),
          m = (S.chatText || '').trim();
        if (!m) {
          toast('Gõ tin hoặc chọn một câu mẫu');
          return;
        }
        ch.hist.push({ d: TODAY, who: ch.carer, k: 'Zalo', said: '', mood: 0, sig: [], sale: m, note: 'Sale nhắn: ' + m });
        feedPush(ch.carer + ' nhắn ' + ch.name + ': “' + m + '”', 'Sale ' + ch.carer);
        S.chatText = '';
        render();
        setTimeout(function () {
          var pr = ch.name.split(' ')[0].toLowerCase();
          ch.hist.push({ d: TODAY, who: ch.carer, k: 'Zalo', said: 'Ok em, cuối tuần ' + pr + ' sắp xếp được.', mood: 3, sig: [] });
          if (S.chat) render();
        }, 1300);
        return;
      case 'close':
      case 'closebg':
        if (S.cf) {
          S.cf = null;
          break;
        }
        S.add = null;
        S.chat = false;
        S.log = null;
        S.hand = false;
        S.help = false;
        S.welcome = false;
        break;
      case 'hoichu':
        var hx = C.canNha(S.log.can),
          ht = 'Khách nói “' + ((S.log.tra || '').trim() || 'chưa ghi giá') + '”, cần hỏi chủ nhà trong 30 phút';
        hx.ls.push({ d: TODAY, who: ME, t: ht + '.' });
        feedPush(hx.id + ': ' + ht, 'Sale ' + ME);
        toast('Đã nhờ trưởng nhóm hỏi chủ nhà. Chưa nhận cọc.');
        return;
      case 'miss':
        S.log.miss = !S.log.miss;
        break;
      case 'ghican':
        S.cf = { mang: C.daChinh(ME).id, hinh: [], huong: '', phong: '', toilet: '', viTri: '', tried: false, more: false };
        break;
      case 'ghicanlog':
        var lc = KH.filter(function (x) {
          return x.id === S.log.id;
        })[0];
        S.cf = { mang: lc.da, hinh: [], huong: '', phong: '', toilet: '', viTri: '', tried: false, more: false, tuLog: true };
        break;
      case 'anhmau':
        S.cf.hinh.push({ url: '' }, { url: '' }, { url: '' }, { url: '' });
        break;
      case 'cfmore':
        S.cf.more = !S.cf.more;
        break;
      case 'geo':
        var cf = S.cf,
          khong = function () {
            cf.geoMsg = 'Máy không cho lấy vị trí ở bản mẫu này. Bấm "Dùng vị trí mẫu" để thử tiếp.';
            render();
          };
        cf.geoMsg = 'Đang lấy vị trí…';
        render();
        try {
          navigator.geolocation.getCurrentPosition(
            function (p) {
              cf.viTri =
                p.coords.latitude.toFixed(5) +
                ', ' +
                p.coords.longitude.toFixed(5) +
                ' (sai số khoảng ' +
                Math.round(p.coords.accuracy) +
                ' m)';
              cf.geoMsg = '';
              render();
            },
            khong,
            { timeout: 8000, enableHighAccuracy: true },
          );
        } catch (_) {
          khong();
        }
        return;
      case 'geomau':
        S.cf.viTri = '10.80160, 106.66520 (vị trí mẫu)';
        S.cf.geoMsg = '';
        break;
      case 'luucan':
        var F = S.cf;
        F.tried = true;
        var th = C.canThieu(F);
        if (th.length) {
          render();
          toast('Chưa lưu được. Còn thiếu: ' + th.join(', '));
          return;
        }
        var nid =
            F.mang +
            '-' +
            (noiSheet()
              ? String(Math.random()).slice(2, 6)
              : C.CAN.filter(function (x) {
                  return x.da === F.mang;
                }).length + 1),
          nm = F.ten || (F.mang === 'MB' ? 'Nhà bán' : F.mang === 'CT' ? 'Căn cho thuê' : 'Homestay') + ' · ghi ' + fmt(TODAY),
          num = function (v) {
            var n = parseFloat(String(v || '').replace(',', '.'));
            return n > 0 ? n : '';
          };
        var nx = {
          id: nid,
          da: F.mang,
          gia: F.mang === 'MB' ? num(F.giaChu) || num(F.giaSan) || 0 : F.mang === 'CT' ? (num(F.giaThue) || 0) / 1000 : 0,
          ten: nm,
          quan: (F.quan || '').trim(),
          st: 0,
          phu: ME,
          ghi: ME,
          ngay: TODAY,
          hinh: F.hinh.slice(),
          huong: F.huong,
          phong: F.phong,
          toilet: F.toilet,
          viTri: F.viTri,
          dt: num(F.dt),
          tang: F.tang || '',
          mat: F.mat || '',
          giaChu: num(F.giaChu),
          giaSan: F.mang === 'MB' ? num(F.giaSan) : F.giaSan || '',
          noiThat: F.noiThat || '',
          soGoc: F.soGoc || 'Chưa',
          gioXem: F.gioXem || '',
          dungTen: F.dungTen || '',
          theChap: F.theChap || '',
          giaThue: num(F.giaThue),
          han: F.han || '',
          coc: F.coc || '',
          giuong: F.giuong || '',
          giaDem: num(F.giaDemN) ? num(F.giaDemN) / 1000 : '',
          tienNghi: F.tienNghi || '',
          ls: [{ d: TODAY, who: ME, t: 'Ghi căn tại nhà, đủ 5 thông tin' }],
        };
        C.CAN.push(nx);
        feedPush(ME + ' ghi căn mới tại nhà: ' + nm, 'Sale Minh');
        if (F.tuLog && S.log) {
          S.log.can = nid;
          S.cf = null;
          toast('Đã lưu căn và gắn vào lần chăm này.');
          return;
        }
        S.cf = null;
        S.tab = 'can';
        S.can = nid;
        S.cur = null;
        toast('Đã lưu căn ở bước "Mới ghi". Gửi chủ công ty kiểm giấy tờ nhé.');
        return;
      case 'guikiem':
        var xg = C.canNha(S.can);
        C.doiCan(xg, 1, ME, 'Gửi chủ công ty kiểm giấy tờ');
        KHO.lead.push({ by: ME, t: 'Minh nhờ kiểm giấy tờ căn ' + xg.ten + '.' });
        feedPush(ME + ' gửi kiểm giấy tờ: ' + xg.ten, 'Sale Minh');
        toast('Đã gửi chủ công ty kiểm giấy tờ');
        return;
      case 'canback':
        S.can = null;
        break;
      case 'canhet':
        S.canHet = !S.canHet;
        break;
      case 'handover':
        S.hand = true;
        S.to = null;
        break;
      case 'dohand':
        var c = C.tim(S.cur),
          to =
            S.to ||
            ['Lan', 'Phát', 'Minh'].filter(function (n) {
              return n !== c.carer;
            })[0];
        KHO.lead.push({ by: ME, chuyen: c.id, to: to, t: ME + ' xin chuyển ' + c.name + ' cho ' + to + '.' });
        feedPush(ME + ' xin chuyển ' + c.name + ' cho ' + to, 'Sale ' + ME);
        S.hand = false;
        S.to = null;
        toast('Đã gửi chủ công ty duyệt');
        return;
      case 'save':
        var L = S.log,
          cc = KH.filter(function (x) {
            return x.id === L.id;
          })[0];
        var cbT = L.cb ? fmtCb(L.cb) : '';
        if (L.miss) {
          cc.hist.push({
            d: TODAY,
            who: cc.carer,
            k: L.k,
            said: '',
            mood: 0,
            sig: [],
            miss: true,
            note: 'Không nghe máy' + (cbT ? ' · hẹn gọi lại ' + cbT : ''),
          });
          cc.cb = L.cb || '';
          S.log = null;
          S.cur = cc.id;
          S.tab = 'list';
          feedPush(cc.carer + ' gọi ' + cc.name + ': không nghe máy' + (cbT ? ', hẹn gọi lại ' + cbT : ''), 'Sale ' + cc.carer);
          toast(cbT ? 'Đã ghi. Sổ nhắc bạn gọi lại ' + cbT : 'Đã ghi: không nghe máy');
          return;
        }
        if (!L.said && !L.sig.length) {
          toast('Ghi khách nói gì, hoặc bấm một điều mới');
          return;
        }
        var chotG = L.sig.indexOf('coc') >= 0 || L.sig.indexOf('ky') >= 0;
        if (chotG) {
          var cg = C.congCoc(cc, L.can, L.tra),
            lo = cg.filter(function (x) {
              return !x.ok;
            });
          if (lo.length) {
            render();
            var kb = document.getElementById('cong');
            if (kb) kb.scrollIntoView({ block: 'center' });
            toast('Chưa lưu: ' + lo[0].t);
            return;
          }
          var vg = cg.filter(function (x) {
            return x.v;
          })[0];
          if (vg) {
            cc.traGia = vg.v;
            cc.gia = cc.da === 'MB' ? vg.v : vg.v / 1000;
          }
        }
        cc.cb = L.cb || '';
        if (L.can && !cc.gia && !L.gia) cc.gia = C.canNha(L.can).gia || 0;
        if (!cc.gia && (L.sig.indexOf('coc') >= 0 || L.sig.indexOf('ky') >= 0)) {
          var gv = parseFloat(String(L.gia || '').replace(',', '.'));
          if (!(gv > 0)) {
            toast('Ghi giá căn để sổ tính hoa hồng');
            return;
          }
          cc.gia = cc.da === 'MB' ? gv : gv / 1000;
        }
        if (cc.story === 'Khách mới, chưa nói chuyện lần nào.') cc.story = 'Vào sổ hôm nay, Minh đã nói chuyện.';
        var before = C.tenB(cc, stageOf(cc)),
          hhCu = C.diem(ME);
        cc.hist.push({
          d: TODAY,
          who: cc.carer,
          k: L.k,
          said: L.said,
          mood: L.mood,
          sig: L.sig.slice(),
          guess: L.guess || '',
          ces: L.ces || 0,
          note: cbT ? 'Hẹn gọi lại ' + cbT : '',
        });
        if (L.when) cc.when = L.when;
        if (L.loan) {
          cc.loan = L.loan;
          if (cc.da === 'MB' && !/^(không|ko|khong)/i.test(L.loan.trim()) && cc.hist[cc.hist.length - 1].sig.indexOf('vay') < 0)
            cc.hist[cc.hist.length - 1].sig.push('vay');
        }
        if (L.can) {
          cc.can = L.can;
          var xc = C.canNha(L.can);
          if (L.sig.indexOf('hen') >= 0 || L.sig.indexOf('xem') >= 0) {
            if (xc.st >= 2)
              C.doiCan(
                xc,
                3,
                ME,
                cc.da === 'HS'
                  ? ME + (L.sig.indexOf('xem') >= 0 ? ' đã khảo sát nhà' : ' hẹn khảo sát nhà')
                  : 'Khách của ' + ME + (L.sig.indexOf('xem') >= 0 ? ' đã xem căn' : ' hẹn xem căn'),
              );
          }
          if (L.tra) xc.ls.push({ d: TODAY, who: ME, t: 'Khách trả giá: ' + L.tra + '. Báo lại chủ nhà.' });
          if (L.sig.indexOf('ky') >= 0) C.doiCan(xc, 4, ME, cc.da === 'HS' ? 'Chủ nhà ký, giao công ty quản lý' : 'Khách ký, căn đã chốt');
        }
        S.log = null;
        S.cur = cc.id;
        S.tab = 'list';
        var after = C.tenB(cc, stageOf(cc));
        feedPush(
          cc.carer + ' ghi lần chăm ' + cc.name + (L.said ? ': “' + L.said + '”' : '') + (before !== after ? ' → ' + after : ''),
          'Sale ' + cc.carer,
        );
        if (after === 'Đã ký' && before !== 'Đã ký') {
          toast('Chúc mừng! ' + cc.name + ' đã ký. Hoa hồng của bạn: ' + C.tien(C.hhCan(cc, ME)));
          return;
        }
        if (C.diem(ME) > hhCu) {
          toast('Đã lưu. Bạn vừa đạt thêm một dấu hiệu: ' + C.diem(ME) + '/5');
          return;
        }
        toast(
          before !== after
            ? 'Đã lưu, thêm một ô cửa sáng. ' + cc.name + ' chuyển sang "' + after + '".'
            : 'Đã lưu, thêm một ô cửa sáng. Tiếp theo: ' + next(cc).t,
        );
        return;
    }
  render();
});
