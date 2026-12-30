/* Google refuses to sign anybody in inside the small browser that Zalo or Facebook opens a link with.
   People get such a link in a chat all the time, so they are told before they run into the wall. */
const APPS = [
  [/zalo/i, 'Zalo'],
  [/messenger|orca/i, 'Messenger'],
  [/FBAN|FBAV|FB_IAB/, 'Facebook'],
  [/instagram/i, 'Instagram'],
  [/tiktok|musical_ly|bytedance/i, 'TikTok'],
  [/\bLine\//, 'LINE'],
];

/** The name of the app this page was opened in, "ứng dụng khác" when only that much is known, or '' in a real browser. */
export function findApp(userAgent, isOnHomeScreen = false) {
  const known = APPS.find(([mark]) => mark.test(userAgent));
  if (known) return known[1];
  const isAndroidApp = /; wv\)/.test(userAgent);
  const isPhoneApp = /iPhone|iPad/.test(userAgent) && /AppleWebKit/.test(userAgent) && !/Safari\//.test(userAgent) && !isOnHomeScreen;
  return isAndroidApp || isPhoneApp ? 'ứng dụng khác' : '';
}

export const browserToUse = (userAgent) => (/iPhone|iPad/.test(userAgent) ? 'Safari' : 'Chrome');

/** What to do instead, with a button that copies the address of this website. */
export function showOtherBrowser(place, address) {
  const browser = browserToUse(navigator.userAgent);
  place.innerHTML = `<div class="other-browser"><ol><li>Bấm <b>Chép đường dẫn</b>.</li><li>Mở <b>${browser}</b> trên điện thoại.</li><li>Dán vào ô địa chỉ, rồi đăng nhập.</li></ol><button class="sign-in-press">Chép đường dẫn</button></div>`;
  const button = place.querySelector('button');
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(address);
      button.textContent = `Đã chép. Giờ mở ${browser}`;
    } catch {
      // Some apps allow no copying. Then the address stands there, marked, to copy by hand.
      const field = Object.assign(document.createElement('input'), { value: address, readOnly: true, ariaLabel: 'Đường dẫn' });
      place.querySelector('li').textContent = 'Giữ ngón tay vào đường dẫn dưới đây, rồi bấm Sao chép.';
      button.replaceWith(field);
      field.select();
    }
  };
}
