// Where the shared book is saved. `pnpm dev` leaves it empty: the page then uses sample data and saves nothing,
// so trying things on your own machine never touches the book the customer is looking at.
const LIVE = 'https://so-khach-chung-api.hoangkim02-nlt.workers.dev';

export const API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? '' : LIVE);
export const CAU_NOI = API && `${API}/so-v8`;
export const FEEDBACK_PAGE = `${API || LIVE}/gop-y`;
