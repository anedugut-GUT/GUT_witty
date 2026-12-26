/**
 * CẦU NỐI BẢN 8 · SỔ KHÁCH CHUNG
 * Trang web bản 8  <->  Google Sheet "Sổ khách chung · Bản 8"
 *
 * doGet  : trả cả sổ (JSON)
 * doPost : nhận các dòng vừa đổi, kiểm rồi mới ghi. Sai một dòng thì không ghi dòng nào.
 *
 * Cột cuối "Bản số" do máy giữ, đừng sửa tay: mỗi lần đổi cộng 1, số -1 là dòng đã hoàn tác.
 * Lần chăm: chỉ THÊM dòng mới, không sửa chữ của dòng cũ.
 *
 * @OnlyCurrentDoc
 */

var MUI_GIO = 'Asia/Ho_Chi_Minh';
// cot = tổng số cột (kể cả "Bản số"); ngay = cột kiểu ngày, đếm từ 0
var BANG = {
  K: { ten: 'Khách', cot: 20, ngay: [16] },
  L: { ten: 'Lần chăm', cot: 15, ngay: [1] },
  C: { ten: 'Căn nhà', cot: 32, ngay: [7] },
  V: { ten: 'Việc chung', cot: 10, ngay: [1] },
  D: { ten: 'Hoa hồng', cot: 4, ngay: [] },
  N: { ten: 'Nhân sự', cot: 8, ngay: [3, 4], chiDoc: true }
};

/* ===== Hai cửa vào ===== */

function doGet() {
  try {
    return traJson_({ ok: true, data: docSo_() });
  } catch (err) {
    return traJson_({ ok: false, error: loiDocDuoc_(err) });
  }
}

function doPost(e) {
  // Khoá: hai người ghi cùng lúc thì xếp hàng, không đè lên nhau.
  var khoa = LockService.getScriptLock();
  if (!khoa.tryLock(15000)) return traJson_({ ok: false, error: 'Sổ đang bận, máy sẽ tự lưu lại.' });
  try {
    var rows = JSON.parse(e.postData.contents).rows;
    if (!Array.isArray(rows) || !rows.length || rows.length > 300) throw new LoiNhap_('Không có gì để lưu.');
    var so = docSo_();
    var viec = kiem_(rows, so);
    if (viec.lech) return traJson_({ ok: false, lech: true, data: so });
    ghi_(viec.ghi);
    SpreadsheetApp.flush();
    return traJson_({ ok: true, data: docSo_() });
  } catch (err) {
    var tra = { ok: false, error: loiDocDuoc_(err) };
    if (err instanceof LoiNhap_) { tra.chan = true; tra.data = docSo_(); }
    return traJson_(tra);
  } finally {
    khoa.releaseLock();
  }
}

/* ===== Kiểm trước khi ghi ===== */

/** Trả { lech } nếu dòng đã bị người khác đổi trước, hoặc { ghi: [...] } gồm các dòng cần ghi. */
function kiem_(rows, so) {
  var ghi = [], chamMoi = [], sau = {};
  ['K', 'L', 'C', 'V', 'D', 'N'].forEach(function (b) {
    sau[b] = {};
    so[b].forEach(function (r, i) { sau[b][r[0]] = { r: r, viTri: i }; });
  });
  for (var i = 0; i < rows.length; i++) {
    var x = rows[i], bang = BANG[x.b];
    if (!bang || bang.chiDoc) throw new LoiNhap_('Không được ghi vào bảng này.');
    var v = x.v;
    if (!Array.isArray(v) || v.length !== bang.cot - 1 || !/^[A-Za-z0-9-]{1,30}$/.test(String(v[0]))) {
      throw new LoiNhap_('Dòng gửi lên không đúng mẫu.');
    }
    v = v.map(sach_);
    bang.ngay.forEach(function (n) {
      if (v[n] !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(v[n])) throw new LoiNhap_('Ngày không đúng.');
    });
    var cu = sau[x.b][v[0]];
    var giong = cu && JSON.stringify(cu.r.slice(0, -1)) === JSON.stringify(v);
    if (x.huy) {
      if (!cu || (x.b !== 'L' && x.b !== 'V')) throw new LoiNhap_('Dòng này không hoàn tác được.');
      if (Number(cu.r[bang.cot - 1]) === -1) continue;
      ghi.push({ b: x.b, id: v[0], v: cu.r.slice(0, -1), ban: -1 });
      cu.r = cu.r.slice(0, -1).concat(-1);
      continue;
    }
    if (giong) continue;                       // máy gửi lại sau khi rớt mạng: đã ghi rồi
    if (cu && x.b === 'L') throw new LoiNhap_('Lần chăm cũ không sửa được.');
    var ban = cu ? Number(cu.r[bang.cot - 1]) || 0 : 0;
    if (ban !== (Number(x.ban) || 0)) return { lech: true };
    if (cu === undefined && Number(x.ban)) return { lech: true };
    if (x.b === 'K') kiemKhach_(v, cu, sau);
    if (x.b === 'L') chamMoi.push(v);
    ghi.push({ b: x.b, id: v[0], v: v, ban: ban + 1 });
    sau[x.b][v[0]] = { r: v.concat(ban + 1) };
  }
  chamMoi.forEach(function (v) { kiemCoc_(v, sau); });
  return { ghi: ghi };
}

