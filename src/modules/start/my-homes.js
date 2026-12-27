/* The homes somebody new saved or asked about. Kept on this phone only: nobody has an account yet. */
const NAME = 'my-homes';
const MOST = 20;

/** [{ id, time, isSent }], newest first. Anything unreadable counts as nothing. */
export function readMyHomes() {
  try {
    const saved = JSON.parse(localStorage.getItem(NAME));
    if (!Array.isArray(saved)) return [];
    const isTime = (time) => typeof time === 'string' && /^(\d{4}-\d\d-\d\dT\d\d:\d\d|other)$/.test(time);
    return saved
      .filter((home) => typeof home?.id === 'string')
      .map(({ id, time, isSent }) => ({ id, time: isTime(time) ? time : '', isSent: isSent === true }));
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
