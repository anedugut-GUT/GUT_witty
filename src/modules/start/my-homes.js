/* The homes somebody new saved or asked about. Kept on this phone only: nobody has an account yet. */
const NAME = 'my-homes';
const MOST = 20;

/** [{ id, time, isSent }], newest first. Anything unreadable counts as nothing. */
export function readMyHomes() {
  try {
    const saved = JSON.parse(localStorage.getItem(NAME));
    return Array.isArray(saved) ? saved.filter((home) => typeof home?.id === 'string') : [];
  } catch {
    return [];
  }
}
function write(homes) {
  try {
    localStorage.setItem(NAME, JSON.stringify(homes.slice(0, MOST)));
  } catch {
    // A private window keeps nothing.
  }
}
export const isMine = (id) => readMyHomes().some((home) => home.id === id);
/** Saves the home, or takes it off again. A home somebody asked about stays. */
export function toggleMyHome(id) {
  const homes = readMyHomes();
  const known = homes.find((home) => home.id === id);
  if (known?.isSent) return;
  write(known ? homes.filter((home) => home !== known) : [{ id, time: '', isSent: false }, ...homes]);
}
export const rememberSent = (id, time) => write([{ id, time, isSent: true }, ...readMyHomes().filter((home) => home.id !== id)]);
