import { CTY } from '../../shared/book/index.js';
import { CAU_NOI } from '../../shared/config.js';

/* ======= NỐI GOOGLE SHEET ======= */
var NOI = (function () {
  var C = CTY,
    GOC = {},
    BAN = {},
    DANG = false,
    TAI = false,
    VT = { K: [], L: [], C: [], V: [], D: [] };
  var TAB6 = { MB: 'Mua bán', CT: 'Cho thuê', HS: 'Homestay' },
    LOAI = { sale: 'Nhắn sale', lead: 'Chờ duyệt', feed: 'Vừa xảy ra', so: 'Xem số' };
  function s(x) {
    return typeof x === 'number' ? x : String(x == null ? '' : x).replace(/[<>]/g, '');
  }
  function iso(d) {
    return d ? d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) : '';
  }
  function ngay(t) {
    var m = /^(\d+)-(\d+)-(\d+)/.exec(t || '');
    if (!m) return null;
    var d = new Date(+m[1], m[2] - 1, +m[3]);
    return +d === +C.TODAY ? C.TODAY : d;
  }
  function ma(p) {
    return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function nguoc(o, v) {
    return (
      Object.keys(o).filter(function (k) {
        return o[k] === v;
      })[0] || ''
    );
  }
  function mang(t) {
    return nguoc(TAB6, t);
  }
  /* ---- trang -> dòng Sheet ---- */
  function dongK(c) {
    return [
      c.id,
      c.name,
      c.sdt,
      TAB6[c.da],
      C.tenB(c, C.stageOf(c)),
      c.carer,
      (c.truoc || []).join(', '),
      c.from,
      c.story,
      c.when,
      c.loan,
      c.gia || '',
      c.can || '',
      c.traGia || '',
      c.cb || '',
      c.dongY ? c.dongY.kenh : '',
      iso(c.dongY && c.dongY.d),
      c.xin ? 'x' : '',
      c.chot
        ? Object.keys(c.chot)
            .map(function (n) {
              return n + ':' + c.chot[n];
            })
            .join(', ')
        : '',
    ].map(s);
  }
  function dongL(h, c) {
    return [
      (h._id = h._id || ma('L')),
      iso(h.d),
      c.id,
      c.name,
      h.who,
      h.k,
      h.said,
      C.MOOD[h.mood] || '',
      (h.sig || [])
        .map(function (x) {
          return C.SIG[x];
        })
        .join(', '),
      h.note,
      h.sale,
      h.guess,
      h.ces || '',
      h.miss ? 'x' : '',
    ].map(s);
  }
  function dongC(x) {
    return [
      x.id,
      x.ten,
      TAB6[x.da],
      C.tenCST(x, x.st),
      x.quan,
      x.phu,
      x.ghi || x.tim || '',
      iso(x.ngay),
      x.gia || '',
      x.giaChu,
      x.giaSan,
      x.giaThue,
      x.giaDem,
      x.huong,
      x.phong,
      x.toilet,
      x.viTri,
      x.dt,
      x.tang,
      x.mat,
      x.noiThat,
      x.soGoc,
      x.gioXem,
      x.dungTen,
      x.theChap,
      x.han,
      x.coc,
      x.giuong,
      x.tienNghi,
      x.hinh.length,
      x.ls
        .map(function (h) {
          return iso(h.d) + ' | ' + h.who + ' | ' + String(h.t).replace(/\s*\n\s*/g, ' ');
        })
        .join('\n'),
    ].map(s);
  }
  function dongV(o, l) {
    o._id = o._id || ma('V');
    o._d = o._d || iso(o.d || C.TODAY);
    return [
      o._id,
      o._d,
      LOAI[l],
      l === 'feed' ? o.w : l === 'so' ? o.who : o.by || '',
      o.to || '',
      o.t,
      l === 'so' ? o.c : o.xin || o.chuyen || '',
      l === 'sale' ? o.kind : o.xin ? 'xin' : o.chuyen ? 'chuyen' : '',
      o.seen || o.done ? 'xong' : '',
    ].map(s);
  }
  function tatCa() {
    var r = [];
    C.CAN.forEach(function (x) {
      r.push(['C', dongC(x)]);
    });
    C.KH.forEach(function (c) {
      r.push(['K', dongK(c)]);
      c.hist.forEach(function (h) {
        r.push(['L', dongL(h, c)]);
      });
    });
    HOP.sale.forEach(function (o) {
      r.push(['V', dongV(o, 'sale')]);
    });
    HOP.lead.forEach(function (o) {
      r.push(['V', dongV(o, 'lead')]);
    });
    FEED.slice()
      .reverse()
      .forEach(function (o) {
        r.push(['V', dongV(o, 'feed')]);
      });
    C.AUDIT.slice()
      .reverse()
      .forEach(function (o) {
        r.push(['V', dongV(o, 'so')]);
      });
    C.DA.forEach(function (m) {
      r.push(['D', [m.id, C.HH[m.id], C.HHOK[m.id] ? 'Đã chốt' : 'Mức thử']]);
    });
    return r;
  }
  /* ---- dòng Sheet -> trang (giữ nguyên vật cũ, chỉ thay ruột) ---- */
  function thay(a, ds) {
    a.length = 0;
    ds.forEach(function (x) {
      a.push(x);
    });
  }
  function nap(d) {
    var cu = {},
      hc = {},
      n = function (v) {
        return v === '' ? '' : v;
      };
    C.KH.forEach(function (c) {
      cu[c.id] = c;
      c.hist.forEach(function (h) {
        if (h._id) hc[h._id] = h;
      });
    });
    C.CAN.forEach(function (x) {
      cu[x.id] = x;
    });
    thay(
      C.NS,
      d.N.map(function (r) {
        var p = C.MA[r[1]] || {};
        p.ten = r[1];
        p.nhom = +r[2] || 1;
        p.da = mang(r[5]) || p.da || 'MB';
        p.vao = ngay(r[3]) || C.TODAY;
        p.nghi = ngay(r[4]);
        p.lydo = r[6];
        C.MA[r[1]] = p;
        return p;
      }),
    );
    var L = {};
    d.L.forEach(function (r) {
      if (+r[14] === -1) return;
      var h = hc[r[0]] || {};
      h._id = r[0];
      h.d = ngay(r[1]) || C.TODAY;
      h.who = r[4];
      h.k = r[5];
      h.said = String(r[6]);
      h.mood = Math.max(0, C.MOOD.indexOf(r[7]));
      h.sig = String(r[8])
        .split(', ')
        .map(function (t) {
          return nguoc(C.SIG, t);
        })
        .filter(Boolean);
      h.note = String(r[9]);
      h.sale = String(r[10]);
      h.guess = String(r[11]);
      h.ces = +r[12] || 0;
      h.miss = r[13] === 'x';
      (L[r[2]] = L[r[2]] || []).push(h);
    });
    thay(
      C.KH,
      d.K.map(function (r) {
        var c = cu[r[0]] || {};
        c.id = r[0];
        c.name = String(r[1]);
        c.sdt = String(r[2]);
        c.da = mang(r[3]) || 'MB';
        c.carer = r[5];
        c.truoc = r[6] ? String(r[6]).split(', ') : [];
        c.from = r[7];
        c.story = String(r[8]);
        c.when = String(r[9]);
        c.loan = String(r[10]);
        c.gia = +r[11] || 0;
        c.can = r[12];
        c.traGia = +r[13] || 0;
        c.cb = r[14];
        c.dongY = { kenh: r[15], d: ngay(r[16]) || C.TODAY };
        c.xin = r[17] === 'x';
        c.chot = null;
        if (r[18]) {
          c.chot = {};
          String(r[18])
            .split(', ')
            .forEach(function (t) {
              t = t.split(':');
              c.chot[t[0]] = +t[1];
            });
        }
        c.hist = L[c.id] || [{ d: c.dongY.d, who: 'Hệ thống', k: 'Tự động', said: '', mood: 0, sig: [], note: 'Khách có trong Sheet' }];
        return c;
      }),
    );
    thay(
      C.CAN,
      d.C.map(function (r) {
        var x = cu[r[0]] || {};
        x.id = r[0];
        x.ten = String(r[1]);
        x.da = mang(r[2]) || 'MB';
        x.st = 0;
        for (var i = 0; i < 5; i++) if (C.tenCST(x, i) === r[3]) x.st = i;
        x.quan = r[4];
        x.phu = r[5];
        x.ghi = r[6];
        x.ngay = ngay(r[7]) || C.TODAY;
        x.gia = +r[8] || 0;
        [
          'giaChu',
          'giaSan',
          'giaThue',
          'giaDem',
          'huong',
          'phong',
          'toilet',
          'viTri',
          'dt',
          'tang',
          'mat',
          'noiThat',
          'soGoc',
          'gioXem',
          'dungTen',
          'theChap',
          'han',
          'coc',
          'giuong',
          'tienNghi',
        ].forEach(function (k, i) {
          x[k] = n(r[9 + i]);
        });
        var so = +r[29] || 0;
        if (!x.hinh || x.hinh.length !== so) {
          x.hinh = [];
          for (i = 0; i < so; i++) x.hinh.push({ url: '' });
        }
        x.ls = String(r[30])
          .split('\n')
          .filter(Boolean)
          .map(function (t) {
            var p = t.split(' | ');
            return { d: ngay(p[0]) || C.TODAY, who: p[1] || '', t: p.slice(2).join(' | ') };
          });
        return x;
      }),
    );
    var V = { sale: [], lead: [], feed: [], so: [] };
    d.V.forEach(function (r) {
      if (+r[9] === -1) return;
      var l = nguoc(LOAI, r[2]),
        o = { _id: r[0], _d: r[1], t: String(r[5]) };
      if (!l) return;
      if (l === 'feed') o.w = r[3];
      else if (l === 'so') {
        o.who = r[3];
        o.c = r[6];
        o.d = ngay(r[1]) || C.TODAY;
      } else {
        if (r[3]) o.by = r[3];
        if (r[4]) o.to = r[4];
        if (l === 'sale') {
          o.kind = r[7];
          o.seen = r[8] === 'xong';
        } else {
          if (r[7]) o[r[7]] = r[6];
          o.done = r[8] === 'xong';
        }
      }
      V[l].push(o);
    });
    thay(HOP.sale, V.sale);
    thay(HOP.lead, V.lead);
    thay(FEED, V.feed.slice(-50).reverse());
    thay(C.AUDIT, V.so.slice(-300).reverse());
    d.D.forEach(function (r) {
      if (C.HH[r[0]] != null) {
        C.HH[r[0]] = +r[1];
        C.HHOK[r[0]] = r[2] === 'Đã chốt';
      }
    });
    GOC = {};
    BAN = {};
    ['K', 'L', 'C', 'V', 'D'].forEach(function (b) {
      d[b].forEach(function (r) {
        var k = b + '|' + r[0];
        BAN[k] = +r[r.length - 1] || 0;
      });
    });
    tatCa().forEach(function (a) {
      GOC[a[0] + '|' + a[1][0]] = a[1];
    });
    VT = d;
  }
  /* ---- những dòng đã đổi so với Sheet ---- */
  function doi() {
    var co = {},
      r = [];
    tatCa().forEach(function (a) {
      var k = a[0] + '|' + a[1][0];
      co[k] = 1;
      if (JSON.stringify(GOC[k]) !== JSON.stringify(a[1])) r.push({ b: a[0], v: a[1], ban: BAN[k] || 0 });
    });
    Object.keys(GOC).forEach(function (k) {
      if (!co[k] && /^[LV]/.test(k)) r.push({ b: k[0], v: GOC[k], huy: true });
    });
    return r;
  }
  /* Hai người cùng sửa một dòng: lấy dòng mới nhất trong Sheet rồi đặt các ô mình vừa đổi lên trên */
  function gop(ds, d) {
    ds.forEach(function (x) {
      if (x.huy || x.b === 'L') return;
      var i = d[x.b].findIndex(function (r) {
          return r[0] === x.v[0];
        }),
        g = GOC[x.b + '|' + x.v[0]];
      if (i < 0) {
        d[x.b].push(x.v.concat(0));
        return;
      }
      if (!g) return;
      var t = d[x.b][i];
      x.v.forEach(function (v, j) {
        if (JSON.stringify(v) === JSON.stringify(g[j])) return;
        if (x.b === 'C' && j === 30) {
          t[30] = [String(t[30])].concat(String(v).split('\n').slice(String(g[30]).split('\n').length)).join('\n');
          return;
        }
        if (x.b === 'C' && j === 3) {
          var o = { da: mang(x.v[2]) },
            b = function (q) {
              for (var z = 4; z > 0; z--) if (C.tenCST(o, z) === q) return z;
              return 0;
            };
          if (b(v) < b(t[3])) return;
        }
        t[j] = v;
      });
    });
    ds.forEach(function (x) {
      if (x.b === 'L' && !x.huy) d.L.push(x.v.concat(0));
      if (x.huy)
        d[x.b].forEach(function (r) {
          if (r[0] === x.v[0]) r[r.length - 1] = -1;
        });
    });
    return d;
  }
  function bao(t, m) {
    var e = document.getElementById('noi');
    e.textContent = t;
    e.className = m;
  }
  function gio() {
    var n = new Date();
    return ('0' + n.getHours()).slice(-2) + ':' + ('0' + n.getMinutes()).slice(-2);
  }
  function ve() {
    ['f-owner', 'f-sale'].forEach(function (id) {
      try {
        document.getElementById(id).contentWindow.veLai();
      } catch (_) {}
    });
  }
  function goi(body) {
    var ct = new AbortController(),
      h = setTimeout(function () {
        ct.abort();
      }, 30000);
    return fetch(CAU_NOI, body ? { method: 'POST', body: JSON.stringify(body), signal: ct.signal } : { signal: ct.signal })
      .then(function (r) {
        return r.json();
      })
      .finally(function () {
        clearTimeout(h);
      });
  }
  var hong = 0,
    cho = 0; /* số lần rớt mạng, mốc được thử lại */
  function luu() {
    if (!TAI || DANG || Date.now() < cho) return;
    var ds = doi();
    if (!ds.length) return;
    DANG = true;
    bao('Đang lưu…', 'cam');
    goi({ rows: ds.slice(0, 300) })
      .then(function (j) {
        hong = 0;
        if (j.ok) {
          var gui = {};
          ds.slice(0, 300).forEach(function (x) {
            var k = x.b + '|' + x.v[0];
            if (x.huy) delete GOC[k];
            else GOC[k] = x.v;
            gui[k] = 1;
          });
          ['K', 'L', 'C', 'V', 'D'].forEach(function (b) {
            j.data[b].forEach(function (r) {
              var k = b + '|' + r[0];
              if (gui[k]) BAN[k] = +r[r.length - 1];
            });
          });
          if (!doi().length) {
            if (cuaMinh(j.data, ds)) VT = j.data;
            else moi(j.data);
          }
          bao('Đã lưu · ' + gio(), 'xanh');
        } else if (j.lech) {
          /* người khác vừa đổi trước: trộn rồi tự gửi lại */ var nay = doi();
          lai(gop(nay, j.data), nay);
        } else if (j.chan && j.data) {
          nap(j.data);
          ve();
          bao('Lần vừa rồi chưa lưu', 'do');
          canhBao(j.error);
        } else {
          bao(j.error || 'Chưa lưu được, máy sẽ thử lại', 'do');
          cho = Date.now() + 5000;
        }
      })
      .catch(function () {
        hong++;
        cho = Date.now() + Math.min(30000, 3000 * hong);
        bao('Mất mạng, chưa lưu. Đừng đóng trang', 'do');
      })
      .finally(function () {
        DANG = false;
      });
  }
  function lai(g, ds) {
    /* g: dữ liệu Sheet đã trộn phần mình đổi */
    var banMoi = {};
    ['K', 'L', 'C', 'V', 'D'].forEach(function (b) {
      g[b].forEach(function (r) {
        banMoi[b + '|' + r[0]] = +r[r.length - 1];
      });
    });
    nap(g);
    ds.forEach(function (x) {
      GOC[x.b + '|' + x.v[0]] = x.huy ? x.v : null;
    });
    BAN = banMoi;
    ve();
  }
  /* Sheet chỉ khác lần trước đúng những dòng mình vừa gửi: không vẽ lại, để nút Hoàn tác còn dùng được */
  function cuaMinh(d, ds) {
    var co = {};
    ['K', 'L', 'C', 'V', 'D', 'N'].forEach(function (b) {
      VT[b] &&
        VT[b].forEach(function (r) {
          co[b + JSON.stringify(r)] = 1;
        });
    });
    ds.forEach(function (x) {
      co[x.b + x.v[0]] = 1;
    });
    return ['K', 'L', 'C', 'V', 'D', 'N'].every(function (b) {
      return d[b].every(function (r) {
        return co[b + JSON.stringify(r)] || co[b + r[0]];
      });
    });
  }
  function moi(d) {
    if (
      JSON.stringify(
        ['K', 'L', 'C', 'V', 'D', 'N'].map(function (b) {
          return d[b];
        }),
      ) ===
      JSON.stringify(
        ['K', 'L', 'C', 'V', 'D', 'N'].map(function (b) {
          return VT[b];
        }),
      )
    )
      return;
    nap(d);
    ve();
  }
  function tai() {
    if (DANG) return;
    if (TAI && doi().length) return;
    DANG = true;
    goi()
      .then(function (j) {
        if (!j.ok) throw new Error(j.error);
        if (TAI && doi().length) return;
        if (TAI && j.data.homNay !== iso(C.TODAY) && iso(new Date()) !== iso(C.TODAY)) {
          location.reload();
          return;
        }
        if (TAI) moi(j.data);
        else {
          nap(j.data);
          TAI = true;
          document.getElementById('login').classList.remove('cho');
          ve();
        }
        hong = 0;
        bao('Sổ chung · ' + gio(), 'xanh');
      })
      .catch(function (e) {
        hong++;
        bao(TAI ? 'Mất mạng, đang thử lại' : 'Chưa mở được sổ, đang thử lại', 'do');
        if (!TAI) setTimeout(tai, 5000);
      })
      .finally(function () {
        DANG = false;
      });
  }
  function canhBao(t) {
    try {
      document.getElementById('f-sale').contentDocument.getElementById('toastL').innerHTML = '';
    } catch (_) {}
    var e = document.getElementById('chanlai');
    e.querySelector('p').textContent = t;
    e.style.display = 'flex';
  }
  function batDau() {
    document.body.classList.add('conoi');
    document.getElementById('login').classList.add('cho');
    bao('Đang mở sổ…', 'cam');
    tai();
    setInterval(luu, 1000);
    setInterval(function () {
      if (!document.hidden) tai();
    }, 30000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) tai();
    });
    document.getElementById('chanlai').querySelector('button').onclick = function () {
      document.getElementById('chanlai').style.display = 'none';
    };
    addEventListener('beforeunload', function (e) {
      if (TAI && doi().length) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }
  return { batDau: batDau, luu: luu, tai: tai, doi: doi, tatCa: tatCa };
})();
export { NOI };
