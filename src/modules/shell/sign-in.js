/* Signing in with Google: the first page, signing in again without losing what was typed, and signing out.
   The server decides who gets in and which screen they see. Nothing here is a lock. */
import { API } from '../../shared/config.js';
import { showGoogleButton } from './google-button.js';
import { findApp, showOtherBrowser } from './in-app-browser.js';

const REMEMBERED = 'signsInWithGoogle';
const OFFLINE = 'Không có mạng. Kiểm tra Wi-Fi hoặc 4G rồi thử lại.';

/* Only for the look of the page while it loads. */
export function isGoogleKnown() {
  try {
    return localStorage.getItem(REMEMBERED) === 'yes';
  } catch {
    return false;
  }
}
export function rememberGoogle(isOn) {
  document.body.classList.toggle('google', isOn);
  try {
    if (isOn) localStorage.setItem(REMEMBERED, 'yes');
    else localStorage.removeItem(REMEMBERED);
  } catch {}
}

async function post(path, body = {}) {
  const answer = await fetch(API + path, { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
  return answer.json();
}

/** The email inside a proof, only to compare it on screen. The server reads the proof for itself. */
export function emailOf(proof) {
  try {
    const bytes = Uint8Array.from(atob(proof.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')), (letter) => letter.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)).email.toLowerCase();
  } catch {
    return '';
  }
}

function addButton(place, text, onPress) {
  const button = Object.assign(document.createElement('button'), { className: 'sign-in-press', textContent: text, onclick: onPress });
  place.replaceChildren(button);
}

const refusal = (email, text) => {
  const name = Object.assign(document.createElement('b'), { textContent: email ?? '' });
  return email ? [name, text] : [text];
};

/** Puts the button of Google in `place`, or what to do instead. `onlyFor`: nobody else may sign in here.
    Returns false when this website has no sign-in with Google. */
async function offerGoogle({ place, message, greeting, onlyFor, onSignedIn, onRefused }) {
  const again = (text) => {
    message.textContent = text;
    addButton(place, 'Thử lại', () => offerGoogle({ place, message, greeting, onlyFor, onSignedIn, onRefused }));
    return true;
  };
  place.replaceChildren();
  message.textContent = 'Đang mở phần đăng nhập…';
  const ready = await post('/sign-in/prepare').catch(() => null);
  if (!ready) return again(OFFLINE);
  if (!ready.ok) return again(ready.error || 'Chưa mở được phần đăng nhập. Thử lại nhé.');
  if (!ready.clientId) {
    rememberGoogle(false);
    return false;
  }
  rememberGoogle(true);
  const app = findApp(navigator.userAgent, navigator.standalone);
  if (app) {
    message.textContent = `Bạn đang mở trang trong ${app}. Google không cho đăng nhập ở đây.`;
    showOtherBrowser(place, location.origin);
    return true;
  }
  const onProof = async (proof) => {
    if (onlyFor && emailOf(proof) !== onlyFor) {
      message.textContent = `Phần đang ghi là của ${onlyFor}. Chọn đúng tài khoản này để lưu.`;
      return;
    }
    place.hidden = true; // no second press while the first one is on its way
    message.textContent = 'Đang mở sổ…';
    const answer = await post('/sign-in', { proof }).catch(() => ({ error: OFFLINE }));
    place.hidden = false;
    if (answer.ok) onSignedIn();
    else if (answer.signIn === 'unknown' || answer.signIn === 'locked') onRefused(answer);
    else again(answer.error || 'Chưa đăng nhập được. Thử lại nhé.');
  };
  try {
    await showGoogleButton(place, { clientId: ready.clientId, nonce: ready.nonce, onProof });
    message.textContent = greeting;
  } catch {
    return again('Chưa mở được Google. Kiểm tra mạng rồi thử lại.');
  }
  return true;
}

/** The first page. Returns false when this website has no sign-in with Google. */
export async function showSignIn({ place, message, who }, reason, text, email) {
  const help = Object.assign(document.createElement('p'), {
    className: 'sign-in-help',
    textContent: 'Chỉ email có trong danh sách của công ty mới vào được. Chưa có thì nhắn chủ công ty thêm email Google của bạn.',
  });
  const onRefused = (answer) => {
    help.remove(); // the refusal says whom to ask
    message.replaceChildren(...refusal(answer.email, answer.error));
    addButton(place, 'Dùng tài khoản khác', () => leave().catch(() => (message.textContent = OFFLINE)));
  };
  who.textContent = 'Khách, căn nhà và lịch hẹn của công ty, trong một sổ.';
  who.classList.add('said');
  const isGoogle = await offerGoogle({
    place,
    message,
    greeting: 'Đăng nhập để mở sổ của bạn.',
    onSignedIn: () => location.reload(),
    onRefused,
  });
  if (!isGoogle) {
    who.textContent = 'Bạn là ai?';
    who.classList.remove('said');
    return false;
  }
  if (reason === 'needed') place.after(help);
  // Signed in, but locked: another account is the only way on.
  else onRefused({ email, error: text });
  return true;
}

let isGoogleHere; // unknown until the server was asked once

/** The session ran out while somebody is working. They sign in on top of their page, so nothing they typed is lost.
    link: the line in the status bar. isUnsaved: something waits to be saved, so ask at once. */
export async function askAgain(link, isUnsaved) {
  const box = document.getElementById('sign-in-again');
  isGoogleHere ??= await post('/sign-in/prepare').then(
    ({ ok, clientId }) => (ok ? Boolean(clientId) : undefined),
    () => undefined,
  );
  if (!isGoogleHere) return; // the link opens the sign-in of Cloudflare Access on another tab
  link.onclick = (event) => {
    event.preventDefault();
    openAgain(box);
  };
  if (isUnsaved && !box.dataset.isLater) openAgain(box);
}

function openAgain(box) {
  if (!box.hidden) return;
  const onlyFor = window.person?.email;
  const message = box.querySelector('p');
  const place = box.querySelector('.google-part');
  const close = () => {
    box.hidden = true;
    box.dataset.isLater = 'yes';
  };
  document.getElementById('sign-in-later').onclick = close;
  box.hidden = false;
  box.focus();
  offerGoogle({
    place,
    message,
    greeting: `Phiên đăng nhập đã hết. Những gì bạn vừa ghi vẫn còn ở đây. Đăng nhập lại bằng ${onlyFor}.`,
    onlyFor,
    onSignedIn: async () => {
      close();
      delete box.dataset.isLater;
      (await import('./sync.js')).refreshBook();
    },
    // Locked in the meantime: the page and everything on it goes.
    onRefused: () => location.reload(),
  });
}

async function leave() {
  const { isGoogle } = await post('/sign-out');
  // Known from before: a session that ran out left no cookie to tell it by.
  if (isGoogle || isGoogleKnown() || !window.person) location.reload();
  else location.assign('/cdn-cgi/access/logout');
}

/** The button "Đăng xuất" of both screens. */
export async function signOut() {
  const { hasUnsaved } = await import('./sync.js');
  if (hasUnsaved() && !confirm('Còn phần chưa lưu. Đăng xuất bây giờ thì mất phần đó. Vẫn đăng xuất?')) return;
  await leave().catch(() => alert('Mất mạng nên chưa đăng xuất được. Có mạng rồi bấm lại nhé.'));
}
