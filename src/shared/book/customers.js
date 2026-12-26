import { TODAY } from './clock.js';
import { chia } from './commission.js';
import { canNha } from './homes.js';
import { AUDIT, DA, KH, MA } from './records.js';
import { SIG_STAGE } from './steps.js';

/* ======= Bộ não của sổ: tính từ lịch sử ======= */
function days(a, b) {
  return Math.round((b - a) / 864e5);
}

function has(c, s) {
  return c.hist.some(function (h) {
    return h.sig.indexOf(s) >= 0;
  });
}

function stageOf(c) {
  var st = 0;
  c.hist.forEach(function (h) {
    if (h.k !== 'Tự động' && h.k !== 'Bàn giao') st = Math.max(st, 1);
    h.sig.forEach(function (s) {
      if (SIG_STAGE[s] != null) st = Math.max(st, SIG_STAGE[s]);
    });
  });
  return st;
}

function lastTouch(c) {
  var l = null;
  c.hist.forEach(function (h) {
    if (h.k !== 'Tự động' && h.k !== 'Bàn giao') l = h.d;
  });
  return l;
}

function heat(c) {
  var st = stageOf(c),
    hs = c.da === 'HS';
  if (st >= 5) return [hs ? 'Đã ký' : c.da === 'CT' ? 'Đã thuê' : 'Đã mua', 'done'];
  if (st === 4) return [hs ? 'Đã đồng ý' : 'Đã cọc', 'hot'];
  var lt = lastTouch(c);
  if (!lt) return ['Chưa gọi', 'cold'];
  var p = (has(c, 'vay') ? 1 : 0) + (has(c, 'hen') ? 1 : 0) + (has(c, 'xem') ? 1 : 0) + (has(c, 'coc') ? 2 : 0);
  if (days(lt, TODAY) > 60) return ['Im lâu', 'cold'];
  if (days(lt, TODAY) > han(c)) return [days(lt, TODAY) + ' ngày chưa gọi', 'cold'];
  return p >= 2 ? [hs ? 'Sắp ký' : c.da === 'CT' ? 'Sắp thuê' : 'Sắp mua', 'hot'] : p === 1 ? ['Quan tâm', 'warm'] : ['Mới quen', 'cold'];
}

function lastSaid(c) {
  for (var i = c.hist.length - 1; i >= 0; i--) if (c.hist[i].said) return c.hist[i];
  return null;
}

/* Công cụ 15: khách vướng gì */
var KW_ABLE = /(tiền|vay|không đủ|chưa đủ|vợ chưa|chồng chưa|không biết|xa quá|bận|giấy tờ|pháp lý)/i,
  KW_WANT = /(năm sau|chưa vội|tìm hiểu|chưa cần|để xem|tham khảo|chưa có nhu cầu)/i;

function vuong(c) {
  var st = stageOf(c);
  if (st >= 4) return null;
  var lt = lastTouch(c);
  if (!lt) {
    var h = days(c.hist[0].d, TODAY) * 24;
    return h >= 24 ? { k: 'nhac', t: 'Chưa ai gọi lại', d: 'Quá ' + h + ' giờ chưa ai gọi' } : null;
  }
  if (days(lt, TODAY) > han(c)) return { k: 'nhac', t: 'Chưa ai gọi lại', d: 'Im ' + days(lt, TODAY) + ' ngày, chưa ai hỏi lại' };
  var ls = lastSaid(c);
  if (!ls) return null;
  if (KW_WANT.test(ls.said)) return { k: 'muon', t: 'Chưa muốn', d: '“' + ls.said + '”' };
  if (ls.mood === 1 || (KW_ABLE.test(ls.said) && ls.mood !== 3)) return { k: 'lam', t: 'Đang kẹt', d: '“' + ls.said + '”' };
  return null;
}

function touches(c) {
  return c.hist.filter(function (h) {
    return h.k !== 'Tự động' && h.k !== 'Bàn giao';
  }).length;
}

