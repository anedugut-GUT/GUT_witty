/* Talks to the server for the person holding a link. The code sits after # so it never reaches a log,
   and travels only in the body of a request. */
import { API } from '../../shared/config.js';
import { escapeHtml } from '../../shared/escape-html.js';

export const readLinkCode = () => /^#link=(.+)$/.exec(location.hash)?.[1] ?? '';

/** Everything people typed is made safe here, once, before any screen puts it into HTML or an attribute. */
export function escapeAll(value) {
  if (typeof value === 'string') return escapeHtml(value);
  if (Array.isArray(value)) return value.map(escapeAll);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, escapeAll(item)]));
  return value;
}

/** Answers { view } or { error, isChanged, needsSure, isClosed, isOffline }. Never throws. */
async function callServer(path, body) {
  try {
    const response = await fetch(`${API}${path}`, { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
    const answer = await response.json();
    if (answer.ok) return { view: escapeAll(answer.view) };
    const { error, isChanged, needsSure, closed } = answer;
    return { error: escapeHtml(error), isChanged: isChanged || response.status === 409, needsSure, isClosed: closed };
  } catch {
    return { isOffline: true, error: 'Mất mạng, chưa gửi được. Bấm lại giúp mình.' };
  }
}

export const openLink = (code) => callServer('/customer', { code });
export const sendAction = (code, action, details) => callServer('/customer/action', { code, action, ...details });
