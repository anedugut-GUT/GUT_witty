import { Buffer } from 'node:buffer';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import worker from '../worker/index.js';

const SITE = 'https://site.example';
const CLIENT = 'ours.apps.googleusercontent.com';
const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };
const asked = [];
const env = {
  GOOGLE_CLIENT_ID: CLIENT,
  ASSETS: { fetch: async () => new Response('file') },
  BOOK: { fetch: async (request) => asked.push(request) && Response.json({ ok: true, data: 'the book' }) },
};
let google, stranger;

const encode = (value) => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');
async function proofOf(changes = {}, keys = google) {
  const claims = {
    iss: 'https://accounts.google.com',
    aud: CLIENT,
    email: 'viewer@mail.example',
    email_verified: true,
    exp: Date.now() / 1000 + 3600,
    ...changes,
  };
  const text = `${encode({ alg: 'RS256', kid: 'one' })}.${encode(claims)}`;
  const signature = await crypto.subtle.sign(RSA.name, keys.privateKey, new TextEncoder().encode(text));
  return `${text}.${Buffer.from(signature).toString('base64url')}`;
}
const openBook = (proof) =>
  worker.fetch(new Request(`${SITE}/staff/book`, { headers: proof ? { cookie: `a=b; __Host-google=${proof}` } : {} }), env);
const send = (path, body, origin = SITE) =>
  worker.fetch(new Request(`${SITE}/staff${path}`, { method: 'POST', body: JSON.stringify(body), headers: { origin } }), env);

beforeAll(async () => {
  google = await crypto.subtle.generateKey(RSA, true, ['sign', 'verify']);
  stranger = await crypto.subtle.generateKey(RSA, true, ['sign', 'verify']);
  const key = { ...(await crypto.subtle.exportKey('jwk', google.publicKey)), kid: 'one' };
  vi.stubGlobal('fetch', async () => Response.json({ keys: [key] }));
  vi.spyOn(console, 'log').mockImplementation(() => {});
});
afterAll(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('without a Google sign-in the book is never asked for', async () => {
  const answer = await openBook();
  expect(answer.status).toBe(401);
  expect(await answer.json()).toMatchObject({ signIn: 'needed' });
  expect((await send('/book', { rows: [] })).status).toBe(401);
  expect(asked).toHaveLength(0);
});

test('the lock is on as the website is shipped, without any setting at Cloudflare', async () => {
  const { GOOGLE_CLIENT_ID, ...shipped } = env;
  expect(GOOGLE_CLIENT_ID).toBe(CLIENT);
  expect((await worker.fetch(new Request(`${SITE}/staff/book`), shipped)).status).toBe(401);
});

test('a genuine sign-in opens the book, and only its email is written down', async () => {
  const proof = await proofOf();
  const answer = await send('/google', { proof });
  expect(answer.status).toBe(200);
  expect(answer.headers.get('set-cookie')).toMatch(/^__Host-google=.+HttpOnly; Secure; SameSite=Lax$/);
  expect(console.log).toHaveBeenCalledWith('{"event":"signed in with Google","email":"viewer@mail.example"}');
  expect((await openBook(proof)).status).toBe(200);
});

test('a proof that is false, old, or meant for another website is refused', async () => {
  const genuine = await proofOf();
  const [head, , signature] = genuine.split('.');
  const body = encode({ iss: 'https://accounts.google.com', aud: CLIENT, email: 'boss@mail.example', email_verified: true, exp: 9e9 });
  const refused = [
    await proofOf({}, stranger),
    await proofOf({ exp: Date.now() / 1000 - 1 }),
    await proofOf({ exp: undefined }),
    await proofOf({ aud: 'other.apps.googleusercontent.com' }),
    await proofOf({ iss: 'https://other.example' }),
    await proofOf({ email_verified: false }),
    `${head}.${body}.${signature}`,
    `${encode({ alg: 'none', kid: 'one' })}.${body}.`,
    'nonsense',
  ];
  for (const proof of refused) {
    expect((await openBook(proof)).status).toBe(401);
    expect((await send('/google', { proof })).status).toBe(401);
  }
});

test('another website cannot sign somebody in, and leaving forgets the sign-in', async () => {
  expect((await send('/google', { proof: await proofOf() }, 'https://other.example')).status).toBe(403);
  expect((await send('/google/leave', {})).headers.get('set-cookie')).toContain('Max-Age=0');
});
