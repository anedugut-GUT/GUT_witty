/* What customers see and press on their own links, as the company owner sees it: presses, papers, answers. */
import { ROLE_NAMES, isOwnerSignedIn, openDraft } from '../answers.js';
import { book, chevron, escapeHtml, formatDay, topBar } from '../format.js';
import { ui } from '../state.js';

const { visits } = book;
const SHOWN = 6;

const dayName = (date) => (+date === +book.TODAY ? 'Hôm nay' : formatDay(date));
const row = (target, title, text, side) =>
  `<button class="own-row" data-go="${target}"><span><b>${escapeHtml(title)}</b>${escapeHtml(text)}</span><span class="own-side">${side}${chevron}</span></button>`;
const list = (title, rows, emptyText) =>
  `<div class="sec">${title}</div><div class="cd own-list">${(ui.filters.showAll ? rows : rows.slice(0, SHOWN)).join('') || `<p>${emptyText}</p>`}</div>`;

const customerPresses = () =>
  visits
    .recentPresses(book.CUSTOMERS, 'Khách')
    .map(({ customer, entry }) =>
      row(`customer:${customer.id}`, customer.name, `${visits.pressText(entry)}. ${customer.carer} chăm`, dayName(entry.date)),
    );
/** Opening times are in the history of the home, answers to an offer in that of the customer. */
const homePresses = () =>
  [
    ...visits.recentHomePresses(book.HOMES),
    ...visits.recentPresses(book.CUSTOMERS, 'Chủ nhà').map(({ customer, entry }) => ({ home: book.findHome(customer.homeId), entry })),
  ]
    .filter(({ home }) => home.id)
    .sort((a, b) => b.entry.date - a.entry.date)
    .map(({ home, entry }) => row(`home:${home.id}`, home.name, visits.ownPress(entry), dayName(entry.date)));

/** Wishes about their own data. They never leave this list by themselves: the law and the person both wait for an answer. */
function openRequestsCard() {
  const open = book.requests.listOpenRequests(book.CUSTOMERS, book.HOMES);
  if (!open.length) return '';
  return `<div class="sec">Xin sửa hoặc xóa thông tin · ${open.length}</div>${open
    .map(
      ({ target, row: { name }, words, date, day, isHome }) =>
        `<div class="cd own-list"><b>${escapeHtml(name)}</b><p>${isHome ? 'Chủ nhà' : 'Khách'} ${words}. ${dayName(date)}.</p>
  <div class="own-foot"><button class="go ghost" data-go="${target}">Xem hồ sơ</button><button class="go ghost" data-handled="${target}|${words}|${day}">Đã xử lý xong</button></div></div>`,
    )
    .join('')}`;
}

/** Homes a customer can already see whose papers are not done, the ones with a problem and the most customers first. */
const homesWithOpenPapers = () =>
  visits
    .homesOnOffer()
    .filter((home) => home.step >= 2)
    .map((home) => ({ home, papers: visits.openPapers(home), waiting: book.customersOfHome(home.id).filter(book.isActive).length }))
    .filter(({ papers }) => papers.length)
    .sort(
      (a, b) =>
        b.papers.filter((paper) => paper.isProblem).length - a.papers.filter((paper) => paper.isProblem).length || b.waiting - a.waiting,
    );

const paperRow = ({ home, papers, waiting }) => {
  const problems = papers.filter((paper) => paper.isProblem);
  const pill = problems.length ? '<span class="pill sos">Đang vướng</span>' : '<span class="pill warn">Chưa xong</span>';
  return row(
    `home:${home.id}`,
    home.name,
    `${papers.map((paper) => paper.name).join(', ')}${waiting ? `. ${waiting} khách đang xem` : ''}`,
    pill,
  );
};

/** One line on the first screen. */
export const customerScreensRow = () =>
  `<button class="row rs" id="customer-screens" data-go="customerScreens"><span class="own-list"><b>Khách tự xem trên link</b><br>${customerPresses().length} khách vừa tự bấm · ${homesWithOpenPapers().length} căn giấy chưa xong</span>${chevron}</button>`;

export function customerScreensScreen() {
  const presses = customerPresses();
  const papers = homesWithOpenPapers();
  const ofHomeOwners = homePresses();
  const isLong = Math.max(presses.length, ofHomeOwners.length, papers.length) > SHOWN;
  return `${topBar('Khách tự xem trên link')}<div class="body">
  <button class="go" data-go="answers">Duyệt câu trả lời cho khách</button>
  ${openRequestsCard()}
  ${list('Khách vừa tự bấm', presses, 'Ba ngày qua chưa có khách nào tự bấm.')}
  ${list('Chủ nhà vừa tự bấm', ofHomeOwners, 'Ba ngày qua chưa có chủ nhà nào tự bấm.')}
  ${list(`Giấy chưa xong · ${papers.length} căn`, papers.map(paperRow), 'Căn nào cũng xong giấy.')}
  ${isLong ? `<button class="go ghost own-more" data-show-all>${ui.filters.showAll ? 'Thu gọn' : 'Xem hết'}</button>` : ''}</div>`;
}

