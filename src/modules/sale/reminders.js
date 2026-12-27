/* Viewings that are close. The agent sends each visitor a short reminder with two presses, instead of writing it by hand.
   Nothing goes out by itself: the free plan has no messages, and an iPhone shows no notice from a website that is not installed. */
import { escapeHtml, icon } from './format.js';
import { pass } from './links.js';
import { book, CURRENT_AGENT, state, TODAY } from './state.js';
import { render, toast } from './view.js';

const { visits } = book;
const REMINDED = 'Đã gửi lời nhắc lịch xem ';
const twoDigits = (number) => String(number).padStart(2, '0');
const dayAfter = (days) => visits.dayText(new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + days));

/** Viewings of today and tomorrow that are still ahead, first one first. now: "2027-01-02T09:30". */
export function comingViewings(customers, now) {
  const lastDay = dayAfter(1);
  return customers
    .filter((customer) => visits.hasViewing(customer) && customer.viewingAt > now && customer.viewingAt.slice(0, 10) <= lastDay)
    .sort((a, b) => a.viewingAt.localeCompare(b.viewingAt));
}

const isReminded = (customer) => customer.hist.some((entry) => entry.note === REMINDED + visits.formatMoment(customer.viewingAt));
const nowText = () => {
  const now = new Date();
  return `${visits.dayText(now)}T${twoDigits(now.getHours())}:${twoDigits(now.getMinutes())}`;
};
const dayName = (moment) => (moment.slice(0, 10) === dayAfter(0) ? 'Hôm nay' : 'Ngày mai');

const TITLE = /^(Anh|Chị|Cô|Chú|Bác|Ông|Bà|Em)(?=\s)/;

/** Reads like the agent wrote it. Someone saved as "Chị Quế" is called "chị", anyone else "mình". */
export function reminderMessage(customer, home, agent) {
  const title = TITLE.exec(customer.name)?.[1].toLowerCase() ?? 'mình';
  const name = customer.name.replace(TITLE, title);
  const [time, day] = visits.formatMoment(customer.viewingAt).split(', ');
  const place = home.meetingPlace ? `ở ${home.meetingPlace[0].toLowerCase()}${home.meetingPlace.slice(1)}` : 'ở căn nhà';
  const answer = customer.viewingState
    ? 'Nếu bận thì đổi giờ ngay trong link em đã gửi.'
    : `Nhờ ${title} bấm "Tôi sẽ tới" trong link em đã gửi. Bận thì đổi giờ cũng ở đó.`;
  return `Chào ${name}, ${dayName(customer.viewingAt).toLowerCase()} (${day}) lúc ${time} ${title} có lịch xem ${home.name}. Em là ${agent}, em đón ${title} ${place}. ${answer}`;
}

export function remindersCard(customers) {
  const coming = comingViewings(customers, nowText());
  if (!coming.length) return '';
  return `<div id="reminders" class="card visit-card"><h2>Lịch xem hôm nay và ngày mai</h2>${coming
    .map((customer) => {
      const home = book.findHome(customer.homeId);
      const [time] = visits.formatMoment(customer.viewingAt).split(', ');
      const head = `<div class="visit-line"><span>${dayName(customer.viewingAt)}, ${time}<br>${escapeHtml(home.name)}</span><b>${escapeHtml(customer.name)}<br>${customer.viewingState ? 'Khách sẽ tới' : 'Khách chưa trả lời'}</b></div>`;
      if (book.wantsNoContact(customer) || book.askedToDelete(customer))
        return `${head}<p>Khách xin đừng nhắn. Lịch vẫn hiện trên màn của khách.</p>`;
      if (state.reminder === customer.id)
        return `${head}<div class="link-part"><p class="link-text">${escapeHtml(reminderMessage(customer, home, CURRENT_AGENT))}</p><button class="btn y" data-remind="send|${customer.id}">Gửi qua Zalo hoặc chép tin</button></div>`;
      return `${head}<button class="btn ${isReminded(customer) ? 'w' : 'y'}" data-remind="write|${customer.id}">${isReminded(customer) ? `${icon('check', 18)}Đã nhắc. Nhắc lại` : 'Nhắc khách'}</button>`;
    })
    .join('')}</div>`;
}

export async function pressReminder(value) {
  const [action, id] = value.split('|');
  const customer = book.findCustomer(id);
  if (action === 'write') {
    state.reminder = id;
    render();
    return;
  }
  const reply = await pass(
    reminderMessage(customer, book.findHome(customer.homeId), CURRENT_AGENT),
    'Đã chép lời nhắc. Dán vào Zalo của khách',
  );
  if (!reply.startsWith('Đã')) return void toast(reply || 'Máy này không chép tự động được. Giữ vào tin để chép');
  if (!isReminded(customer))
    // On the channel "Tự động", like other lines about viewings: a reminder is not a talk with the customer.
    customer.hist.push({
      date: TODAY,
      who: CURRENT_AGENT,
      channel: 'Tự động',
      said: '',
      mood: 0,
      signals: [],
      note: REMINDED + visits.formatMoment(customer.viewingAt),
    });
  state.reminder = '';
  toast(reply);
}
