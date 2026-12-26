import { CTY } from '../frame.js';

document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('[data-anh]');
  if (!a) return;
  var b = a.closest('[data-boanh]');
  var g = b.querySelector('[data-anhlon]');
  g.dataset.i = a.dataset.anh;
  g.innerHTML = CTY.anhNha(CTY.canNha(b.dataset.boanh), +a.dataset.anh);
  b.querySelector('[data-dem]').textContent = +a.dataset.anh + 1 + '/' + b.querySelectorAll('[data-anh]').length;
});

document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('[data-anhlon]');
  if (!a) return;
  var b = a.closest('[data-boanh]'),
    n = b.querySelectorAll('[data-anh]').length;
  b.querySelectorAll('[data-anh]')[(+a.dataset.i + 1) % n].click();
});
