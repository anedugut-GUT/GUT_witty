/* The agent speaks, the phone writes. Only what the agent says after pressing: a call is never recorded.
   The phone turns speech into text, which on most phones happens at Google or Apple. */
import { state } from './state.js';
import { keepText, toast } from './view.js';

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let listening = null;

const button = () => document.querySelector('[data-act="mic"]');
function showListening(isOn) {
  const label = button()?.querySelector('span');
  if (!label) return;
  label.textContent = isOn ? 'Đang nghe. Bấm để dừng' : 'Nói, khỏi gõ';
  button().classList.toggle('listening', isOn);
  button().setAttribute('aria-pressed', isOn);
}

const PROBLEMS = {
  'not-allowed': 'Điện thoại đang chặn micro. Cho phép micro rồi bấm lại',
  'service-not-allowed': 'Điện thoại đang chặn micro. Cho phép micro rồi bấm lại',
  'audio-capture': 'Không thấy micro trên máy này',
  network: 'Mất mạng nên chưa nghe được. Gõ tạm nhé',
  'no-speech': 'Chưa nghe thấy gì. Bấm lại rồi nói gần máy hơn',
};

/** Joins what stands there with what was heard, as one text. */
export const addSpeech = (before, heard) => {
  const text = heard.trim().replace(/\s+/g, ' ');
  if (!text) return before;
  const start = before.trim();
  return `${start}${start ? (/[.!?…]$/.test(start) ? ' ' : '. ') : ''}${text[0].toUpperCase()}${text.slice(1)}`;
};

export const isListening = () => Boolean(listening);

/** Stops at once, and whatever is still on its way is thrown away. */
export function dropListening() {
  if (!listening) return;
  const { recognition } = listening;
  listening = null;
  recognition.onresult = recognition.onerror = recognition.onend = null;
  recognition.abort();
  showListening(false);
}

/** The microphone lives only as long as the open form it was pressed in. */
export function stopListeningElsewhere() {
  const isCovered = state.homeForm || state.priceForm || state.add || state.visitForm || state.chat;
  if (listening && (isCovered || state.log !== listening.log || state.log.miss)) dropListening();
}
document.addEventListener('visibilitychange', () => document.hidden && dropListening());
window.addEventListener('pagehide', dropListening);
window.dropListening = dropListening; // the first page calls this when it puts the agent's screen away

export function pressMicrophone() {
  if (listening) {
    listening.recognition.stop(); // the last words still arrive
    return;
  }
  if (!Recognition) {
    toast('Máy này chưa nghe được ở đây. Bấm vào ô chữ rồi bấm micro trên bàn phím');
    return;
  }
  const log = state.log;
  const before = log.said || '';
  const recognition = new Recognition();
  Object.assign(recognition, { lang: 'vi-VN', interimResults: true, continuous: true });
  recognition.onresult = ({ results }) => {
    log.said = addSpeech(before, [...results].map((result) => result[0].transcript).join(' '));
    const box = document.getElementById('said');
    if (box && state.log === log) box.value = log.said;
  };
  recognition.onerror = ({ error }) => {
    if (!PROBLEMS[error]) return;
    keepText();
    toast(PROBLEMS[error]);
  };
  recognition.onend = () => {
    listening = null;
    showListening(false);
  };
  listening = { recognition, log };
  recognition.start();
  showListening(true);
}
