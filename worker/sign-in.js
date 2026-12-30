/* Signing in with Google, between the page and the server of the book. The server decides who gets in. This only keeps two cookies
   that no script on the page can read:
   - the session the server gave out. It goes back to the server in a header, for addresses under /staff only;
   - a random challenge. The page gets its SHA-256, and Google writes that into the proof. So a proof that was copied
     from another browser, or made for one, is refused by the server. */
const SESSION = '__Host-session';
const CHALLENGE = '__Host-challenge';
const SESSION_HEADER = 'x-session-auth'; // Cloudflare hides headers with "auth" in their name in its logs

const readCookie = (request, name) =>
  (request.headers.get('cookie') ?? '')
    .split('; ')
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1) ?? '';

// Strict: the browser never sends these along with anything another website starts.
const cookie = (name, value, seconds) =>
  `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict${seconds === undefined ? '' : `; Max-Age=${seconds}`}`;

const toText = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/[+/=]/g, (letter) => ({ '+': '-', '/': '_', '=': '' })[letter]);

async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function answerWith(body, status, cookies = []) {
  const headers = new Headers({ 'cache-control': 'no-store' });
  for (const line of cookies) headers.append('set-cookie', line);
  return Response.json(body, { status, headers });
}

/** What proves who is asking, for the server of the book: the session from the cookie, never one that the page wrote itself. */
function passOnHeaders(request) {
  const headers = new Headers(request.headers);
  const session = readCookie(request, SESSION);
  for (const name of ['cookie', SESSION_HEADER]) headers.delete(name);
  if (session) headers.set(SESSION_HEADER, session);
  return headers;
}

export const withSession = (request, url) => new Request(new Request(url, request), { headers: passOnHeaders(request) });

function ask(request, env, path, method, body) {
  const headers = passOnHeaders(request);
  headers.delete('content-length');
  return env.BOOK.fetch(new Request(new URL(path, request.url), { method, headers, body: body && JSON.stringify(body) }));
}

/** Before the button is shown: which Client ID, and the nonce for the proof. An empty clientId means: no sign-in with Google. */
async function prepare(request, env) {
  const answer = await ask(request, env, '/sign-in', 'GET');
  const { ok, clientId, error } = await answer.json();
  if (!ok || !clientId) return answerWith({ ok, clientId: '', error }, answer.status);
  // A second tab keeps the challenge of the first one, or the button in the first tab would stop working.
  const saved = readCookie(request, CHALLENGE);
  const challenge = /^[\w-]{43}$/.test(saved) ? saved : toText(crypto.getRandomValues(new Uint8Array(32)));
  return answerWith({ ok, clientId, nonce: await sha256(challenge) }, 200, [cookie(CHALLENGE, challenge)]);
}

async function signIn(request, env) {
  const { proof } = await request.json().catch(() => ({}));
  const answer = await ask(request, env, '/sign-in', 'POST', { proof, challenge: readCookie(request, CHALLENGE) });
  const { session, expiresAt, ...rest } = await answer.json();
  if (!rest.ok) return answerWith(rest, answer.status);
  const seconds = Math.floor((Date.parse(expiresAt) - Date.now()) / 1000);
  return answerWith(rest, 200, [cookie(SESSION, session, seconds), cookie(CHALLENGE, '', 0)]);
}

/** isGoogle false: this person came in through Cloudflare Access, and the page has to sign out there. */
async function signOut(request, env) {
  const isGoogle = Boolean(readCookie(request, SESSION));
  // Even when the server does not answer, this browser forgets the session. Nobody else ever had it.
  if (isGoogle) await ask(request, env, '/sign-out', 'POST').catch((error) => console.error(error));
  return answerWith({ ok: true, isGoogle }, 200, [cookie(SESSION, '', 0), cookie(CHALLENGE, '', 0)]);
}

const STEPS = { '/sign-in/prepare': prepare, '/sign-in': signIn, '/sign-out': signOut };

/** The answer for an address of the sign-in, or nothing. Only for POST: worker/index.js already checked where the request comes from. */
export const answerSignIn = (path, request, env) =>
  request.method === 'POST' && Object.hasOwn(STEPS, path) ? STEPS[path](request, env) : undefined;