/** On one home: what the customer reads about each paper. Only the owner lifts a mortgage. */
export function papersCard(home) {
  if (home.line === 'HS' || home.step < 2 || home.step >= 4) return '';
  const papers = [
    ['Sổ hồng', home.papersSeen === 'Có' ? 'Đã xem bản gốc' : '', home.papersCheckedOn],
    ...(home.line === 'MB'
      ? [
          ['Quy hoạch', home.planningStatus, home.planningCheckedOn],
          ['Thế chấp', home.mortgage, home.mortgageCheckedOn],
        ]
      : []),
  ];
  const isMortgaged = home.line === 'MB' && home.mortgage === 'Đang thế chấp';
  return `<div class="cd own-list"><b>Giấy tờ khách đang thấy</b>${papers
    .map(([name, state, day]) => {
      const date = !/^(Chưa|Đang chờ)/.test(state) && /^(\d+)-(\d+)-(\d+)$/.exec(day ?? ''); // nothing was checked yet
      return `<div class="own-line"><span>${name}</span><b>${state ? escapeHtml(state) : 'Chưa có thông tin này'}${state && date ? ` · ${date[3]}/${date[2]}` : ''}</b></div>`;
    })
    .join('')}
  ${
    isMortgaged
      ? `<p>Đang thế chấp thì chưa sale nào nhận cọc được.</p>${
          ui.askedMortgage === home.id
            ? `<p><b>Bạn đã cầm giấy giải chấp của ngân hàng chưa?</b> Bấm Đúng thì sale nhận cọc lại được ngay.</p><button class="go ghost" data-mortgage="${home.id}|Đã giải chấp">Đúng, tôi đã xem giấy</button><button class="go ghost" data-lift="">Chưa</button>`
            : `<button class="go ghost" data-lift="${home.id}">Ngân hàng đã giải chấp</button>`
        }`
      : ''
  }</div>`;
}

const answerCard = (item) =>
  `<div class="cd own-list"><b>${escapeHtml(item.question)}</b><p class="own-answer">${item.answer ? escapeHtml(item.answer) : 'Chưa có câu trả lời.'}</p>
  <div class="own-foot"><span class="pill ${item.isApproved ? 'inf' : 'warn'}">${item.isApproved ? 'Khách đang thấy' : 'Chưa duyệt, khách chưa thấy'}</span><button class="go ghost" data-go="answer:${escapeHtml(item.id)}">${item.isApproved ? 'Sửa' : 'Xem và duyệt'}</button></div></div>`;

export function answersScreen() {
  const { items, error, isBusy, code } = ui.answers;
  const problem = error ? `<div class="cd own-list warn" role="alert"><p>${escapeHtml(error)}</p></div>` : '';
  if (!items && !code && !isOwnerSignedIn()) {
    return `${topBar('Câu trả lời cho khách')}<div class="body">${problem}<div class="cd own-list"><b>Chỉ nhóm mình mở được phần này</b>
    <p>Chưa bật đăng nhập, nên dán link riêng của nhóm vào đây. Link chỉ giữ tới khi đóng trang.</p>
    <label for="team-code">Link riêng của nhóm</label><input class="own-field" id="team-code" type="password" autocomplete="off">
    <button class="go" data-answer="open">Mở</button></div></div>`;
  }
  if (!items) {
    return `${topBar('Câu trả lời cho khách')}<div class="body">${problem || '<div class="cd own-list" role="status"><p>Đang mở…</p></div>'}${error && !isBusy ? '<button class="go" data-answer="retry">Thử lại</button>' : ''}</div>`;
  }
  const waiting = items.filter((item) => !item.isApproved).length;
  return `${topBar('Câu trả lời cho khách')}<div class="body">${problem}<h1 class="h1">${waiting ? `${waiting} câu chờ duyệt` : 'Câu nào cũng đã duyệt'}</h1>
  ${Object.entries(ROLE_NAMES)
    .map(([role, name]) => [name, items.filter((item) => item.role === role).sort((a, b) => a.isApproved - b.isApproved)])
    .filter(([, ofRole]) => ofRole.length)
    .map(([name, ofRole]) => `<div class="sec">${name} hỏi</div>${ofRole.map(answerCard).join('')}`)
    .join('')}
  <button class="go ghost" data-go="answer:">Thêm câu mới</button></div>`;
}

export function answerScreen(id) {
  openDraft(id);
  const { draft } = ui.answers;
  return `${topBar(id ? 'Sửa câu trả lời' : 'Thêm câu mới')}<div class="body"><div class="cd own-list">
  ${
    id
      ? `<p>${ROLE_NAMES[draft.role]} hỏi</p>`
      : `<b>Ai hỏi câu này?</b><div class="chips">${Object.entries(ROLE_NAMES)
          .map(
            ([role, name]) =>
              `<button data-answer="role" data-value="${role}" class="${role === draft.role ? 'on' : ''}" aria-pressed="${role === draft.role}">${name}</button>`,
          )
          .join('')}</div>`
  }
  ${draft.newer ? `<div class="own-newer" role="alert"><b>Người khác vừa sửa câu này thành:</b><p class="own-answer">${escapeHtml(draft.newer.question)}\n${escapeHtml(draft.newer.answer)}</p>Bấm duyệt thì chữ của bạn ở dưới thay bản đó.</div>` : ''}
  <label for="draft-question">Câu hỏi</label><input class="own-field" id="draft-question" data-draft="question" maxlength="200" value="${escapeHtml(draft.question)}">
  <label for="draft-answer">Câu trả lời</label><textarea class="own-field" id="draft-answer" data-draft="answer" maxlength="1000" rows="6">${escapeHtml(draft.answer)}</textarea></div>
  <button class="go" data-answer="approve">Duyệt, hiện cho khách</button>
  <button class="go ghost" data-answer="keepDraft">${draft.isApproved ? 'Lưu và thôi hiện cho khách' : 'Lưu nháp, chưa hiện'}</button></div>`;
}
