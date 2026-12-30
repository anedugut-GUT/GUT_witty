/* Runs in front of the website, only for addresses under /staff. Everything else is a plain file.
   Cloudflare Access guards /staff and sends a code to the email. This passes the request on to the server of the book,
   together with the token that proves the email. The server checks that token again, so nothing here decides who may see what.
   Once there is a Google Client ID, nobody gets past here without a genuine Google sign-in. */
import { GOOGLE_CLIENT_ID } from '../src/shared/google-client.js';
import { checkProof, readCookie, signIn, signOut } from './google-sign-in.js';

const STAFF = '/staff';
const PASSED_ON = /^\/(book|people|departures|photos|photos\/remove|photos\/[0-9a-f-]{36}|links|links\/lock)$/;

export default {
  async fetch(request, env) {
    const clientId = env.GOOGLE_CLIENT_ID ?? GOOGLE_CLIENT_ID;
    const url = new URL(request.url);
    // Access lets a signed-in person through to here. All that is left is to open the website.
    if (url.pathname === `${STAFF}/sign-in`) return new Response(null, { status: 302, headers: { location: '/' } });
    if (!url.pathname.startsWith(`${STAFF}/`)) return env.ASSETS.fetch(request);
    // Another website must not be able to save with this person's sign-in.
    if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) {
      return Response.json({ ok: false, error: 'Yêu cầu không đến từ trang này.' }, { status: 403 });
    }
    const path = url.pathname.slice(STAFF.length);
    if (clientId && request.method === 'POST' && path === '/google') return signIn(request, clientId);
    if (clientId && request.method === 'POST' && path === '/google/leave') return signOut();
    if (!PASSED_ON.test(path)) return Response.json({ ok: false, error: 'Không có trang này.' }, { status: 404 });
    if (clientId && !(await checkProof(readCookie(request), clientId)))
      return Response.json({ ok: false, signIn: 'needed', error: 'Đăng nhập để chọn vai trò.' }, { status: 401 });
    url.pathname = path;
    const answer = await env.BOOK.fetch(new Request(url, request));
    if (path.startsWith('/photos/')) return answer;
    // The book holds names and phone numbers. The browser must not keep a copy of it on the phone.
    const unsaved = new Response(answer.body, answer);
    unsaved.headers.set('cache-control', 'no-store');
    return unsaved;
  },
};
