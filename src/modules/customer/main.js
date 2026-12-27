/* The page of a customer. With a code after #link= it shows that customer's own part of the book.
   Without a code it stays the sample for testers, as before. */
import { fitPhone } from '../../shared/fit-phone.js';
import './customer.css';
import { readLinkCode } from './link.js';

const screens = readLinkCode() === null ? import('./sample.js') : import('./linked.js');
screens.catch(() => {
  document.getElementById('app').textContent = 'Chưa mở được. Kiểm tra mạng rồi mở lại trang này.';
});

/* The code is read once. Another link in the same tab starts over. */
addEventListener('hashchange', (event) => {
  if ([event.newURL, event.oldURL].some((address) => /#link=/i.test(address))) location.reload();
});

fitPhone();
