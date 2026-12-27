/* The page of a customer. With a code after #link= it shows that customer's own part of the book.
   Without a code it stays the sample for testers, as before. */
import './customer.css';
import { readLinkCode } from './link.js';

if (readLinkCode()) import('./linked.js');
else import('./sample.js');

/* The code is read once. Another link in the same tab starts over. */
addEventListener('hashchange', (event) => {
  if (/#link=/.test(event.newURL) || /#link=/.test(event.oldURL)) location.reload();
});
