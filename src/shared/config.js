// Where the shared book is saved. `pnpm dev` leaves it empty: the page then uses sample data and saves nothing,
// so trying things on your own machine never touches the book the customer is looking at.
const LIVE = 'https://so-khach-chung-api.hoangkim02-nlt.workers.dev';

// Live, the website asks its own address. worker/index.js passes it on together with the sign-in.
export const API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? '' : '/staff');
export const needsSignIn = API.startsWith('/');
export const BOOK_URL = API && `${API}/book`;
// A customer has no sign-in, only the code of a link, so this goes straight to the server.
export const CUSTOMER_API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? '' : LIVE);
export const FEEDBACK_PAGE = `${API.startsWith('http') ? API : LIVE}/gop-y`;
