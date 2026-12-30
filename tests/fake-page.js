/* Just enough of a page for the agent's screen and for the part that saves, without a browser. */
import { vi } from 'vitest';

const makeElement = () => {
  const listeners = {};
  return {
    innerHTML: '',
    textContent: '',
    className: '',
    dataset: {},
    style: {},
    hidden: false,
    listeners,
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener: (name, listener) => (listeners[name] = listener),
    append() {},
    querySelector(selector) {
      return (this.parts ??= {})[selector] ?? null;
    },
    querySelectorAll: () => [],
  };
};

/** Sets up `document` and `window`. ids: elements that exist. The boxes for typing do not, so nothing is read back from them. */
export function fakePage(ids, parent = {}) {
  const elements = Object.fromEntries(ids.map((id) => [id, makeElement()]));
  const document = {
    ...makeElement(),
    hidden: false,
    body: makeElement(),
    activeElement: null,
    getElementById: (id) => elements[id] ?? null,
    createElement: () => ({ ...makeElement(), click: vi.fn() }),
  };
  vi.stubGlobal('document', document);
  vi.stubGlobal('window', { parent, addEventListener() {} });
  vi.stubGlobal('parent', parent);
  vi.stubGlobal('addEventListener', () => {});
  return elements;
}
