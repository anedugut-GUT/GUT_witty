/* The button of Google. Google gives a signed proof; the server of the book checks it. This file only shows the button. */
const loadGoogle = () =>
  new Promise((done, failed) => {
    const script = Object.assign(document.createElement('script'), {
      src: 'https://accounts.google.com/gsi/client',
      onload: done,
      onerror: failed,
    });
    document.head.append(script);
    setTimeout(failed, 15_000, new Error('Google took too long'));
  });

/** nonce: Google writes it into the proof, so the proof works in this browser only. */
export async function showGoogleButton(place, { clientId, nonce, onProof }) {
  if (!window.google?.accounts) await loadGoogle();
  // Google keeps the last of these, so asking again with a new nonce replaces the one of before.
  window.google.accounts.id.initialize({ client_id: clientId, nonce, callback: ({ credential }) => onProof(credential) });
  const button = Object.assign(document.createElement('div'), { className: 'google-button' });
  place.replaceChildren(button);
  const width = Math.min(320, Math.floor(place.clientWidth));
  window.google.accounts.id.renderButton(button, { theme: 'outline', size: 'large', text: 'signin_with', width, locale: 'vi' });
}
