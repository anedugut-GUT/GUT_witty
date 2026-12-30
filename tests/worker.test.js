import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import worker from '../worker/index.js';

const SITE = 'https://site.example';
const asked = [];
const env = {
  GOOGLE_CLIENT_ID: '', // these tests are about what is passed on; google-sign-in.test.js is about who may pass
  ASSETS: { fetch: async (request) => new Response(`file ${new URL(request.url).pathname}`) },
  BOOK: { fetch: async (request) => asked.push(request) && Response.json({ ok: true }) },
};
const call = (path, options) => worker.fetch(new Request(SITE + path, options), env);

test('a book request is passed on without /staff and keeps the proof of who is asking', async () => {
  await call('/staff/book', { headers: { 'cf-access-jwt-assertion': 'proof' } });
  expect(new URL(asked.at(-1).url).pathname).toBe('/book');
  expect(asked.at(-1).headers.get('cf-access-jwt-assertion')).toBe('proof');
});

test('saving works from this website only', async () => {
  const before = asked.length;
  const save = (headers) => call('/staff/book', { method: 'POST', body: '{"rows":[]}', headers });
  expect((await save({ origin: 'https://another.example' })).status).toBe(403);
  expect((await save({})).status).toBe(403);
  expect(asked.length).toBe(before);
  expect((await save({ origin: SITE })).status).toBe(200);
  expect(await asked.at(-1).text()).toBe('{"rows":[]}');
});

test('photos and an agent who leaves are passed on too', async () => {
  const id = '0a1b2c3d-0000-4000-8000-000000000000';
  for (const path of ['/photos', '/photos/remove', '/departures', `/photos/${id}`]) {
    await call(`/staff${path}?size=small`);
    expect(new URL(asked.at(-1).url).pathname).toBe(path);
    expect(new URL(asked.at(-1).url).search).toBe('?size=small');
  }
});

test('asking for a number to dial and for a customer is passed on', async () => {
  for (const path of ['/calls', '/customer-requests']) {
    expect((await call(`/staff${path}`, { method: 'POST', body: '{}', headers: { origin: SITE } })).status).toBe(200);
    expect(new URL(asked.at(-1).url).pathname).toBe(path);
  }
});

test('nothing else can be reached', async () => {
  const before = asked.length;
  for (const path of [
    '/staff/api/team/reset',
    '/staff/',
    '/staff//book',
    '/staff/book/x',
    '/staff/photos/',
    '/staff/photos/remove/x',
    '/staff/so-v8',
    '/staff/%2e%2e/book',
  ])
    await call(path);
  expect(asked.length).toBe(before);
});

test('after signing in the first page opens, and other addresses are plain files', async () => {
  const signedIn = await call('/staff/sign-in');
  expect([signedIn.status, signedIn.headers.get('location')]).toEqual([302, '/']);
  expect(await (await call('/staffing')).text()).toBe('file /staffing');
});

test('every address our own screens ask for gets through to the server of the book', async () => {
  const asked = [...readFileSync('src/modules/shell/sync.js', 'utf8').matchAll(/\$\{API\}(\/[a-z/-]+[a-z])`/g)].map(([, path]) => path);
  expect(asked.length).toBeGreaterThan(8);
  const env = { BOOK: { fetch: async () => Response.json({ ok: true }) } };
  for (const path of asked) expect((await worker.fetch(new Request(`https://site.example/staff${path}`), env)).status, path).toBe(200);
});
