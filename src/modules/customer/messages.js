/* What stands on the page while there is nothing of the person to show. Each one says what to do next. */
import { icon } from './icons.js';
import { photo } from './parts.js';

const message = (iconName, title, text, button = '') =>
  `<div class="page narrow"><div class="message-photo">${photo('city')}</div><section class="done" role="status">${icon(iconName, 34)}<h1>${title}</h1><p>${text}</p></section>${button}</div>`;
const RETRY = '<button type="button" class="main-button" id="retry" data-retry>Thử lại</button>';

export const MESSAGES = {
  loading: message('clock', 'Đang mở', 'Chờ một chút nhé.'),
  offline: message('alert', 'Mất mạng', 'Kiểm tra mạng rồi bấm thử lại.', RETRY),
  failed: message('alert', 'Chưa mở được', 'Máy chủ đang bận. Chờ một phút rồi bấm thử lại.', RETRY),
  closed: message(
    'alert',
    'Link này đã hết hạn',
    'Xin sale một link mới, hoặc xem lại bạn đã chép đủ link chưa.',
    '<a class="main-button" href="/start#buy">Xem nhà đang chào</a>',
  ),
};
