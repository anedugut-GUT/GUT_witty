import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeEach, expect, test } from 'vitest';
import { browserToUse, findApp } from '../src/modules/shell/in-app-browser.js';
import { emailOf } from '../src/modules/shell/sign-in.js';
import worker from '../worker/index.js';

const SITE = 'https://site.example';
const CLIENT = 'ours.apps.googleusercontent.com';
const SESSION = 's'.repeat(43);
const sha256 = (text) => createHash('sha256').update(text).digest('hex');
let asked, answers;
const env = {
  ASSETS: { fetch: async () => new Response('file') },
  BOOK: {
    fetch: async (request) => {
      const url = new URL(request.url);
      asked.push({
        way: `${request.method} ${url.pathname}`,
        session: request.headers.get('x-session-auth'),
        cookie: request.headers.get('cookie'),
        address: request.headers.get('cf-connecting-ip'),
        body: request.method === 'POST' ? await request.text() : '',
      });
      return answers[`${request.method} ${url.pathname}`]();
    },
  },
};
beforeEach(() => {
  asked = [];
  answers = {
    'GET /sign-in': () => Response.json({ ok: true, clientId: CLIENT }),
    'POST /sign-in': () =>
      Response.json({
        ok: true,
        person: { email: 'sale@mail.example', name: 'Minh', role: 'sale' },
        session: SESSION,
        expiresAt: new Date(Date.now() + 12 * 36e5).toISOString(),
      }),
    'POST /sign-out': () => Response.json({ ok: true }),
    'GET /book': () => Response.json({ ok: true, data: 'the book' }),
    'POST /book': () => Response.json({ ok: true }),
  };
});
const call = (path, { method = 'GET', body, headers = {}, origin = SITE } = {}) =>
  worker.fetch(
    new Request(`${SITE}${path}`, {
      method,
      body: body && JSON.stringify(body),
      headers: { ...(method === 'POST' && { origin }), ...headers },
    }),
    env,
  );
const post = (path, body, more) => call(path, { method: 'POST', body, ...more });

test('before the button: the page gets a nonce, and the challenge behind it stays where no script can read it', async () => {
  const answer = await post('/staff/sign-in/prepare', {});
  const line = answer.headers.get('set-cookie');
  const [, challenge] = /^__Host-challenge=([\w-]{43}); Path=\/; HttpOnly; Secure; SameSite=Strict$/.exec(line);
  const text = await answer.text();
  expect(JSON.parse(text)).toEqual({ ok: true, clientId: CLIENT, nonce: sha256(challenge) });
  expect(text).not.toContain(challenge);
  // Another tab gets the same nonce, another browser never does.
  const again = await post('/staff/sign-in/prepare', {}, { headers: { cookie: `__Host-challenge=${challenge}` } });
  expect((await again.json()).nonce).toBe(sha256(challenge));
  expect((await (await post('/staff/sign-in/prepare', {})).json()).nonce).not.toBe(sha256(challenge));
});

test('signing in: the server judges the proof, and the session never reaches the page', async () => {
  const answer = await post(
    '/staff/sign-in',
    { proof: 'signed by Google' },
    { headers: { cookie: '__Host-challenge=the-challenge', 'cf-connecting-ip': '10.0.0.1' } },
  );
  expect(asked).toHaveLength(1);
  expect(JSON.parse(asked[0].body)).toEqual({ proof: 'signed by Google', challenge: 'the-challenge' });
  expect(asked[0].address).toBe('10.0.0.1'); // the server counts tries by this
  const [session, challenge] = answer.headers.getSetCookie();
  expect(session).toMatch(new RegExp(`^__Host-session=${SESSION}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43(200|199|198)$`));
  expect(challenge).toMatch(/^__Host-challenge=;.*Max-Age=0$/);
  expect(answer.headers.get('cache-control')).toBe('no-store');
  const text = await answer.text();
  expect(text).not.toContain(SESSION);
  expect(JSON.parse(text)).toEqual({ ok: true, person: { email: 'sale@mail.example', name: 'Minh', role: 'sale' } });
});

test('somebody the server refuses gets no cookie, and hears why', async () => {
  answers['POST /sign-in'] = () =>
    Response.json({ ok: false, signIn: 'unknown', email: 'x@mail.example', error: 'Chưa có.' }, { status: 403 });
  const answer = await post('/staff/sign-in', { proof: 'signed by Google' });
  expect([answer.status, answer.headers.get('set-cookie')]).toEqual([403, null]);
  expect(await answer.json()).toEqual({ ok: false, signIn: 'unknown', email: 'x@mail.example', error: 'Chưa có.' });
});

