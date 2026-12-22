/**
 * CẦU NỐI "SỔ KHÁCH CHUNG" · NHÓM 2
 * Trang web  <->  Google Sheet
 *
 * doGet  : trả 3 tab Khách, Lần chăm, Sale (JSON)
 * doPost : nhận 3 việc  log (ghi lần chăm) · assign (giao khách) · addSale (thêm sale)
 *
 * KHÔNG ghi vào cột tự tính:  Khách F, L, M, N · Lần chăm C · Sale D, E, F
 *
 * @OnlyCurrentDoc
 */

var TAB = { khach: 'Khách', cham: 'Lần chăm', sale: 'Sale', tongQuan: 'Tổng quan' };
var MUI_GIO = 'Asia/Ho_Chi_Minh';
var BUOC = ['Mới', 'Đã gọi', 'Hẹn xem', 'Đã xem', 'Vay', 'Cọc', 'Ký', 'Nhận nhà', 'Mất'];
var LIEN_LAC = ['Gọi', 'Zalo', 'Gặp'];
var KET_QUA = ['Nói chuyện được', 'Không nghe máy', 'Hẹn lại', 'Không còn nhu cầu'];
var KHI_NAO = ['Dưới 1 tháng', '1–3 tháng', '3–6 tháng', 'Chưa rõ'];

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
  if (!khoa.tryLock(15000)) {
    return traJson_({ ok: false, error: 'Sổ đang bận, bấm lưu lại sau vài giây.' });
  }
  try {
    var body = JSON.parse(e.postData.contents);
    var viec = { log: ghiLanCham_, assign: giaoKhach_, addSale: themSale_ }[body.action];
    if (!viec) throw new LoiNhap_('Không hiểu việc cần làm.');

    // Mạng chập chờn, máy gửi lại cùng một lần ghi: chỉ ghi một lần.
    var nho = CacheService.getScriptCache();
    var maLan = body.requestId ? 'lan-' + String(body.requestId).slice(0, 80) : '';
    var cu = maLan && nho.get(maLan);
    var ketQua;
    if (cu) {
      ketQua = JSON.parse(cu);
    } else {
      ketQua = viec(body) || {};
      SpreadsheetApp.flush();
      if (maLan) nho.put(maLan, JSON.stringify(ketQua), 21600);
    }
    return traJson_({ ok: true, result: ketQua, data: docSo_() });
  } catch (err) {
    return traJson_({ ok: false, error: loiDocDuoc_(err) });
  } finally {
    khoa.releaseLock();
  }
}

/* ===== a. Sale ghi lần chăm ===== */

function ghiLanCham_(b) {
  var sale = timSale_(b.maSale);
  if (sale.trangThai !== 'Còn') throw new LoiNhap_('Sale này đã nghỉ, không ghi được.');
  if (LIEN_LAC.indexOf(b.lienLac) < 0) throw new LoiNhap_('Chọn cách liên lạc trước khi lưu.');
  if (KET_QUA.indexOf(b.ketQua) < 0) throw new LoiNhap_('Chọn kết quả trước khi lưu.');
  if (b.lenBuoc && BUOC.indexOf(b.lenBuoc) < 0) throw new LoiNhap_('Bước này không có trong sổ.');
  if (b.canNha && KHI_NAO.indexOf(b.canNha) < 0) throw new LoiNhap_('Chọn lại ô "Cần nhà khi nào".');
  var coVay = b.vayDuoc !== undefined && b.vayDuoc !== null && b.vayDuoc !== '';
  var vay = Number(b.vayDuoc);
  if (coVay && !(vay >= 0 && vay <= 1000)) throw new LoiNhap_('Ô vay chỉ ghi số tỷ, ví dụ 2,5.');

  var tab = tab_(TAB.khach);
  var dong = timDong_(tab, b.maKhach);
  var maSaleHienTai = String(tab.getRange(dong, 5).getValue()).trim();
  var buocHienTai = String(tab.getRange(dong, 10).getValue()).trim();
  if (maSaleHienTai !== sale.ma) throw new LoiNhap_('Khách này vừa được giao cho sale khác. Bấm Làm mới để xem.');
  if (b.lenBuoc && b.tuBuoc !== buocHienTai) {
    throw new LoiNhap_('Khách này vừa được đổi sang bước "' + buocHienTai + '". Bấm Làm mới rồi ghi lại.');
  }

  // Chỉ THÊM dòng mới. Ghi riêng A:B và D:H, bỏ trống cột C (tự hiện tên khách).
  var cham = tab_(TAB.cham);
  var moi = dongTrongKeTiep_(cham, 2);
  ghiNgayHomNay_(cham.getRange(moi, 1));
  cham.getRange(moi, 2).setValue(String(b.maKhach));
  cham.getRange(moi, 4, 1, 5).setValues([[
    sale.ten, b.lienLac, b.ketQua, b.lenBuoc || '', chu_(b.ghiChu, 500)
  ]]);

  if (b.lenBuoc) {
    tab.getRange(dong, 10).setValue(b.lenBuoc);   // J: Bước hiện tại
    ghiNgayHomNay_(tab.getRange(dong, 11));       // K: Ngày cập nhật bước
  }
  if (b.canNha) tab.getRange(dong, 15).setValue(b.canNha);  // O: Cần nhà khi nào
  if (coVay) tab.getRange(dong, 16).setValue(vay);          // P: Vay được (tỷ)
  return { dong: moi };
}

