import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

let check, options, resets, scripts;
beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  resets = 0;
  scripts = [];
  vi.stubGlobal('document', { createElement: () => ({}), head: { append: (script) => scripts.push(script) } });
  vi.stubGlobal('window', {
    turnstile: {
      render: (_place, given) => {
        options = given;
        return 'widget-1';
      },
      reset: () => resets++,
    },
  });
  check = await import('../src/modules/start/robot-check.js');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('without a key nothing is loaded and a number goes out as before', async () => {
  check.startRobotCheck('', {});
  expect(scripts).toEqual([]);
  expect(await check.takeProof()).toBe('');
  check.renewProof();
});

test('a press that comes before the proof waits for it, and every try gets a new one', async () => {
  check.startRobotCheck('site-key', {});
  check.startRobotCheck('site-key', {});
  expect(scripts).toHaveLength(1);
  const waiting = check.takeProof();
  scripts[0].onload();
  expect(options.sitekey).toBe('site-key');
  options.callback('proof-1');
  expect(await waiting).toBe('proof-1');
  check.renewProof();
  expect(resets).toBe(1);
  const next = check.takeProof();
  options.callback('proof-2');
  expect(await next).toBe('proof-2');
});

test('when Cloudflare does not answer the button does not hang', async () => {
  check.startRobotCheck('site-key', {});
  const waiting = check.takeProof();
  await vi.advanceTimersByTimeAsync(8000);
  expect(await waiting).toBe('');
  check.renewProof(); // the script never came
  expect(resets).toBe(0);
});

test('only the page with the form may load the check, and no other page of ours', () => {
  const rules = readFileSync('public/_headers', 'utf8').split(/\n(?=\/)/);
  const allowed = rules.filter((rule) => rule.includes('challenges.cloudflare.com')).map((rule) => rule.split('\n')[0].trim());
  expect(allowed).toEqual(['/start*']);
});
