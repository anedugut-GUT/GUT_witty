import { beforeEach, expect, test, vi } from 'vitest';

const openPage = async (saved = {}) => {
  const root = { dataset: {}, style: { setProperty: vi.fn() } };
  vi.stubGlobal('document', { documentElement: root });
  vi.stubGlobal('localStorage', {
    getItem: (name) => saved[name] ?? null,
    setItem: (name, value) => (saved[name] = value),
  });
  vi.resetModules();
  const page = await import('../src/shared/display-settings.js');
  page.startDisplaySettings();
  return { ...page, root };
};

beforeEach(() => vi.unstubAllGlobals());

test('a new visitor gets the light screen and the medium text', async () => {
  const { root, currentSetting } = await openPage();
  expect(root.dataset.theme).toBe('light');
  expect(currentSetting('textSize')).toBe('medium');
});

test('a choice is still there on the next visit', async () => {
  const saved = {};
  const { changeSetting } = await openPage(saved);
  changeSetting('theme', 'dark');
  changeSetting('textSize', 'largest');
  const { root } = await openPage(saved);
  expect(root.dataset.theme).toBe('dark');
  expect(root.style.setProperty).toHaveBeenCalledWith('--text-zoom', 1.3);
});

test('a saved word that is not a choice is ignored', async () => {
  const { root } = await openPage({ theme: 'constructor', textSize: 'huge' });
  expect(root.dataset.theme).toBe('light');
  expect(root.style.setProperty).toHaveBeenCalledWith('--text-zoom', 1);
});
