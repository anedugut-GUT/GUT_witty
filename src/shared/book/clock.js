/* ======= Dữ liệu mẫu (giả định) ======= */
/* Bản 8: hôm nay = ngày thật trên máy. Ngày mẫu gõ theo mốc 21/12/2026, sổ tự dời cả bộ để luôn khớp với hôm nay */
var TODAY = (function () {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  })(),
  DOI = Math.round((TODAY - new Date(2026, 11, 21)) / 864e5);

function D(d, m) {
  return new Date(2026, m - 1, d + DOI);
}

/* Ngày 1 của tháng này (lui = 0), tháng trước (lui = 1)... */
function dauThang(lui) {
  return new Date(TODAY.getFullYear(), TODAY.getMonth() - (lui || 0), 1);
}

var KYH = {
  ngay: ['Hôm nay', TODAY, 1],
  tuan: ['7 ngày qua', new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - 6), 1],
  thang: ['Tháng này', dauThang(0), 4],
};
export { D, KYH, TODAY, dauThang };
