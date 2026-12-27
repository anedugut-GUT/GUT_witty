/* Reads the screen out loud, for tired eyes. The voice is the one of the phone, so nothing is sent anywhere.
   Without a Vietnamese voice the button stays away: another voice would read Vietnamese as nonsense. */
const canSpeak = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
// Some browsers offer voices that are spoken by a server. Those would send the screen away, so they are left out.
const vietnameseVoice = () =>
  speechSynthesis.getVoices().find(({ lang, localService }) => localService && /^vi\b/i.test(lang.replace('_', '-')));
export const hasVoice = () => canSpeak && Boolean(vietnameseVoice());

/** Turns signs into words: "9:30, 03/01" becomes "9 giờ 30, ngày 3 tháng 1". */
export const speakable = (text) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/(\d+) ?m²/g, '$1 mét vuông')
    .replace(/\bm²/g, 'mét vuông')
    .replace(/\b(\d{1,2}):00\b/g, '$1 giờ')
    .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, hour, minute) => `${+hour} giờ ${+minute}`)
    .replace(/(?:ngày )?\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/gi, (_, day, month, year) => `ngày ${+day} tháng ${+month} năm ${year}`)
    .replace(/(?:ngày )?\b(\d{1,2})\/(\d{1,2})\b/gi, (_, day, month) => `ngày ${+day} tháng ${+month}`)
    .replace(/(\d)%/g, '$1 phần trăm')
    .replace(/ [·|] /g, ', ')
    .replace(/(tháng \d+) (?=\d)/g, '$1, ')
    .trim();

/** The words on the screen from top to bottom, without pictures, buttons to press and hidden parts. */
export function readScreen(content) {
  const pieces = [];
  for (const part of content.querySelectorAll(
    'h2, h3, p, dt, dd, .status, .facts > div > span, .expandable > button b, .expandable > button .soft, label',
  )) {
    if (part.closest('[hidden], [aria-hidden="true"], .updated, figure, .sure') || part.parentElement.closest('p, dt, dd, .status'))
      continue;
    const text = speakable(part.innerText || '');
    if (text && pieces.at(-1) !== text) pieces.push(text);
  }
  return pieces;
}

let isReading = false;
let whenDone = () => {};

export const isReadingNow = () => isReading;
export function stopReading() {
  if (!canSpeak) return;
  isReading = false;
  speechSynthesis.cancel();
}

/** onEnd is called when the last word was read or the reading was stopped by the phone. */
export function startReading(pieces, onEnd) {
  stopReading();
  whenDone = onEnd;
  isReading = true;
  const voice = vietnameseVoice();
  // One short piece after another: some phones fall silent in the middle of a long text.
  pieces.forEach((piece, index) => {
    const words = new SpeechSynthesisUtterance(piece);
    Object.assign(words, { voice, lang: 'vi-VN', rate: 0.92 });
    const finish = () => {
      if (!isReading) return;
      isReading = false;
      whenDone();
    };
    words.onerror = ({ error }) => error !== 'canceled' && error !== 'interrupted' && finish();
    if (index === pieces.length - 1) words.onend = finish;
    speechSynthesis.speak(words);
  });
}
