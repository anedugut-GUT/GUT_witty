import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import worker from '../worker/index.js';

const headers = readFileSync('public/_headers', 'utf8');
const rulesOf = (page) => headers.split(/\n(?=\/)/).find((part) => part.startsWith(`${page}\n`)) ?? '';

test('the first page and both work screens run only our own code, and stand in nobody else’s page', () => {
  for (const page of ['/', '/owner*', '/sale*']) {
    expect(rulesOf(page), page).toContain("script-src 'self'");
    expect(rulesOf(page), page).not.toContain('unsafe');
    expect(rulesOf(page), page).toContain("frame-ancestors 'self'");
  }
  // The agent speaks to write down a talk, and marks where a home is.
  expect(rulesOf('/sale*')).toContain('microphone=(self), geolocation=(self)');
});

test('the one short script inside the first page is the one the headers allow', () => {
  const script = /<script>([\s\S]*?)<\/script>/.exec(readFileSync('index.html', 'utf8'))[1];
  expect(rulesOf('/')).toContain(`'sha256-${createHash('sha256').update(script).digest('base64')}'`);
});

test('the browser keeps no copy of the book, but may keep photos', async () => {
  const env = {
    GOOGLE_CLIENT_ID: '',
    BOOK: { fetch: async () => Response.json({ ok: true }, { headers: { 'cache-control': 'max-age=60' } }) },
  };
  const kept = async (path) => (await worker.fetch(new Request(`https://site.example/staff${path}`), env)).headers.get('cache-control');
  expect(await kept('/book')).toBe('no-store');
  expect(await kept('/photos/0a1b2c3d-0000-4000-8000-000000000000')).toBe('max-age=60');
});
