/* The answers customers read on their own screen. The company owner writes and approves them here. Customers see approved ones only.
   Someone signed in as the owner needs nothing else. While signing in is off, the code of the team opens them. */
import { ui } from './state.js';
import { render, toast } from './view.js';
import { API, CUSTOMER_API } from '../../shared/config.js';

export const ROLE_NAMES = { buyer: 'Người mua', renter: 'Người thuê', homeOwner: 'Chủ nhà' };
const { answers } = ui;

export const isOwnerSignedIn = () => parent.person?.role === 'owner';

const showAgain = () => {
  if (!/^(answers|answer)\b/.test(ui.view.current)) return;
  const y = scrollY;
  render(ui.view.current);
  scrollTo(0, y);
};

/** The next person on this phone has to open the answers again. */
export const closeAnswers = () => Object.assign(answers, { items: null, error: '', draft: null, code: '' });

const SIGN_IN_AGAIN = 'Hết phiên đăng nhập. Tải lại trang rồi đăng nhập lại nhé.';

/** Fills the list, or answers.error. Returns true when the server did what was asked. */
async function callServer(body) {
  const isSignedIn = isOwnerSignedIn();
  if (!CUSTOMER_API) {
    answers.error = 'Trang này đang chạy thử trên máy, chưa nối sổ.';
    return false;
  }
  const { code } = answers;
  const headers = isSignedIn ? { 'X-Requested-With': 'XMLHttpRequest' } : { authorization: `Bearer ${code}` };
  answers.isBusy = true;
  try {
    const response = await fetch(isSignedIn ? `${API}/answers` : `${CUSTOMER_API}/api/team/answers`, {
      headers,
      redirect: 'manual', // Cloudflare Access would send an expired sign-in to its own page
      signal: AbortSignal.timeout(20_000),
      ...(body && { method: 'POST', body: JSON.stringify(body) }),
    });
    const answer = await response
      .json()
      .catch(() => ({ error: isSignedIn ? SIGN_IN_AGAIN : 'Máy chủ đang bận. Chờ một phút rồi bấm lại.' }));
    if (!isSignedIn && answers.code !== code) return false; // logged out while waiting
    answers.error = answer.ok ? '' : answer.error;
    if (answer.items) answers.items = answer.items;
    else if (response.status === 401 || response.status === 403) Object.assign(answers, { items: null, code: '' });
    return answer.ok;
  } catch {
    answers.error = 'Chưa nối được máy chủ. Kiểm tra mạng rồi bấm lại.';
    return false;
  } finally {
    answers.isBusy = false;
  }
}

export async function loadAnswers() {
  if (answers.isBusy || (!answers.code && !isOwnerSignedIn())) return;
  await callServer();
  showAgain();
}

const NEW_ANSWER = { id: '', role: 'buyer', question: '', answer: '', isApproved: false };

/** What is typed stays in the draft, so a refresh of the book never empties the form. */
export function openDraft(id) {
  if (answers.draft?.id === id) return;
  answers.draft = { ...NEW_ANSWER, ...answers.items?.find((item) => item.id === id) };
}

/** Someone else changed this answer meanwhile. Both versions are shown, and nothing typed is lost. */
function showNewer(draft) {
  const newest = answers.items?.find((item) => item.id === draft.id);
  if (!newest || newest.changedAt === draft.changedAt) return;
  if (newest.question === draft.question.trim() && newest.answer === draft.answer.trim()) {
    // My own save arrived, only the answer to it got lost. The next press is based on it.
    draft.changedAt = newest.changedAt;
    answers.error = 'Lần lưu trước đã vào sổ. Bấm lại một lần nữa để chắc trạng thái duyệt.';
    return;
  }
  Object.assign(draft, { newer: { question: newest.question, answer: newest.answer }, changedAt: newest.changedAt });
  answers.error = '';
  showAgain();
  toast('Người khác vừa sửa câu này. Đọc lại rồi duyệt');
}

async function save(isApproved) {
  const { draft } = answers;
  if (answers.isBusy) return;
  if (!draft.question.trim()) return toast('Ghi câu hỏi trước nhé');
  if (isApproved && !draft.answer.trim()) return toast('Ghi câu trả lời rồi mới duyệt được');
  if (!(await callServer({ ...draft, basedOn: draft.changedAt, isApproved }))) {
    showNewer(draft);
    return answers.error && toast(answers.error);
  }
  const isStillOpen = answers.draft === draft && ui.view.current === `answer:${draft.id}`;
  if (!isStillOpen) return showAgain(); // another answer is being typed meanwhile
  answers.draft = null;
  ui.view.hist.pop();
  render('answers', 'back');
  toast(isApproved ? 'Đã duyệt. Khách thấy ngay' : 'Đã lưu nháp. Khách chưa thấy');
}

const ACTIONS = {
  open() {
    // The whole private link may be pasted. The code is the part after #.
    answers.code = document.getElementById('team-code').value.trim().split('#').at(-1);
    if (!/^[\x21-\x7e]+$/.test(answers.code)) {
      answers.code = '';
      return toast('Dán link riêng của nhóm vào ô trên');
    }
    return loadAnswers();
  },
  retry: loadAnswers,
  role(value) {
    answers.draft.role = value;
    showAgain();
  },
  approve: () => save(true),
  keepDraft: () => save(false),
};
export const pressAnswer = ({ answer, value }) => ACTIONS[answer](value);

document.addEventListener('input', ({ target }) => {
  if (target.dataset.draft && answers.draft) answers.draft[target.dataset.draft] = target.value;
});
