/* The talk between a customer and their agent, kept as lines of the care history.
   The server shows the customer exactly these two kinds of lines (src/chat.js there), so the words below never change. */
const AGENT_CHANNEL = 'Nhắn trong app';
const FROM_CUSTOMER = 'Khách tự bấm: nhắn cho sale';

export const isFromCustomer = (entry) => entry.note === FROM_CUSTOMER;
const isFromAgent = (entry) => entry.channel === AGENT_CHANNEL && Boolean(entry.sale);

/** The lines of the talk, oldest first: { date, text, isFromAgent }. */
export const messagesOf = (customer) =>
  customer.hist
    .filter((entry) => isFromCustomer(entry) || isFromAgent(entry))
    .map((entry) => ({ date: entry.date, text: isFromAgent(entry) ? entry.sale : entry.said, isFromAgent: isFromAgent(entry) }));

export const newMessage = (agent, text, date) => ({
  date,
  who: agent,
  channel: AGENT_CHANNEL,
  said: '',
  mood: 0,
  signals: [],
  sale: text,
  note: `Sale nhắn: ${text}`,
});

/** What the customer wrote last, or an empty text once somebody wrote back or talked to them. */
export function findUnanswered(customer, isReached) {
  const last = customer.hist.findLastIndex(isFromCustomer);
  return last < 0 || customer.hist.slice(last + 1).some(isReached) ? '' : customer.hist[last].said;
}
