/* The tab "Hỏi đáp": pick a topic, then one of its questions, and only that one answer is on the screen. */
import { icon } from './icons.js';
import { chips } from './parts.js';

/* The first topic whose words stand in the question. Questions are written by the company, so the words decide and nobody has to sort them. */
const TOPICS = [
  ['deposit', 'Tiền cọc', /cọc/i],
  ['privacy', 'Riêng tư', /số điện thoại|dữ liệu|ai thấy|thông tin của/i],
  ['money', 'Giá và vay', /vay|giá|phí|thuế|tiền/i],
  ['papers', 'Giấy tờ', /giấy|sổ hồng|hợp đồng|sang tên/i],
  ['visit', 'Đi xem nhà', /xem|lịch|hẹn|bất chợt/i],
  ['other', 'Chuyện khác', /./],
];
const topicOf = ({ title }) => TOPICS.find(([, , words]) => words.test(title))[0];

export const newQuestion = () => ({ topic: '', question: '' });

/** questions: { id, title, body }. Everything that can be picked stands in the first card. */
export function questionPicker(state, questions) {
  const topics = TOPICS.filter(([topic]) => questions.some((question) => topicOf(question) === topic));
  const list = state.topic ? questions.filter((question) => topicOf(question) === state.topic) : [];
  // A topic with one question answers at once.
  const chosen = list.length === 1 ? list[0] : list.find(({ id }) => id === state.question);
  return `<div class="card raised" id="questions"><h2>Bạn muốn hỏi gì?</h2>${chips(
    topics.map(([topic, text]) => ({ id: `topic-${topic}`, text, isChosen: topic === state.topic, data: `data-topic="${topic}"` })),
  )}${
    chosen
      ? `<div class="one-answer" role="status"><b>${chosen.title}</b><div>${chosen.body}</div>${list.length > 1 ? '<button class="quiet-button" id="other-question" data-question="">Câu khác</button>' : ''}</div>`
      : list.length
        ? `<div class="pick-question">${list.map(({ id, title }) => `<button id="${id}" data-question="${id}"><span>${title}</span>${icon('next', 20)}</button>`).join('')}</div>`
        : ''
  }</div>`;
}

/** Returns true when the press was a topic or a question. Pressing the open topic closes it. */
export function pressQuestion({ topic, question }, state) {
  if (topic !== undefined) Object.assign(state, { topic: topic === state.topic ? '' : topic, question: '' });
  else if (question !== undefined) state.question = question;
  else return false;
  return true;
}