/* ===== b. Trưởng nhóm giao khách ===== */

function giaoKhach_(b) {
  var sale = timSale_(b.maSale);
  if (sale.trangThai !== 'Còn') throw new LoiNhap_('Sale này đã nghỉ, chọn bạn khác.');
  var tab = tab_(TAB.khach);
  var o = tab.getRange(timDong_(tab, b.maKhach), 5);  // E: Mã sale
  var dangGiu = String(o.getValue()).trim();
  if (dangGiu === sale.ma) return { maSale: sale.ma };  // gửi lại sau khi rớt mạng: đã giao rồi
  if (dangGiu !== String(b.tuSale || '')) {
    throw new LoiNhap_('Khách này vừa được người khác giao rồi. Bấm Làm mới để xem.');
  }
  o.setValue(sale.ma);
  return { maSale: sale.ma };
}

/* ===== c. Nhân viên sale mới ===== */

function themSale_(b) {
  var ten = String(b.ten || '').replace(/\s+/g, ' ').trim();
  if (!/^[\p{L}\p{M}\p{N} .]{1,30}$/u.test(ten) || !/\p{L}/u.test(ten)) {
    throw new LoiNhap_('Tên chỉ gồm chữ và số, tối đa 30 ký tự.');
  }
  var ds = docSale_();
  for (var i = 0; i < ds.length; i++) {
    if (ds[i].ten.toLowerCase() !== ten.toLowerCase()) continue;
    if (ds[i].trangThai === 'Còn') return { maSale: ds[i].ma };  // đã có trong sổ thì dùng lại
    // Cột "Lần chăm đã ghi" đếm theo TÊN, nên trùng tên sẽ đếm lẫn.
    throw new LoiNhap_('Tên này trùng một sale đã nghỉ. Thêm họ của bạn, ví dụ "' + ten + ' Nguyễn".');
  }
  var so = ds.reduce(function (max, s) {
    var m = /^S(\d+)$/.exec(s.ma);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 0) + 1;
  var ma = 'S' + (so < 10 ? '0' + so : so);

  var tab = tab_(TAB.sale);
  var moi = dongTrongKeTiep_(tab, 1);
  tab.getRange(moi, 1, 1, 3).setValues([[ma, ten, 'Còn']]);
  // D:F là công thức: chép từ dòng ngay trên xuống, không gõ lại (khỏi lo dấu ; hay dấu ,).
  tab.getRange(moi - 1, 4, 1, 3)
    .copyTo(tab.getRange(moi, 4, 1, 3), SpreadsheetApp.CopyPasteType.PASTE_FORMULA, false);
  return { maSale: ma };
}

/* ===== Đọc sổ ===== */

function docSo_() {
  var khach = docTab_(TAB.khach, 17).map(function (r) {
    return {
      ma: String(r[0]), ten: String(r[1]), ngay: ngay_(r[2]), nguon: String(r[3]),
      maSale: String(r[4]).trim(), loai: String(r[6]), nganSach: r[7], canVay: String(r[8]),
      buoc: String(r[9]).trim(), ngayBuoc: ngay_(r[10]), im: r[11], canNha: String(r[14]), vayDuoc: r[15]
    };
  });
  var cham = docTab_(TAB.cham, 8, 1).map(function (r) {
    return {
      ngay: ngay_(r[0]), maKhach: String(r[1]), nguoiGhi: String(r[3]), lienLac: String(r[4]),
      ketQua: String(r[5]), lenBuoc: String(r[6]), ghiChu: String(r[7])
    };
  });
  return {
    homNay: homNay_(), nguongIm: nguongIm_(),
    khach: khach, lanCham: cham, sale: docSale_()
  };
}

function docSale_() {
  return docTab_(TAB.sale, 3).map(function (r) {
    return { ma: String(r[0]).trim(), ten: String(r[1]).trim(), trangThai: String(r[2]).trim() };
  });
}

/** Đọc các dòng có dữ liệu. cotKhoa: cột (đếm từ 0) phải có chữ thì mới tính là một dòng. */
function docTab_(ten, soCot, cotKhoa) {
  var tab = tab_(ten);
  return tab.getRange(2, 1, tab.getMaxRows() - 1, soCot).getValues()
    .filter(function (r) { return r[cotKhoa || 0] !== ''; });
}

function nguongIm_() {
  var tab = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB.tongQuan);
  var n = tab ? Number(tab.getRange('B4').getValue()) : 0;
  return n > 0 ? n : 14;
}

