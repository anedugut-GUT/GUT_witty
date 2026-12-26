import { esc, fmt } from '../format.js';
import { C, KH, ME, STAGES, stageOf } from '../state.js';
import { luatHH } from '../../../shared/widgets/commission-rules.js';

function vHH() {
  var a = C.hoaHong(ME, C.dauThang(0)),
    t = a.reduce(function (x, y) {
      return x + y.tien;
    }, 0),
    sap = KH.filter(function (c) {
      return c.carer === ME && stageOf(c) < 5 && stageOf(c) >= 3 && c.gia;
    });
  var o =
    '<div class="hero" style="padding-bottom:18px"><div class="who">Hoa hồng tháng này</div><h1 style="font-size:34px">' +
    C.tien(t) +
    '</h1><p>Từ ' +
    a.length +
    ' căn đã ký · ' +
    C.hhNhan() +
    '</p></div>';
  o +=
    '<div id="canky" class="card" style="padding:6px 16px">' +
    (a
      .map(function (x, i) {
        return (
          '<div class="row" style="padding:12px 0;' +
          (i ? 'border-top:1px solid var(--line)' : '') +
          '"><div style="flex:1"><b>' +
          esc(x.c.name) +
          '</b><div class="sub">' +
          (x.c.can ? 'Căn ' + x.c.can + ' · ' : '') +
          C.giaCan(x.c) +
          ' · ký ' +
          fmt(x.d) +
          (x.phan < 1
            ? '<br>Chia 50/50 với ' +
              Object.keys(C.chia(x.c))
                .filter(function (n) {
                  return n !== ME;
                })
                .join(', ')
            : '') +
          '</div></div><b style="font-size:17px;white-space:nowrap">' +
          C.tien(x.tien) +
          '</b></div>'
        );
      })
      .join('') || '<div class="sub" style="padding:12px 0">Chưa có căn nào ký tháng này.</div>') +
    '</div>';
  if (sap.length)
    o +=
      '<div class="card" style="padding:12px 16px"><b>Nếu các khách này ký</b>' +
      sap
        .map(function (c) {
          return (
            '<div class="row" style="padding:8px 0;justify-content:space-between"><span>' +
            esc(c.name) +
            ' <span class="sub">· ' +
            STAGES[stageOf(c)] +
            '</span></span><b>' +
            C.tien(C.hhCan(c, ME)) +
            '</b></div>'
          );
        })
        .join('') +
      '</div>';
  return o + '<b style="font-size:18px;margin-top:6px">Luật hoa hồng</b>' + luatHH();
}
export { vHH };