function next(c) {
  if (c.cb && stageOf(c) < 5) {
    var lm = c.hist[c.hist.length - 1] || {};
    return { t: 'Gọi lại lúc ' + fmtCb(c.cb), w: lm.miss ? 'Lần trước khách không nghe máy' : 'Đã hẹn với khách', urgent: true };
  }
  var st = stageOf(c),
    lt = lastTouch(c);
  if (!lt) {
    var h = days(c.hist[0].d, TODAY) * 24;
    return { t: 'Gọi lần đầu ngay', w: h >= 24 ? 'Đã ' + h + ' giờ chưa ai gọi' : 'Gọi trong 24 giờ', urgent: h >= 24 };
  }
  if (c.da === 'HS' && st === 6) return { t: 'Hỏi thăm chủ nhà', w: 'Công ty đang quản lý nhà' };
  if (c.da === 'HS' && st === 5) return { t: 'Hỏi chủ công ty việc làm mỗi tháng', w: 'Đã ký. Việc sau khi ký chưa chốt' };
  if (c.da === 'HS' && st === 4) return { t: 'Nhắc giấy tờ và ngày ký', w: 'Chủ nhà đã đồng ý' };
  if (st >= 7) return { t: 'Cảm ơn khách đã giới thiệu', w: 'Giữ quan hệ lâu dài' };
  if (st === 6) return { t: 'Hỏi thăm, xin giới thiệu', w: 'Khách đã ở ổn' };
  if (st === 5) return { t: 'Hẹn ngày nhận nhà', w: 'Đã ký' };
  if (st === 4) return { t: 'Nhắc giấy tờ và ngày ký', w: 'Đã cọc' };
  if (days(lt, TODAY) > han(c))
    return { t: 'Nhắn hỏi thăm, khoan chào bán', w: 'Khách im lặng ' + days(lt, TODAY) + ' ngày', urgent: true };
  var v = vuong(c);
  if (v && v.k === 'muon')
    return { t: touches(c) >= 5 ? 'Chuyển sang hỏi thăm mỗi tháng' : 'Gửi thông tin nhẹ, đừng ép', w: 'Khách chưa vội: ' + v.d };
  if (v && v.k === 'lam') {
    var tx = /tiền|vay|đủ/i.test(v.d)
      ? c.da === 'CT'
        ? 'Tìm căn vừa túi tiền khách'
        : 'Nối khách với tư vấn vay ngân hàng'
      : /vợ|chồng/i.test(v.d)
        ? 'Hẹn cả hai vợ chồng cùng xem'
        : /biết|xa/i.test(v.d)
          ? 'Gửi video, ảnh căn thật'
          : 'Gỡ đúng chỗ khó của khách';
    return { t: tx, w: 'Khách vướng: ' + v.d };
  }
  if (c.da === 'HS')
    return !c.when || !c.loan
      ? { t: 'Hỏi 2 câu: khi nào giao nhà, muốn giá mấy một đêm', w: 'Hỏi trước khi đi khảo sát' }
      : !has(c, 'hen')
        ? { t: 'Hẹn khảo sát nhà', w: 'Đã biết chủ nhà muốn gì' }
        : { t: 'Gửi chủ nhà điều kiện quản lý', w: 'Sau lần khảo sát' };
  if (!c.when || !c.loan)
    return {
      t: c.da === 'MB' ? 'Hỏi 2 câu: cần nhà khi nào, có cần vay không' : 'Hỏi 2 câu: cần nhà khi nào, trả được bao nhiêu',
      w: 'Hỏi trước khi dẫn đi xem',
    };
  if (!has(c, 'hen')) return { t: 'Hẹn đi xem nhà', w: 'Đã biết nhu cầu' };
  return { t: 'Hẹn xem lần hai', w: 'Sau lần xem đầu' };
}

function prio(c) {
  var n = next(c),
    hc = heat(c)[1];
  return (n.urgent ? 0 : 10) + (hc === 'hot' ? 0 : hc === 'warm' ? 3 : hc === 'done' ? 20 : 6);
}

/* ======= Hỏi đáp trên cùng một sổ ======= */
function tim(id) {
  return KH.filter(function (c) {
    return c.id === id;
  })[0];
}

function duan(id) {
  return (
    DA.filter(function (d) {
      return d.id === id;
    })[0] || { id: '', ten: 'Chưa chọn mảng', loai: '' }
  );
}

function dangCham(c) {
  return stageOf(c) < 5;
}

