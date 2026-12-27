/* Lines that stand on the page of a customer and on the page of a home owner. */
import { formatDate } from './moments.js';
import { askTwice, bill, parts, quiet, second, tone } from './pieces.js';
import { plainText } from './link.js';

export const addressPart = (home) => ({
  id: 'place',
  iconName: 'pin',
  title: 'Vị trí',
  value: home.frontage || home.district || '',
  body: `${bill([
    ['Khu', home.district],
    ['Đường vào', home.frontage],
    ['Số tầng', home.floors],
    ['Hướng nhà', home.direction],
    ['Nội thất', home.furniture],
  ])}${home.district ? `<a class="second-button" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${plainText(home.district)}, Việt Nam`)}" target="_blank" rel="noopener">Mở bản đồ khu này</a>` : '<p>Chưa ghi khu vực.</p>'}`,
});

/** The agent, and the questions the company answered. */
export const peopleParts = ({ agent, answers = [] }) => [
  ...answers.map(({ id, question, answer }) => ({
    id: `question-${id}`,
    iconName: 'help',
    title: question,
    body: `<p class="typed">${answer}</p>`,
  })),
  ...(agent
    ? [
        {
          id: 'agent',
          iconName: 'phone',
          title: 'Người lo cho bạn',
          value: agent,
          body: `<p>${agent} đi cùng bạn từ lúc xem nhà tới khi nhận chìa khóa. Cần gì thì gọi số đã gửi link này.</p>`,
        },
      ]
    : []),
];

/** What the law lets everybody ask about their own data. */
export function myDataParts(state, { requests }) {
  if (!requests) return '';
  const ask = (request) => ({ action: 'askAboutMyData', request });
  const sent = (day, text) => `${tone('done', `Đã gửi ngày ${formatDate(day)}`)}<p class="soft">${text}</p>`;
  const contact = requests.stopContact
    ? `<p>Công ty sẽ không gọi và nhắn nữa. Link này vẫn dùng được, lịch hẹn không đổi.</p>${quiet('allow-contact', 'Cho công ty liên hệ lại', ask('allowContact'))}`
    : `<p>Sale không gọi, không nhắn. Bạn vẫn xem được mọi thứ ở đây.</p>${second('stop-contact', 'Đừng gọi và nhắn cho tôi', ask('stopContact'))}`;
  const correct = requests.correct
    ? sent(requests.correct, 'Công ty sẽ hỏi bạn chỗ nào cần sửa.')
    : `<p>Tên, số điện thoại hay nhu cầu bị ghi sai.</p>${second('correct-data', 'Xin sửa thông tin', ask('correct'))}`;
  const remove = requests.delete
    ? sent(requests.delete, 'Công ty xem lại rồi xóa. Giấy tờ luật buộc giữ thì công ty nói rõ lý do.')
    : askTwice(
        state,
        'delete-data',
        'Xin xóa thông tin của tôi',
        'Xóa xong, công ty không giúp bạn tìm nhà tiếp được. Gửi yêu cầu xóa?',
        'Gửi yêu cầu xóa',
        ask('delete'),
      );
  return `<h3 class="group-title">Thông tin của bạn</h3>${parts(state, [
    { id: 'data-contact', iconName: 'phone', title: 'Đừng gọi cho tôi', value: requests.stopContact ? 'Đang bật' : 'Tắt', body: contact },
    { id: 'data-correct', iconName: 'edit', title: 'Sửa tên, số điện thoại', value: requests.correct ? 'Đã gửi' : '', body: correct },
    {
      id: 'data-delete',
      iconName: 'alert',
      title: 'Xóa thông tin của tôi',
      value: requests.delete ? 'Đã gửi' : '',
      body: `${remove}<p class="soft"><a href="/privacy" target="_blank">Công ty giữ gì và ai xem được</a></p>`,
    },
  ])}`;
}
