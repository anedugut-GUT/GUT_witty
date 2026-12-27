import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('the plain address shows customers the homes, and never the choice of roles', () => {
  const first = readFileSync('index.html', 'utf8');
  const [line, script] = /<script>(.*)<\/script>\n/.exec(first);
  expect(first.replace(line, '')).toBe(readFileSync('start.html', 'utf8'));
  // The page only runs the one line whose fingerprint is in the headers.
  expect(readFileSync('public/_headers', 'utf8')).toContain(createHash('sha256').update(script).digest('base64'));
  expect(first).not.toMatch(/data-role|\/team|owner\.html|sale\.html/);
  expect(readFileSync('team.html', 'utf8')).toContain('data-role="owner"');
});