/* Người mới nhận khách được tính lại từ ngày nhận, không bị trừ điểm vì người trước */
function ngayGiao(c) {
  var d = null;
  c.hist.forEach(function (h) {
    if (h.k === 'Bàn giao') d = h.d;
  });
  return d;
}

function vuaNhan(c) {
  var g = ngayGiao(c),
    l = lastTouch(c);
  return !!g && dangCham(c) && (!l || g > l || (+g === +l && c.hist[c.hist.length - 1].k === 'Bàn giao'));
}

function im(c) {
  var l = lastTouch(c) || c.hist[0].d,
    g = ngayGiao(c);
  return days(g && g > l ? g : l, TODAY);
}

function quaHan(c) {
  return dangCham(c) && (lastTouch(c) || ngayGiao(c) ? im(c) > han(c) : im(c) >= 1);
}

function choNhan(c) {
  return dangCham(c) && !!(MA[c.carer] && MA[c.carer].nghi);
}

function ngayCo(c, s) {
  for (var i = 0; i < c.hist.length; i++) if (c.hist[i].sig.indexOf(s) >= 0) return c.hist[i].d;
  return null;
}

function cua(ten) {
  return KH.filter(function (c) {
    return c.carer === ten;
  });
}

function kyTrong(tu, ds) {
  return (ds || KH).filter(function (c) {
    var d = ngayCo(c, 'ky');
    return d && d >= tu;
  });
}

function tong(ds) {
  return ds.reduce(function (a, c) {
    return a + (c.gia || 0);
  }, 0);
}

/* Hạn gọi lại theo bước (ngày) */
var HAN = [1, 2, 3, 4, 5, 7];

function han(c) {
  return HAN[Math.min(stageOf(c), 5)];
}

function soChe(s) {
  return s.slice(0, 4) + ' *** ' + s.slice(-3);
}

function xemSo(c, who) {
  AUDIT.unshift({ d: TODAY, who: who, c: c.id, t: 'Xem số để gọi' });
  return c.sdt;
}

/* ======= Bản 7: cổng an toàn. Giấy tờ vướng thì dừng; một căn chỉ một khách cọc; không dưới giá sàn ======= */
function tcOk(x) {
  return x.da !== 'MB' || /^(Không|Đã giải chấp)$/.test(x.theChap || '');
}

function giuCan(id, tru) {
  return (
    KH.filter(function (c) {
      return c.can === id && c.id !== tru && stageOf(c) >= 4;
    })[0] || null
  );
}

/* Đọc giá khách trả ra cùng đơn vị với giá sàn: mua bán = tỷ, cho thuê = triệu/tháng. Không đọc được thì trả 0 */
function docGia(t, da) {
  var s = String(t || '')
      .toLowerCase()
      .replace(/(\d)[.,](\d{3})[.,](\d{3})(?:[.,](\d{3}))?/g, '$1$2$3$4')
      .replace(/(\d)[.,](\d{3})(?=\D|$)(?!\s*t[yỷ])/g, '$1$2'),
    m;
  if ((m = /(\d+(?:[.,]\d+)?)\s*t[yỷ]\s*(\d+)?/.exec(s))) {
    var a = parseFloat(m[1].replace(',', '.')) + (m[2] ? +m[2] / Math.pow(10, m[2].length) : 0);
    return da === 'MB' ? a : a * 1000;
  }
  if ((m = /(\d+(?:[.,]\d+)?)\s*(?:tri[eệ]u|tr)\s*(\d+)?/.exec(s))) {
    var b = parseFloat(m[1].replace(',', '.')) + (m[2] ? +m[2] / Math.pow(10, m[2].length) : 0);
    return da === 'MB' ? b / 1000 : b;
  }
  if ((m = /(\d+(?:[.,]\d+)?)/.exec(s))) {
    var v = parseFloat(m[1].replace(',', '.'));
    if (da === 'MB') return v >= 1e6 ? v / 1e9 : v >= 100 ? v / 1000 : v;
    return v >= 1e5 ? v / 1e6 : v >= 1000 ? v / 1000 : v;
  }
  return 0;
}