function kiemKhach_(v, cu, sau) {
  if (!sau.N[maSale_(v[5], sau)]) throw new LoiNhap_('Không có sale tên này trong tab Nhân sự.');
  if (cu) return;
  Object.keys(sau.K).forEach(function (id) {
    if (sau.K[id].r[2] === v[2]) throw new LoiNhap_('Số điện thoại này vừa có người khác ghi vào sổ.');
  });
}
function maSale_(ten, sau) {
  return Object.keys(sau.N).filter(function (id) { return sau.N[id].r[1] === ten; })[0] || '';
}

/** Hai người bấm cọc cùng một lúc: người đến trước giữ căn. Căn vướng giấy tờ thì dừng. */
function kiemCoc_(v, sau) {
  if (!laCoc_(v[8])) return;
  if (!sau.K[v[2]]) throw new LoiNhap_('Không thấy khách này trong sổ.');
  var ma = sau.K[v[2]].r[12], can = sau.C[ma];
  if (!can) throw new LoiNhap_('Chọn căn trước khi nhận cọc.');
  if (can.r[2] === 'Mua bán' && !/^(Không|Đã giải chấp)$/.test(can.r[24])) {
    throw new LoiNhap_('Căn ' + ma + ' đang vướng thế chấp. Dừng, chưa nhận cọc.');
  }
  if (/^(Mới ghi|Chờ kiểm giấy tờ)$/.test(can.r[3])) {
    throw new LoiNhap_('Căn ' + ma + ' chưa kiểm xong giấy tờ. Chưa nhận cọc.');
  }
  Object.keys(sau.L).forEach(function (id) {
    var h = sau.L[id].r;
    if (h[2] === v[2] || Number(h[14]) === -1 || !laCoc_(h[8]) || !sau.K[h[2]]) return;
    if (sau.K[h[2]].r[12] === ma) throw new LoiNhap_('Căn ' + ma + ' vừa có khách khác cọc trước. Chọn căn khác.');
  });
}
function laCoc_(s) { return /Đã cọc|Đã ký/.test(String(s)); }

/** Bỏ dấu < > để chữ gõ vào không chạy như mã trên trang web. */
function sach_(x) {
  if (typeof x === 'number' && isFinite(x)) return x;
  return String(x === null || x === undefined ? '' : x).replace(/[<>]/g, '').slice(0, 20000);
}

/* ===== Ghi ===== */

function ghi_(ds) {
  Object.keys(BANG).forEach(function (b) {
    var cua = ds.filter(function (x) { return x.b === b; });
    if (!cua.length) return;
    var bang = BANG[b], tab = tab_(bang.ten), dong = {}, cuoi = 1;
    tab.getRange(1, 1, tab.getMaxRows(), 1).getValues().forEach(function (r, i) {
      if (r[0] === '') return;
      dong[r[0]] = i + 1;
      cuoi = i + 1;
    });
    var moi = cua.filter(function (x) { return !dong[x.id]; });
    cua.filter(function (x) { return dong[x.id]; }).forEach(function (x) {
      ghiO_(tab.getRange(dong[x.id], 1, 1, bang.cot), [x], bang);
    });
    if (!moi.length) return;
    var thieu = cuoi + moi.length - tab.getMaxRows();
    if (thieu > 0) tab.insertRowsAfter(tab.getMaxRows(), thieu + 50);
    ghiO_(tab.getRange(cuoi + 1, 1, moi.length, bang.cot), moi, bang);
  });
}

function ghiO_(vung, ds, bang) {
  // Kiểu ô đặt trước: ngày là ngày thật, còn lại để máy tự nhận số.
  var kieu = [];
  for (var c = 0; c < bang.cot; c++) kieu.push(bang.ngay.indexOf(c) >= 0 ? 'dd/MM/yyyy' : 'General');
  vung.setNumberFormats(ds.map(function () { return kieu; }));
  vung.setValues(ds.map(function (x) {
    return x.v.map(function (o, c) {
      if (o === '' || typeof o === 'number') return o;
      if (bang.ngay.indexOf(c) >= 0) return soNgay_(o);
      return "'" + o;   // dấu ' ở đầu: chữ luôn là chữ, không chạy như công thức
    }).concat(x.ban);
  }));
}

function soNgay_(s) {
  var p = s.split('-').map(Number);
  return Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(1899, 11, 30)) / 86400000);
}

/* ===== Đọc ===== */

function docSo_() {
  var o = { homNay: Utilities.formatDate(new Date(), MUI_GIO, 'yyyy-MM-dd') };
  var muiSheet = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  Object.keys(BANG).forEach(function (b) {
    var bang = BANG[b], tab = tab_(bang.ten);
    o[b] = tab.getRange(2, 1, Math.max(1, tab.getLastRow() - 1), bang.cot).getValues()
      .filter(function (r) { return r[0] !== ''; })
      .map(function (r) {
        return r.map(function (x) {
          return x instanceof Date ? Utilities.formatDate(x, muiSheet, 'yyyy-MM-dd') : x;
        });
      });
  });
  return o;
}

/* ===== Đồ nghề nhỏ ===== */

function tab_(ten) {
  var tab = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ten);
  if (!tab) throw new LoiNhap_('Không thấy tab "' + ten + '" trong Sheet.');
  return tab;
}

function LoiNhap_(thongDiep) { this.thongDiep = thongDiep; }

function loiDocDuoc_(err) {
  if (err instanceof LoiNhap_) return err.thongDiep;
  console.error(err);
  return 'Cầu nối gặp lỗi. Báo người giữ Sheet xem mục Lượt thực thi trong Apps Script.';
}

function traJson_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
