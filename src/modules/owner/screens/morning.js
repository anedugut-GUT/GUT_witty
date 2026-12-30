import { book, chevron, escapeHtml, topBar } from '../format.js';
import { comingVisits, contracts, training, waitingForOwner } from '../morning.js';
import { icon } from '../../customer/icons.js';
import { runningHomes } from '../running-homes.js';
import { runningHomesCard } from './running-homes.js';

const dayWords = (day) => day.split('-').reverse().slice(0, 2).join('/');
const homeName = (customer) => escapeHtml(book.findHome(customer.homeId).name);

const row = ({ action, title, detail, mark = '', tone = 'inf' }) =>
  `<button class="customer-row" ${action}><span style="min-width:0"><b>${title}</b><br><span class="lb">${detail}</span></span><span style="display:flex;align-items:center;gap:6px;flex:none">${mark ? `<span class="pill ${tone}">${mark}</span>` : ''}${chevron}</span></button>`;
const customerAction = (customer) => `data-go="customer:${customer.id}"`;

const visitRow = ({ customer, isToday, time }) =>
  row({
    action: customerAction(customer),
    title: `${time} · ${homeName(customer)}`,
    detail: `${escapeHtml(customer.name)} · ${escapeHtml(customer.carer)} dẫn${customer.viewingState ? '' : ' · khách chưa trả lời'}`,
    mark: isToday ? 'Hôm nay' : 'Mai',
    tone: isToday ? 'warn' : 'inf',
  });
const contractRow = ({ customer, day, isToday, isMissed }) =>
  row({
    action: customerAction(customer),
    title: escapeHtml(customer.name),
    detail: `${homeName(customer)}${customer.price ? ` · ${book.formatPrice(customer)}` : ''} · ${escapeHtml(customer.carer)} lo`,
    mark: !day ? 'Chưa hẹn ngày ký' : isMissed ? `Quá ngày ${dayWords(day)}` : isToday ? 'Ký hôm nay' : `Ký ${dayWords(day)}`,
    tone: !day || isMissed ? 'sos' : isToday ? 'warn' : 'inf',
  });
const helpRow = ({ name }) =>
  row({
    action: `data-go="coaching:${name}"`,
    title: escapeHtml(name),
    detail: `${book.customersOf(name).filter(book.isOverdue).length} khách trễ hẹn`,
    mark: 'Cần giúp',
    tone: 'sos',
  });
const talkRow = ({ name, time }) =>
  row({ action: `data-go="agent:${name}"`, title: `${time} · ${escapeHtml(name)}`, detail: '30 phút', mark: 'Hôm nay', tone: 'warn' });

const card = (rows, empty) =>
  `<div class="cd" style="padding:2px 12px">${rows.join('') || `<div class="lb" style="padding:12px 0">${empty}</div>`}</div>`;

const PARTS = {
  visits: {
    name: 'Xem nhà',
    picture: 'calendar',
    count: () => comingVisits().filter(({ isToday }) => isToday).length,
    words() {
      const all = comingVisits();
      const [first] = all.filter(({ isToday }) => isToday);
      if (first) return `Sớm nhất ${first.time}, ${homeName(first.customer)}`;
      return all.length ? `Hôm nay trống. Mai có ${all.length} lịch` : 'Chưa có lịch xem hôm nay và mai';
    },
    show: () => card(comingVisits().map(visitRow), 'Chưa có lịch xem hôm nay và mai.'),
  },
  signing: {
    name: 'Ký và duyệt',
    picture: 'paper',
    count: () => contracts().length + waitingForOwner().papers.length + waitingForOwner().requests.length,
    words() {
      const all = contracts();
      const { papers, requests } = waitingForOwner();
      const withoutDay = all.filter(({ day }) => !day).length;
      return (
        [
          all.length - withoutDay && `${all.length - withoutDay} căn có ngày ký`,
          withoutDay && `${withoutDay} khách cọc chưa hẹn ngày ký`,
          papers.length && `${papers.length} căn chờ xem giấy tờ`,
          requests.length && `${requests.length} việc chờ bạn duyệt`,
        ]
          .filter(Boolean)
          .join(', ') || 'Không có gì chờ bạn'
      );
    },
    show() {
      const { papers, requests } = waitingForOwner();
      return `${card(contracts().map(contractRow), 'Không có hợp đồng nào trong bảy ngày tới.')}
 ${papers.length ? `<button class="go" data-go="paperCheck">Xem giấy tờ ${papers.length} căn</button>` : ''}
 ${requests.length ? `<div class="cd"><b>${requests.length} việc chờ bạn duyệt</b>${requests.map(({ text }) => `<div style="padding:6px 0">${escapeHtml(text)}</div>`).join('')}<button class="go ghost" data-tab="overview">Trả lời ở Tổng quan</button></div>` : ''}`;
    },
  },
  running: {
    name: 'Nhà đang lo',
    picture: 'home',
    count: () => runningHomes().filter(({ isUrgent }) => isUrgent).length,
    words() {
      const all = runningHomes();
      const homestays = new Set(all.filter(({ customer }) => customer.line === 'HS').map(({ customer }) => customer.id)).size;
      const rented = new Set(all.filter(({ customer }) => customer.line === 'CT').map(({ customer }) => customer.id)).size;
      return (
        [homestays && `${homestays} homestay có việc`, rented && `${rented} nhà thuê có việc`].filter(Boolean).join(', ') ||
        'Homestay và nhà thuê đều ổn'
      );
    },
    show: () => runningHomesCard(),
  },
  team: {
    name: 'Đội sale',
    picture: 'check',
    count: () => training().planned.length + training().needHelp.length,
    words() {
      const { planned, needHelp } = training();
      return (
        [
          planned.length && `Hôm nay kèm ${planned.map(({ name }) => name).join(', ')}`,
          needHelp.length && `${needHelp.length} sale cần giúp, chưa hẹn`,
        ]
          .filter(Boolean)
          .join('. ') || 'Cả đội đang giữ nhịp tốt'
      );
    },
    show: () => card([...training().planned.map(talkRow), ...training().needHelp.map(helpRow)], 'Cả đội đang giữ nhịp tốt.'),
  },
};

export const morningCard = () =>
  `<div class="cd task-list" id="morning">${Object.entries(PARTS)
    .map(
      ([part, { name, picture, count, words }]) =>
        `<button class="task-row" data-go="morning:${part}"><span class="round ${count() ? 'warn' : 'inf'}">${count() || icon(picture, 22)}</span><b class="task-text">${name}<small class="calm">${words()}</small></b>${chevron}</button>`,
    )
    .join('')}</div>`;

export const morningScreen = (part) => `${topBar(PARTS[part].name)}<div class="body">${PARTS[part].show()}</div>`;
