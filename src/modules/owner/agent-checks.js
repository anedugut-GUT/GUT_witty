/* Calls an agent wrote down next to the numbers they really took. The server works it out, because the page holds only a part of the log.
   It is a reason to ask, never a proof: an agent can also call from their own contacts or over Zalo. */
import { escapeHtml } from './format.js';

let agents = null;
let isAsked = false;

/** Asks once for each time the page is open. draw: called when there is something to show. */
export async function askForChecks(draw) {
  if (isAsked) return;
  isAsked = true;
  agents = (await parent.agentChecks?.())?.agents ?? null;
  if (agents) draw();
  else isAsked = false;
}

export function agentCheckCard(name) {
  const found = agents?.find((agent) => agent.name === name);
  if (!found || (!found.calls && !found.neverTalked)) return '';
  const without = found.calls - found.callsWithNumber;
  const lines = [
    found.calls && `Ghi <b>${found.calls}</b> lần gọi, <b>${found.callsWithNumber}</b> lần có lấy số trong app.`,
    without > 0 && `${without} lần còn lại có thể gọi từ danh bạ hoặc Zalo. Hỏi ${escapeHtml(name)} trước khi kết luận.`,
    found.neverTalked && `<b>${found.neverTalked}</b> khách giữ tên hơn 7 ngày mà chưa có lần nói chuyện nào.`,
  ].filter(Boolean);
  return `<div class="sec">Lời ghi và nhật ký, 30 ngày</div><div class="cd" id="agent-check">${lines.map((text) => `<p style="margin:0;padding:4px 0">${text}</p>`).join('')}</div>`;
}
