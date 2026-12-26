/* How the book works, and the welcome sheet */
function helpSheet() {
  var st = [
    ['Khách vào sổ', 'Sổ tự thêm khách mới.'],
    ['Bạn gọi, rồi ghi', 'Bấm nút vàng.'],
    ['Sổ nhắc việc', 'Hôm nay gọi ai, làm gì.'],
    ['Khách ở lại công ty', 'Bạn nghỉ, người sau chăm tiếp.'],
  ];
  var o =
    '<div class="sheet-bg" data-act="closebg"><div class="sheet" role="dialog" aria-label="Sổ này hoạt động thế nào"><div class="grab"></div><b style="font-size:18px">Sổ này hoạt động thế nào</b>';
  st.forEach(function (x, i) {
    o +=
      '<div class="card row" style="padding:12px 14px;align-items:flex-start"><div style="flex:0 0 30px;height:30px;border-radius:50%;background:#C9A54A;display:flex;align-items:center;justify-content:center;font-weight:800">' +
      (i + 1) +
      '</div><div><b>' +
      x[0] +
      '</b><div style="font-size:14px;line-height:1.5;color:#2C3A5E;margin-top:2px">' +
      x[1] +
      '</div></div></div>';
  });
  o +=
    '<div class="sub">Sổ chỉ lưu khi khách đồng ý.</div><button class="btn y" data-act="tour">Chỉ tôi cách dùng</button><button class="btn w" data-act="close">Đã hiểu</button></div></div>';
  return o;
}

function welcomeSheet() {
  var b = [
    ['Hôm nay gọi ai?', 'Sổ xếp sẵn. Bạn chỉ cần gọi.'],
    ['Gọi xong, ghi lại', 'Bấm nút vàng. Sổ ghi tên bạn.'],
    ['Khách ký, có hoa hồng', 'Sổ tính giúp bạn.'],
  ];
  var o =
    '<div class="sheet-bg"><div class="sheet" role="dialog" aria-label="Chào bạn" style="gap:14px"><div class="grab"></div><div style="text-align:center"><div style="width:64px;height:64px;border-radius:18px;background:#C9A54A;margin:0 auto 10px;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:800">S</div><b style="font-size:22px">Sổ khách</b><div class="sub" style="margin-top:4px">Sổ giúp bạn chăm khách</div></div>';
  b.forEach(function (x) {
    o +=
      '<div class="card row" style="padding:12px 14px;align-items:flex-start"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0f766e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:0 0 22px;margin-top:2px"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><div><b>' +
      x[0] +
      '</b><div style="font-size:14px;line-height:1.5;color:#2C3A5E">' +
      x[1] +
      '</div></div></div>';
  });
  o +=
    '<div class="sub" style="text-align:center">Nhớ 1 việc: <b>gọi xong, bấm nút vàng.</b></div><button class="btn y" data-act="tour">Chỉ tôi cách dùng (1 phút)</button><button class="btn w" data-act="go">Tôi tự xem</button></div></div>';
  return o;
}
export { helpSheet, welcomeSheet };
