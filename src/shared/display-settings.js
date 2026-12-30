/* How this person likes to read: text size, light or dark. Kept on their own device, never in the book. */
export const TEXT_SIZES = { small: ['Nhỏ', 0.9], medium: ['Vừa', 1], large: ['To', 1.15], largest: ['Rất to', 1.3] };
export const THEMES = { light: 'Sáng', dark: 'Tối' };

const settings = { textSize: 'medium', theme: 'light' };

/* A browser that blocks storage still gets the choice, only until the page closes. */
function readSaved(name, choices) {
  try {
    const saved = localStorage.getItem(name);
    if (Object.hasOwn(choices, saved)) settings[name] = saved;
  } catch (_) {}
}

let hasDark = true;
function applySettings() {
  const root = document.documentElement;
  root.dataset.theme = hasDark ? settings.theme : 'light';
  root.style.setProperty('--text-zoom', TEXT_SIZES[settings.textSize][1]);
}

/** hasDarkLook: false on a screen that has only light colours. */
export function startDisplaySettings({ hasDarkLook = true } = {}) {
  hasDark = hasDarkLook;
  readSaved('textSize', TEXT_SIZES);
  readSaved('theme', THEMES);
  applySettings();
}

export function changeSetting(name, value) {
  settings[name] = value;
  try {
    localStorage.setItem(name, value);
  } catch (_) {}
  applySettings();
}

export const currentSetting = (name) => settings[name];
