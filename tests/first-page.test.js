import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('the first page offers the three roles, and the page for customers offers none', () => {
  const first = readFileSync('index.html', 'utf8');
  for (const role of ['owner', 'sale', 'customer']) expect(first).toContain(`data-role="${role}"`);
  expect(readFileSync('start.html', 'utf8')).not.toContain('data-role');
});