test('the session goes to the server for addresses under /staff only, and only from the cookie', async () => {
  const cookie = `a=b; __Host-session=${SESSION}`;
  await call('/staff/book', { headers: { cookie } });
  await post('/staff/book', { rows: [] }, { headers: { cookie } });
  expect(asked.map(({ session, cookie: passedOn }) => [session, passedOn])).toEqual([
    [SESSION, null],
    [SESSION, null],
  ]);
  expect(asked[1].body).toBe('{"rows":[]}');
  // A page cannot slip in a session of its own choice.
  await call('/staff/book', { headers: { 'x-session-auth': 'chosen by somebody else' } });
  expect(asked[2].session).toBe(null);
  expect(await (await call('/', { headers: { cookie } })).text()).toBe('file');
  expect(asked).toHaveLength(3);
});

test('another website can neither sign somebody in nor out', async () => {
  for (const path of ['/staff/sign-in/prepare', '/staff/sign-in', '/staff/sign-out'])
    expect((await post(path, { proof: 'x' }, { origin: 'https://other.example' })).status).toBe(403);
  for (const path of ['/staff/sign-in/prepare', '/staff/sign-out']) expect((await call(path)).status).toBe(404);
  expect(asked).toHaveLength(0);
});

test('signing out ends the session on the server and forgets it here, also when the server does not answer', async () => {
  const headers = { cookie: `__Host-session=${SESSION}` };
  const answer = await post('/staff/sign-out', {}, { headers });
  expect(asked[0]).toMatchObject({ way: 'POST /sign-out', session: SESSION });
  expect(answer.headers.getSetCookie()[0]).toMatch(/^__Host-session=;.*Max-Age=0$/);
  expect(await answer.json()).toEqual({ ok: true, isGoogle: true });
  answers['POST /sign-out'] = () => Promise.reject(new Error('gone'));
  expect((await post('/staff/sign-out', {}, { headers })).headers.getSetCookie()[0]).toMatch(/Max-Age=0$/);
  // Through Cloudflare Access: the page has to sign out there.
  expect(await (await post('/staff/sign-out', {})).json()).toEqual({ ok: true, isGoogle: false });
});

test('without a Client ID the page hears that there is no sign-in with Google, and gets no cookie', async () => {
  answers['GET /sign-in'] = () => Response.json({ ok: true, clientId: '' });
  const answer = await post('/staff/sign-in/prepare', {});
  expect([(await answer.json()).clientId, answer.headers.get('set-cookie')]).toEqual(['', null]);
});

test('the browsers inside Zalo and Facebook are recognised, real browsers are not taken for one', () => {
  const android =
    'Mozilla/5.0 (Linux; Android 14; SM-A155F Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0 Mobile Safari/537.36';
  const iPhone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
  expect(findApp(`${android} Zalo android/24100 ZaloTheme/light`)).toBe('Zalo');
  expect(findApp(`${iPhone} Mobile/22B83 Zalo iOS/605`)).toBe('Zalo');
  expect(findApp(`${android} [FB_IAB/FB4A;FBAV/490.0;]`)).toBe('Facebook');
  expect(findApp(`${iPhone} Mobile/22B83 [FBAN/FBIOS;FBAV/490.0]`)).toBe('Facebook');
  expect(findApp(`${android} [FB_IAB/Orca-Android;FBAV/490.0;]`)).toBe('Messenger');
  expect(findApp(android)).toBe('ứng dụng khác');
  expect(findApp(`${iPhone} Mobile/22B83`)).toBe('ứng dụng khác');
  for (const real of [
    `${iPhone} Version/18.1 Mobile/15E148 Safari/604.1`,
    `${iPhone} CriOS/130.0 Mobile/15E148 Safari/604.1`,
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  ])
    expect(findApp(real)).toBe('');
  expect(findApp(`${iPhone} Mobile/22B83`, true)).toBe('');
  expect([browserToUse(iPhone), browserToUse(android)]).toEqual(['Safari', 'Chrome']);
});

test('the email in a proof can be compared on screen, also one with accents around it', () => {
  const proof = (claims) => `head.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`;
  expect(emailOf(proof({ name: 'Nguyễn Thị Ổ', email: 'Sale@Mail.example' }))).toBe('sale@mail.example');
  expect([emailOf('nonsense'), emailOf(proof({}))]).toEqual(['', '']);
});

test('code of Google may run on the first page only, and no Client ID stands in this repo', () => {
  const rules = readFileSync('public/_headers', 'utf8').split(/\n(?=\/)/);
  const allowed = rules.filter((part) => part.includes('accounts.google.com')).map((part) => part.split('\n')[0]);
  expect(allowed).toEqual(['/']);
  for (const file of ['worker/index.js', 'worker/sign-in.js', 'src/modules/shell/sign-in.js', 'src/modules/shell/google-button.js'])
    expect(readFileSync(file, 'utf8')).not.toContain('.apps.googleusercontent.com');
});
