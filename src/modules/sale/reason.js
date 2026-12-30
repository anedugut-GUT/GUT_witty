/* Why a customer stands in the list, in the words of what happened: the question they asked, the price they offered. */
import { book, nextTask, stageOf, blockerOf } from './state.js';
import { readDeal } from '../../shared/book/after-deposit.js';
import { shortLabel } from './today.js';

const { visits } = book;

function offerReason({ offerPrice, offerState, offerReply, opinion, ...customer }) {
  const price = visits.formatOffer(customer, offerPrice);
  if (offerState === visits.OFFER_STATES.waiting) return `Khách trả ${price}, chờ hỏi chủ nhà`;
  if (opinion !== 'Muốn lấy căn này') return '';
  const answer = offerState === visits.OFFER_STATES.countered ? `, chủ nhà muốn ${visits.formatOffer(customer, offerReply)}` : '';
  return `Khách muốn lấy căn này${price ? `. Khách trả ${price}${answer}` : ''}`;
}

/* From the deposit on, the next step of the deal says more than "Đã cọc". */
function nextStep(customer) {
  const step = readDeal(customer).find(({ state }) => state !== 'done' && state !== 'skipped');
  if (!step) return 'Xong các bước sau khi cọc';
  return step.day
    ? `Bước tới: ${step.name}, ${step.day.slice(8)}/${step.day.slice(5, 7)}`
    : `Chưa ghi ngày cho bước ${step.name.toLowerCase()}`;
}

/** [words, isUrgent]. */
export function reasonOf(customer) {
  const task = nextTask(customer);
  const [label, tone] = shortLabel(customer);
  const isUrgent = tone === 'hot';
  if (/^(Xin |Mới nhận)/.test(label)) return [label.replace(/^Xin/, 'Khách xin'), isUrgent];
  if (task.text === 'Nhắn lại khách') return [task.why.replace('vừa hỏi', 'nhắn'), true];
  if (label === 'Khách vừa bấm') return [offerReason(customer) || task.why, true];
  if (/^Im /.test(label)) return [task.why, true];
  const stage = stageOf(customer);
  if (stage < 4 && visits.hasViewing(customer) && !visits.isPast(customer.viewingAt))
    return [
      `Lịch xem ${visits.formatMoment(customer.viewingAt)}${customer.viewingState ? ', khách đã nhận' : ', khách chưa trả lời'}`,
      isUrgent,
    ];
  if (blockerOf(customer)?.kind === 'stuck') return [`Đang vướng: ${blockerOf(customer).detail}`, isUrgent];
  if (/^(Quan tâm|Mới quen|Sắp )/.test(label)) return [task.text, isUrgent];
  if (stage >= 4 && stage < 6 && !isUrgent) return [nextStep(customer), false];
  return [stage >= 6 ? task.text : label, isUrgent];
}
