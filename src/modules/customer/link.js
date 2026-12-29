/* Talks to the server for the person holding a link. The code sits after # so it never reaches a log,
   and travels only in the body of a request. */
import { CUSTOMER_API } from '../../shared/config.js';
import { escapeHtml } from '../../shared/escape-html.js';

/** The code of a link, empty when it was cut off, or null when the page was opened without a link. */
export const readLinkCode = (hash = location.hash) => /^#link=([\w-]*)/i.exec(hash)?.[1] ?? null;

const WAIT_MILLISECONDS = 20_000;
const NOT_READABLE = 'Máy chủ đang bận. Chờ một phút rồi bấm lại.';

/** Everything people typed is made safe here, once, before any screen puts it into HTML or an attribute. */
export function escapeAll(value) {
  if (typeof value === 'string') return escapeHtml(value);
  if (Array.isArray(value)) return value.map(escapeAll);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, escapeAll(item)]));
  return value;
}

/** Answers { view } or { error, isChanged, isClosed, isOffline }. Never throws.
    isOffline means no answer came back. The press may still have reached the server. */
async function callServer(path, body) {
  const stop = new AbortController(); // AbortSignal.timeout is missing on older phones
  const timer = setTimeout(() => stop.abort(), WAIT_MILLISECONDS);
  try {
    const response = await fetch(`${CUSTOMER_API}${path}`, { method: 'POST', body: JSON.stringify(body), signal: stop.signal });
    const answer = await response.json().catch((error) => {
      if (stop.signal.aborted) throw error;
      return { error: NOT_READABLE }; // a page of the network or the host instead of an answer
    });
    if (answer.ok) return { view: escapeAll(answer.view) };
    return { error: escapeHtml(answer.error || NOT_READABLE), isChanged: response.status === 409, isClosed: Boolean(answer.closed) };
  } catch {
    return { isOffline: true };
  } finally {
    clearTimeout(timer);
  }
}

export const openLink = (code) => callServer('/customer', { code });
export const sendAction = (code, action, details) => callServer('/customer/action', { code, action, ...details });

/** Texts of the server are made safe for HTML. An address needs them as people read them. */
const SIGNS = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
export const plainText = (text) => String(text).replace(/&(?:amp|lt|gt|quot|#39);/g, (sign) => SIGNS[sign]);
