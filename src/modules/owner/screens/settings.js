import { topBar } from '../format.js';
import { TEXT_SIZES, THEMES, currentSetting } from '../../../shared/display-settings.js';

const choiceButton = (name, value, label) => {
  const isOn = currentSetting(name) === value;
  return `<button data-setting="${name}|${value}" class="${isOn ? 'on' : ''}" aria-pressed="${isOn}">${label}</button>`;
};

const settingsScreen = () =>
  topBar('Cài đặt') +
  `<div class="body"><div class="cd"><b>Cỡ chữ</b><div class="setting-choices">${Object.entries(TEXT_SIZES)
    .map(([value, [label, zoom]]) => choiceButton('textSize', value, `<span style="font-size:${Math.round(16 * zoom)}px">${label}</span>`))
    .join('')}</div></div>
 <div class="cd"><b>Giao diện</b><div class="setting-choices">${Object.entries(THEMES)
   .map(([value, label]) => choiceButton('theme', value, `<span aria-hidden="true">${value === 'dark' ? '☾' : '☀'}</span>${label}`))
   .join('')}</div></div>
 <button class="go ghost" data-go="copies">Bản sao của sổ</button>
 <button class="go ghost" data-go="words">Chỗ còn nhắc tên khách đã xóa</button>
 <button class="go ghost" data-tour>Xem hướng dẫn</button>
 <button class="go ghost" data-logout>${parent.person ? 'Đăng xuất' : 'Đổi vai'}</button>
 <div class="lb">Chỉ đổi trên máy này.</div></div>`;
export { settingsScreen };
