/* Sends the public page of a home to the family. It holds no name, no number and never the customer's own link. */
import { cardAddress } from '../../shared/home-code.js';

/** Returns what to tell the person, or an empty text. */
export async function shareHome(homeId) {
  const url = cardAddress(location.origin, homeId);
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Căn nhà mình đang xem', url });
      return '';
    }
    await navigator.clipboard.writeText(url);
    return 'Đã chép link. Dán vào Zalo để gửi.';
  } catch (problem) {
    return problem.name === 'AbortError' ? '' : `Chép link này để gửi: ${url}`;
  }
}
