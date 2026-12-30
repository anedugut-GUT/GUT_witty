/* Runs in front of the website, only for addresses under /staff. Everything else is a plain file.
   This passes the request on to the server of the book, together with what proves who is asking: the session of somebody who signed in
   with Google (sign-in.js), or the token of Cloudflare Access. The server checks it, so nothing here decides who may see what. */
import { answerSignIn, withSession } from './sign-in.js';

const STAFF = '/staff';
const PASSED_ON =
  /^\/(book|people|departures|photos|photos\/remove|photos\/[0-9a-f-]{36}|links|links\/lock|calls|customer-requests|customers\/delete|customers\/words|agent-checks|copies|copies\/restore)$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Access lets a signed-in person through to here. All that is left is to open the website. With Google the first page asks.
    if (url.pathname === `${STAFF}/sign-in` && request.method === 'GET')
      return new Response(null, { status: 302, headers: { location: '/' } });
    if (!url.pathname.startsWith(`${STAFF}/`)) return env.ASSETS.fetch(request);
    // Another website must not be able to save with this person's sign-in.
    if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) {
      return Response.json({ ok: false, error: 'Yêu cầu không đến từ trang này.' }, { status: 403 });
    }
    const path = url.pathname.slice(STAFF.length);
    const signInAnswer = answerSignIn(path, request, env);
    if (signInAnswer) return signInAnswer;
    if (!PASSED_ON.test(path)) return Response.json({ ok: false, error: 'Không có trang này.' }, { status: 404 });
    url.pathname = path;
    const answer = await env.BOOK.fetch(withSession(request, url));
    if (path.startsWith('/photos/')) return answer;
    // The book holds names and phone numbers. The browser must not keep a copy of it on the phone.
    const unsaved = new Response(answer.body, answer);
    unsaved.headers.set('cache-control', 'no-store');
    return unsaved;
  },
};
