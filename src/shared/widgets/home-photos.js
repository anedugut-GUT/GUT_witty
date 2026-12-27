import { sharedBook } from '../frame.js';

document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('[data-photo]');
  if (!a) return;
  var b = a.closest('[data-gallery]');
  var g = b.querySelector('[data-main-photo]');
  g.dataset.index = a.dataset.photo;
  var home = sharedBook.findHome(b.dataset.gallery);
  g.innerHTML = sharedBook.homePicture(home, +a.dataset.photo);
  b.querySelector('[data-photo-credit]').innerHTML = sharedBook.photoCredit(home, +a.dataset.photo);
  b.querySelector('[data-photo-count]').textContent = +a.dataset.photo + 1 + '/' + b.querySelectorAll('[data-photo]').length;
});

document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('[data-main-photo]');
  if (!a) return;
  var b = a.closest('[data-gallery]'),
    n = b.querySelectorAll('[data-photo]').length;
  b.querySelectorAll('[data-photo]')[(+a.dataset.index + 1) % n].click();
});
