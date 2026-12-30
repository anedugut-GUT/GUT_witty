/* What the agent has to do today, in as few words as possible.
   One short label per customer, so a new agent sees at a glance who comes first. */
import { afterDepositTasks } from '../../shared/book/after-deposit.js';
import { book, CURRENT_AGENT, TODAY, nextTask, stageOf, warmth, lastContact, daysBetween, blockerOf } from './state.js';

const todayText = () => book.visits.dayText(TODAY);
const dealTasksOf = (customer) => afterDepositTasks(customer, todayText(), book.findHome(customer.homeId));

/** True when the agent may call or message this customer: their own, and the customer has not asked to be left alone or to be deleted. */
export const isCallable = (customer) =>
  customer.carer === CURRENT_AGENT &&
  book.stopped.careStateOf(customer) === 'active' &&
  !book.wantsNoContact(customer) &&
  !book.askedToDelete(customer);

/** True when the agent talked with this customer today. A line written by the system does not count. */
export const isCaredToday = (customer) =>
  !isWaitingForAnswer(customer) &&
  customer.hist.some(
    (entry) => entry.who === CURRENT_AGENT && entry.channel !== 'Tự động' && book.visits.dayText(entry.date) === todayText(),
  );

/** The customer wrote and waits for an answer. That comes before a call promised for later, also after a talk earlier today. */
const isWaitingForAnswer = (customer) => nextTask(customer).text === 'Nhắn lại khách';

/* Handed over, and the new agent has not talked with them yet. */
const isJustReceived = (customer) => customer.hist.at(-1)?.channel === 'Bàn giao';

/** Nobody called yet, or not this agent: the customer waits for a first call, so they stand on top of the list of today. */
const isNew = (customer) => (!lastContact(customer) && !customer.callbackAt) || isJustReceived(customer);

/** True when this customer needs the agent today. A call promised for a later day waits for that day. */
export function needsToday(customer) {
  if (customer.carer !== CURRENT_AGENT || book.wantsNoContact(customer) || book.stopped.careStateOf(customer) !== 'active') return false;
  if (isWaitingForAnswer(customer)) return true;
  const isLooking = stageOf(customer) < 5;
  if (isNew(customer)) return isLooking;
  if (customer.callbackAt && isLooking) return customer.callbackAt.slice(0, 10) <= todayText();
  return Boolean(nextTask(customer).urgent) || (stageOf(customer) >= 4 && dealTasksOf(customer).length > 0);
}

/** Customers to do today, the most urgent first, and how many the agent already did. */
export function todayPlan(customers) {
  const mine = customers.filter((customer) => customer.carer === CURRENT_AGENT);
  const done = mine.filter(isCaredToday);
  const waiting = mine
    .filter((customer) => !isCaredToday(customer) && needsToday(customer))
    .sort((a, b) => isNew(b) - isNew(a) || book.priority(a) - book.priority(b));
  return { done, waiting, total: done.length + waiting.length };
}

const RED = 'hot';
const GOLD = 'warm';
const GREY = 'cold';
const GREEN = 'done';

/* "Chưa ghi bước kế tiếp, khách không biết đang tới đâu" becomes "chưa ghi bước kế tiếp". */
function shortDealTask(task) {
  const late = /trễ (\d+) ngày/.exec(task);
  if (late) return [`trễ ${late[1]} ngày`, RED];
  if (/^Chưa ghi bước/.test(task)) return ['chưa ghi bước tiếp', GOLD];
  if (/chỗ hỏng/.test(task)) return [task.replace(' chưa ai nhận', ''), RED];
  if (/biên bản/.test(task)) return ['chờ ký biên bản', GOLD];
  if (/báo cáo tháng/.test(task)) return ['chưa ghi báo cáo tháng', GOLD];
  if (/chuyển tiền tháng/.test(task)) return ['chưa chuyển tiền chủ nhà', GOLD];
  if (/hạn thuê/.test(task)) return ['sắp hết hạn thuê', GOLD];
  return [task.split(',')[0].toLowerCase(), GOLD];
}

/** [words, colour] in a few words. Colour: hot = do it now, warm = close to a deal, cold = nothing pressing, done = signed. */
export function shortLabel(customer) {
  const stage = stageOf(customer);
  const task = nextTask(customer);
  const [warmthWords, warmthKind] = warmth(customer);
  if (book.askedToDelete(customer)) return ['Xin xóa thông tin', RED];
  if (book.wantsNoContact(customer)) return ['Xin đừng gọi', GREY];
  if (isJustReceived(customer) && stage < 5) return ['Mới nhận, đọc rồi gọi', RED];
  if (task.afterDeposit) return [`${warmthWords} · ${daysBetween(lastContact(customer), TODAY)} ngày chưa gọi`, RED];
  const dealTasks = stage >= 4 ? dealTasksOf(customer) : [];
  if (dealTasks.length) {
    const [words, kind] = shortDealTask(dealTasks[0]);
    return [`${warmthWords} · ${words}`, kind];
  }
  if (customer.callbackAt && stage < 5) {
    const [, month, day, hour, minute] = /^\d+-(\d+)-(\d+)T(\d+):(\d+)/.exec(customer.callbackAt) || [];
    const isToday = customer.callbackAt.slice(0, 10) <= todayText();
    return [isToday ? `Gọi lại ${hour}:${minute}` : `Hẹn gọi ${day}/${month}`, isToday ? RED : GREY];
  }
  if (stage >= 5) return [warmthWords, GREEN];
  if (!lastContact(customer)) return ['Chưa gọi lần nào', task.urgent ? RED : GOLD];
  if (/tự bấm|Khách vừa|Khách bấm|Chủ nhà vừa/.test(task.why)) return ['Khách vừa bấm', RED];
  if (task.urgent) return [`Im ${daysBetween(lastContact(customer), TODAY)} ngày`, RED];
  const blocker = blockerOf(customer);
  if (blocker && blocker.kind !== 'forgotten') return [blocker.text, GREY];
  return [warmthWords, warmthKind === 'hot' ? GOLD : GREY];
}

/** The commission the agent may get from customers who are close to signing. Same sum as the commission tab. */
export function commissionInReach(customers) {
  return customers
    .filter((customer) => customer.carer === CURRENT_AGENT && stageOf(customer) >= 3 && stageOf(customer) < 5 && customer.price)
    .reduce((sum, customer) => sum + book.commissionOf(customer, CURRENT_AGENT), 0);
}
