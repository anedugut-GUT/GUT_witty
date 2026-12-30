/* The button of Google on the first page. Google gives a signed proof; worker/google-sign-in.js checks it and lets the person in. */
import { API } from '../../shared/config.js';
import { GOOGLE_CLIENT_ID } from '../../shared/google-client.js';

const post = (path, body) =>
  fetch(`${API}${path}`, { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) }).then((answer) =>
    answer.json(),
  );

const loadGoogle = () =>
  new Promise((done, failed) => {
    const script = Object.assign(document.createElement('script'), {
      src: 'https://accounts.google.com/gsi/client',
      onload: done,
      onerror: failed,
    });
    document.head.append(script);
  });

export async function showGoogleButton(place, message) {
  if (place.childElementCount) return;
  try {
    if (!window.google?.accounts) await loadGoogle();
  } catch {
    message.textContent = 'Chưa mở được Google. Kiểm tra mạng rồi tải lại trang.';
    return;
  }
  window.google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: async ({ credential }) => {
      message.textContent = 'Đang mở…';
      const answer = await post('/google', { proof: credential }).catch(() => ({ error: 'Mất mạng. Bấm lại nhé.' }));
      if (answer.ok) location.reload();
      else message.textContent = answer.error;
    },
  });
  window.google.accounts.id.renderButton(place, { theme: 'outline', size: 'large', text: 'signin_with', width: 300, locale: 'vi' });
}

export async function leaveGoogle() {
  await post('/google/leave', {}).catch(() => {});
  location.reload();
}
