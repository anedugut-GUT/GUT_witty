/* The page of a customer. The code after #link= opens that person's own part of the book.
   Without a code there is nothing to show, so the page for someone new opens instead. */
import './look.css';
import { readLinkCode } from './link.js';

if (readLinkCode() === null) location.replace('/start');
else
  import('./linked.js').catch(() => {
    document.getElementById('app').textContent = 'Chưa mở được. Kiểm tra mạng rồi mở lại trang này.';
  });

/* The code is read once. Another link in the same tab starts over. */
addEventListener('hashchange', (event) => {
  if ([event.newURL, event.oldURL].some((address) => /#link=/i.test(address))) location.reload();
});