/* 3 điều sổ tự kiểm trước khi nhận cọc. gia = giá khách trả (chữ sale gõ) */
function congCoc(c, id, tra) {
  var x = canNha(id);
  if (!x.id) return [{ ok: false, t: 'Chọn căn trước', s: 'Chưa biết khách chọn căn nào.' }];
  var hs = x.da === 'HS',
    g = giuCan(id, c.id),
    o = [],
    chu = hs ? 'Nhà này đã có chủ khác trong sổ' : 'Căn chưa có ai cọc';
  o.push(
    g
      ? { k: 'giu', ok: false, t: hs ? chu : 'Căn này đã có khách khác cọc', s: 'Chọn căn khác cho khách.' }
      : { ok: true, t: hs ? 'Nhà chưa giao cho ai khác' : chu },
  );
  o.push(
    !tcOk(x)
      ? {
          k: 'tc',
          ok: false,
          t: x.theChap === 'Đang thế chấp' ? 'Căn đang thế chấp ngân hàng' : 'Chưa rõ căn có thế chấp không',
          s: 'Dừng lại, không nhận cọc.',
        }
      : x.st < 2
        ? { k: 'giay', ok: false, t: 'Giấy tờ chưa kiểm xong', s: 'Chờ chủ công ty xem bản gốc.' }
        : { ok: true, t: 'Giấy tờ đã kiểm' },
  );
  if (!hs) {
    var dv = x.da === 'MB' ? ' tỷ' : ' triệu/tháng',
      co = String(tra || '').trim(),
      rao = (x.da === 'MB' ? +x.giaChu : +x.giaThue) || (x.gia || 0) * (x.da === 'MB' ? 1 : 1000),
      v = co ? docGia(co, x.da) : (c.can === id && c.traGia) || rao,
      san = parseFloat(String(x.giaSan || '').replace(',', '.')) || rao,
      f = function (n) {
        return String(Math.round(n * 1000) / 1000).replace('.', ',') + dv;
      };
    if (!v || (rao && v > rao * 3))
      o.push({ k: 'doc', ok: false, t: 'Chưa đọc được giá khách trả', s: 'Ghi số, ví dụ ' + (x.da === 'MB' ? '3,3 tỷ' : '8 triệu') + '.' });
    else if (!(san > 0)) o.push({ k: 'san', ok: false, t: 'Căn chưa ghi giá sàn', s: 'Hỏi chủ nhà giá thấp nhất.' });
    else
      o.push(
        v + 1e-9 < san
          ? { k: 'san', ok: false, t: 'Giá ' + f(v) + ' thấp hơn giá sàn ' + f(san), s: 'Phải hỏi chủ nhà trước.' }
          : { ok: true, t: 'Giá ' + f(v) + ', không dưới giá sàn ' + f(san), v: v },
      );
  }
  return o;
}

function giao(c, to) {
  if (c.carer === to) return;
  if (stageOf(c) >= 5 && !c.chot) c.chot = chia(c);
  var from = c.carer;
  c.truoc = (c.truoc || [])
    .filter(function (x) {
      return x !== to;
    })
    .concat(from);
  c.carer = to;
  if (c.can && stageOf(c) < 5) {
    var xg = canNha(c.can);
    if (xg.phu === from) {
      xg.phu = to;
      xg.ls.push({ d: TODAY, who: 'Hệ thống', t: from + ' chuyển căn cho ' + to });
    }
  }
  c.hist.push({
    d: TODAY,
    who: 'Hệ thống',
    k: 'Bàn giao',
    said: '',
    mood: 0,
    sig: [],
    note: from + ' giao lại cho ' + to + '. Lịch sử giữ nguyên. Khi ký, hoa hồng chia 50/50.',
  });
}

function fmtCb(v) {
  var m = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(v || '');
  return m ? m[4] + ':' + m[5] + ' ngày ' + m[3] + '/' + m[2] : '';
}
export {
  HAN,
  choNhan,
  congCoc,
  cua,
  dangCham,
  days,
  docGia,
  duan,
  giao,
  giuCan,
  han,
  has,
  heat,
  im,
  kyTrong,
  lastSaid,
  lastTouch,
  next,
  ngayCo,
  prio,
  quaHan,
  soChe,
  stageOf,
  tcOk,
  tim,
  tong,
  touches,
  vuaNhan,
  vuong,
  xemSo,
};
