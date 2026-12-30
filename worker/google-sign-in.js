/* Who may pass to the book: somebody whose Google sign-in is genuine and not older than an hour.
   Google signs the proof. It stays in a cookie that no script on the page can read. */
const KEYS = 'https://www.googleapis.com/oauth2/v3/certs';
const COOKIE = '__Host-google';

const bytesOf = (text) => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (letter) => letter.charCodeAt(0));
const readPart = (text) => JSON.parse(new TextDecoder().decode(bytesOf(text)));

/** Returns { email, expiresAt }, or null when anything about the proof is wrong. */
export async function checkProof(proof, clientId) {
  try {
    const [head, body, signature, ...rest] = proof.split('.');
    const { alg, kid } = readPart(head);
    const claims = readPart(body);
    if (rest.length || alg !== 'RS256' || claims.aud !== clientId || claims.email_verified !== true || !claims.email) return null;
    if (!['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss) || !(claims.exp * 1000 > Date.now())) return null;
    // Google changes its keys now and then, and says in the answer how long they may be kept.
    const { keys } = await (await fetch(KEYS, { cf: { cacheEverything: true } })).json();
    const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const googleKey = keys.find((key) => key.kid === kid);
    if (!googleKey) return null;
    const key = await crypto.subtle.importKey('jwk', googleKey, algorithm, false, ['verify']);
    const isGenuine = await crypto.subtle.verify(algorithm, key, bytesOf(signature), new TextEncoder().encode(`${head}.${body}`));
    return isGenuine ? { email: claims.email, expiresAt: claims.exp * 1000 } : null;
  } catch {
    return null;
  }
}

const cookie = (value, seconds) => `${COOKIE}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;

export function readCookie(request) {
  const parts = (request.headers.get('cookie') ?? '').split('; ');
  return parts.find((part) => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? '';
}

export async function signIn(request, clientId) {
  const { proof } = await request.json().catch(() => ({}));
  const person = await checkProof(String(proof ?? ''), clientId);
  if (!person) return Response.json({ ok: false, error: 'Google chưa xác nhận được. Bấm đăng nhập lại nhé.' }, { status: 401 });
  // The only list of who came in: the log of this worker at Cloudflare.
  console.log(JSON.stringify({ event: 'signed in with Google', email: person.email }));
  const seconds = Math.floor((person.expiresAt - Date.now()) / 1000);
  return Response.json({ ok: true }, { headers: { 'set-cookie': cookie(proof, seconds), 'cache-control': 'no-store' } });
}

export const signOut = () => Response.json({ ok: true }, { headers: { 'set-cookie': cookie('', 0) } });
