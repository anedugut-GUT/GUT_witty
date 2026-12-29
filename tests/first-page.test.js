import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('the first page offers the owner and the agent, keeps the customer role hidden, and the page for customers offers none', () => {
  const first = readFileSync('index.html', 'utf8');
  for (const role of ['owner', 'sale', 'customer']) expect(first).toContain(`data-role="${role}"`);
  // The company owner put the customer screens for later, so the role waits hidden.
  expect(first).toMatch(/data-role="customer"[^>]*hidden/);
  expect(first).not.toMatch(/data-role="(owner|sale)"[^>]*hidden/);
  expect(readFileSync('start.html', 'utf8')).not.toContain('data-role');
});
