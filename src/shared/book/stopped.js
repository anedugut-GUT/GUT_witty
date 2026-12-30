/* A customer who does not want to buy any more. The agent says why; the company owner agrees or gives them to somebody else.
   Read from the care history, by the same rules as src/stopped-customers.js of the server, which has the last word. */
export const STOP = 'Thôi chăm';
export const RESUME = 'Chăm lại';
export const OWNER = 'Chủ công ty';
const HANDED_OVER = 'Bàn giao';
const AUTOMATIC = 'Tự động';
const UNREACHABLE = 'Không liên lạc được';
const MISSES_NEEDED = 3;
export const STOP_REASONS = ['Hết nhu cầu', 'Mua hoặc thuê chỗ khác', 'Giá không hợp', 'Không vay được', UNREACHABLE, 'Trùng hoặc số sai'];

/** Lines of the history that are no talk with the customer. */
export const isTalkChannel = (channel) => ![AUTOMATIC, HANDED_OVER, STOP, RESUME].includes(channel);
const isOwnPress = (entry) => /^((Khách|Chủ nhà) tự bấm: |Web, chưa xác nhận: )/.test(entry.note || '');

/** 'active'; 'stopped' while the owner still has to look; 'closed' once she agreed. */
export function careStateOf(customer) {
  let state = 'active';
  for (const entry of customer.hist) {
    if (entry.channel === STOP) state = entry.who === OWNER ? 'closed' : 'stopped';
    else if (entry.channel !== AUTOMATIC || isOwnPress(entry)) state = 'active';
  }
  return state;
}

/** The line in which the agent said why. */
export const stopEntryOf = (customer) => customer.hist.findLast((entry) => entry.channel === STOP && entry.who !== OWNER);

/** What is still missing before this reason can be used. Empty: nothing. */
export function whyNoStop(customer, reason) {
  if (!STOP_REASONS.includes(reason)) return 'Chọn một lý do trước đã';
  const since = customer.hist.slice(customer.hist.findLastIndex((entry) => entry.channel === HANDED_OVER) + 1);
  const talks = since.filter((entry) => isTalkChannel(entry.channel));
  if (reason === UNREACHABLE)
    return talks.filter((entry) => entry.miss).length < MISSES_NEEDED
      ? `Ghi đủ ${MISSES_NEEDED} lần gọi không nghe máy rồi mới chọn "${UNREACHABLE}"`
      : '';
  return talks.some((entry) => !entry.miss) ? '' : 'Chưa có lần nói chuyện nào. Gọi và ghi lại trước đã';
}
const line = (date, who, channel, note) => ({ date, who, channel, said: '', mood: 0, signals: [], note });
export const stopLine = (date, agent, reason) => line(date, agent, STOP, reason);
export const agreeLine = (date) => line(date, OWNER, STOP, 'Đồng ý thôi chăm');
export const resumeLine = (date) => line(date, OWNER, RESUME, 'Chủ công ty mở lại');