/* ===== Đồ nghề nhỏ ===== */

function tab_(ten) {
  var tab = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ten);
  if (!tab) throw new LoiNhap_('Không thấy tab "' + ten + '" trong Sheet.');
  return tab;
}

function timSale_(ma) {
  var ds = docSale_().filter(function (s) { return s.ma === String(ma); });
  if (!ds.length) throw new LoiNhap_('Không thấy sale này trong sổ.');
  return ds[0];
}

function timDong_(tab, ma) {
  var cot = tab.getRange(2, 1, tab.getMaxRows() - 1, 1).getValues();
  for (var i = 0; i < cot.length; i++) {
    if (ma && String(cot[i][0]) === String(ma)) return i + 2;
  }
  throw new LoiNhap_('Không thấy khách này trong sổ.');
}

/**
 * Dòng ngay dưới dòng cuối có chữ ở cột đã chọn.
 * Không dùng getLastRow(): các cột ARRAYFORMULA có thể làm nó trả về cuối bảng.
 */
function dongTrongKeTiep_(tab, cot) {
  var v = tab.getRange(1, cot, tab.getMaxRows(), 1).getValues();
  var i = v.length;
  while (i > 1 && v[i - 1][0] === '') i--;
  if (i >= tab.getMaxRows()) tab.insertRowAfter(i);
  return i + 1;
}

function homNay_() {
  return Utilities.formatDate(new Date(), MUI_GIO, 'yyyy-MM-dd');
}

/** Ghi số ngày của Google Sheet: là ngày thật, và không lệch vì múi giờ của máy chủ. */
function ghiNgayHomNay_(o) {
  var p = homNay_().split('-').map(Number);
  var so = Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(1899, 11, 30)) / 86400000);
  o.setNumberFormat('dd/MM/yyyy').setValue(so);
}

function ngay_(v) {
  if (!(v instanceof Date)) return '';
  return Utilities.formatDate(v, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
}

/** Chữ người dùng gõ: dấu ' ở đầu để Sheet luôn hiểu là chữ, không chạy như công thức. */
function chu_(v, dai) {
  var s = String(v || '').replace(/\s+/g, ' ').trim().slice(0, dai);
  return s ? "'" + s : '';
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
