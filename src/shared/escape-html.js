/** Makes text safe inside HTML and inside attributes with double or single quotes. */
export const escapeHtml = (text) =>
  String(text ?? '').replace(/[&<>"']/g, (letter) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[letter]);
