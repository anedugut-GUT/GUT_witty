/* What each kind of customer sees. All names, prices and dates are invented. */
import {
  answer,
  carerCard,
  facts,
  gallery,
  journey,
  mainButton,
  opinionCard,
  questionList,
  quietButton,
  row,
  status,
  updatedBy,
  visitCard,
} from './parts.js';

const BUYING_STEPS = ['Trao đổi nhu cầu', 'Hẹn xem nhà', 'Xem nhà', 'Đặt cọc', 'Ký giấy tờ', 'Nhận nhà'];
const RENTING_STEPS = ['Trao đổi nhu cầu', 'Hẹn xem', 'Xem căn hộ', 'Đặt cọc, ký hợp đồng', 'Nhận nhà'];

const helpCard = (carer, detail) =>
  `<div class="card raised" id="help">${answer(`Cần giúp, gọi ${carer}`, detail)}${mainButton('call', `Gọi ${carer}`, 'phone', `Bản thật sẽ gọi thẳng cho ${carer}.`)}</div><h3>Hoặc nhờ ${carer} gọi lại về</h3>`;

export const CUSTOMER_TYPES = {
  buyer: {
    name: 'Người mua',
    greeting: 'Chào cô Lan',
    tabs: { visit: ['Lịch hẹn', 'calendar'], home: ['Căn nhà', 'home'], papers: ['Giấy tờ', 'paper'], support: ['Hỗ trợ', 'message'] },
    topPhoto: () => 'house',
    visit: (state) =>
      (state.isAfterVisit
        ? opinionCard(state, 'Cô thấy căn nhà thế nào?', 'Tôi muốn mua căn này', 'Minh sẽ gọi cô nói về giá và giấy tờ.')
        : visitCard(state, {
            title: 'Lịch xem nhà',
            time: 'Thứ Bảy, 9:30',
            place: '02/01 · Gặp ở đầu kiệt 12 Hoa Sen',
            accept: 'Tôi sẽ tới',
            acceptReply: 'Đã báo cho Minh. Hẹn cô thứ Bảy, 9:30.',
            carer: 'Minh',
          })) +
      carerCard('Minh', state.isAfterVisit ? 'Người chăm cô' : 'Đón cô ở đầu kiệt') +
      journey(state, BUYING_STEPS, state.isAfterVisit ? 2 : 1),
    home: (state) =>
      gallery(['house', 'living', 'kitchen', 'bedroom', 'bathroom', 'city']) +
      `<div class="card raised" id="facts">${answer('3,6 tỷ', 'Nhà phố 2 tầng, gần sông Hàn')}${facts([
        ['bed', '3 phòng ngủ'],
        ['bath', '2 vệ sinh'],
        ['compass', 'Hướng Nam'],
        ['car', 'Kiệt xe hơi'],
      ])}${quietButton(state, 'ask-price', 'Hỏi Minh về giá', 'Minh sẽ gọi cô nói về giá.')}</div>`,
    papers: (state) =>
      `<div class="card raised" id="papers-answer">${answer('Chưa nên đặt cọc', 'Đã kiểm 2 trên 3 giấy. Còn chờ quy hoạch.', 'waiting', 'clock')}${updatedBy('Minh', 'hôm nay, 10:20')}</div>
      <div class="card" id="papers-list">${row('map', 'Quy hoạch', 'Phường đang trả lời', status('waiting', 'Đang kiểm'))}${row('paper', 'Sổ hồng', 'Đã xem bản gốc', status('done', 'Xong'))}${row('bank', 'Thế chấp ngân hàng', 'Nhà không thế chấp', status('done', 'Xong'))}</div>
      ${quietButton(state, 'ask-papers', 'Hỏi Minh về giấy tờ', 'Minh sẽ gọi cô nói về giấy tờ.')}`,
    support: (state) =>
      helpCard('Minh', 'Minh trả lời cô trong ngày') +
      questionList(state, [
        ['question-time', 'clock', 'Đổi lịch xem', 'Đã nhận. Minh sẽ gọi để đổi lịch.'],
        ['question-papers', 'paper', 'Giấy tờ nhà', 'Đã nhận. Minh sẽ gọi nói về giấy tờ.'],
        ['question-loan', 'bank', 'Vay tiền', 'Đã nhận. Minh sẽ gọi nói về vay tiền.'],
      ]),
  },
  renter: {
    name: 'Người thuê',
    greeting: 'Chào chị Ngân',
    tabs: { visit: ['Lịch hẹn', 'calendar'], home: ['Căn hộ', 'home'], papers: ['Hợp đồng', 'paper'], support: ['Hỗ trợ', 'message'] },
    topPhoto: (state) => (state.isAfterVisit ? 'studio' : 'apartment'),
    visit: (state) =>
      (state.isAfterVisit
        ? opinionCard(state, 'Chị thấy căn hộ thế nào?', 'Tôi muốn thuê căn này', 'Minh sẽ gửi hợp đồng cho chị đọc trước.')
        : visitCard(state, {
            title: 'Lịch xem căn hộ',
            time: 'Thứ Bảy, 17:00',
            place: '02/01 · Gặp ở sảnh tòa nhà',
            accept: 'Tôi sẽ tới',
            acceptReply: 'Đã báo cho Minh. Hẹn chị thứ Bảy, 17:00.',
            carer: 'Minh',
          })) +
      carerCard('Minh', state.isAfterVisit ? 'Người chăm chị' : 'Chờ chị ở sảnh') +
      journey(state, RENTING_STEPS, state.isAfterVisit ? 2 : 1),
    home: (state) =>
      gallery(['studio', 'bathroom', 'apartment']) +
      `<div class="card raised" id="facts">${answer('7 triệu một tháng', 'Căn hộ gần biển, có sẵn nội thất')}${facts([
        ['bed', '1 phòng ngủ'],
        ['bath', '1 vệ sinh'],
        ['car', 'Chỗ để xe'],
        ['clock', 'Từ 6 tháng'],
      ])}${quietButton(state, 'ask-price', 'Hỏi Minh về giá', 'Minh sẽ gọi chị nói về giá.')}</div>`,
    papers: (state) =>
      `<div class="card raised" id="papers-answer">${answer('Chị chưa cần đóng tiền', 'Xem nhà xong mới tới hợp đồng và tiền cọc.', 'done', 'check')}${updatedBy('Minh', 'hôm nay, 10:20')}</div>
      <div class="card" id="papers-list">${row('paper', 'Căn cước', 'Mang theo khi ký', status('needed', 'Chị cần chuẩn bị'))}${row('edit', 'Hợp đồng thuê', 'Gửi chị đọc trước khi ký', status('later', 'Sau khi xem nhà'))}${row('bank', 'Tiền cọc', 'Đóng khi đã có hợp đồng', status('later', 'Sau khi xem nhà'))}</div>
      ${quietButton(state, 'ask-papers', 'Hỏi Minh về hợp đồng', 'Minh sẽ gọi chị nói về hợp đồng.')}`,
    support: (state) =>
      helpCard('Minh', 'Minh trả lời chị trong ngày') +
      questionList(state, [
        ['question-time', 'clock', 'Đổi lịch xem', 'Đã nhận. Minh sẽ gọi để đổi lịch.'],
        ['question-papers', 'edit', 'Hợp đồng, tiền cọc', 'Đã nhận. Minh sẽ gọi nói về hợp đồng.'],
      ]),
  },
  homeOwner: {
    name: 'Chủ nhà',
    greeting: 'Chào chú Bình',
    tabs: { visit: ['Tin mới', 'calendar'], home: ['Nhà của tôi', 'home'], papers: ['Giấy tờ', 'paper'], support: ['Hỗ trợ', 'message'] },
    topPhoto: () => 'garden-house',
    visit: (state) =>
      visitCard(state, {
        isHomeOwner: true,
        title: 'Có khách muốn xem nhà chú',
        time: 'Chủ nhật, 10:00',
        place: '03/01 · Hà đi cùng khách',
        accept: 'Đồng ý cho xem',
        acceptReply: 'Đã báo cho Hà. Khách tới 10:00 Chủ nhật.',
        carer: 'Hà',
      }) +
      carerCard('Hà', 'Phụ trách nhà của chú') +
      `<h3>Tuần này</h3><div class="card">${row('eye', '3 lượt xem', 'Từ đầu tới nay 8 lượt')}${row('message', 'Khách nói', 'Nhà mát, nhiều cây, bếp hơi nhỏ')}</div>`,
    home: (state) =>
      gallery(['garden-house', 'living', 'kitchen', 'bedroom']) +
      `<div class="card raised" id="facts">${answer('9 triệu một tháng', 'Đang tìm người thuê, 8 lượt xem')}${facts([
        ['home', '3 tầng'],
        ['bed', '3 phòng ngủ'],
        ['bath', '2 vệ sinh'],
        ['clock', 'Đăng 12 ngày'],
      ])}${quietButton(state, 'ask-price', 'Trao đổi với Hà về giá', 'Hà sẽ gọi chú nói về giá.')}</div>`,
    papers: () =>
      `<div class="card raised" id="papers-answer">${answer('Còn thiếu 1 giấy', 'Chú chụp bản vẽ nhà rồi gửi cho Hà.', 'needed', 'alert')}${mainButton('send-drawing', 'Chụp bản vẽ nhà', 'paper', 'Bản thật sẽ mở máy ảnh để chụp.')}${updatedBy('Hà', 'hôm nay, 9:05')}</div>
      <div class="card" id="papers-list">${row('home', 'Bản vẽ nhà', 'Để khách biết rõ căn nhà', status('needed', 'Còn thiếu'))}${row('paper', 'Sổ hồng', 'Đã xem bản gốc', status('done', 'Xong'))}${row('edit', 'Giấy giao cho thuê', 'Chú ký ngày 20/12', status('done', 'Xong'))}</div>`,
    support: (state) =>
      helpCard('Hà', 'Hà trả lời chú trong ngày') +
      questionList(state, [
        ['question-time', 'clock', 'Đổi giờ cho xem nhà', 'Đã nhận. Hà sẽ gọi để đổi giờ.'],
        ['question-papers', 'paper', 'Giấy tờ nhà', 'Đã nhận. Hà sẽ gọi nói về giấy tờ.'],
      ]),
  },
};

/* Guide steps of each tab: which part to point at, icon, title, text. */
export const GUIDES = {
  visit: [
    ['visit', 'calendar', 'Việc quan trọng nằm đây', 'Dòng chữ to nhất là điều cần biết.'],
    ['accept', 'check', 'Bấm nút xanh dương', 'Mỗi màn nhiều nhất một nút như vậy.'],
    ['carer', 'phone', 'Cần hỏi thì bấm Gọi', 'Không cần nhớ số điện thoại.'],
  ],
  home: [
    ['gallery', 'home', 'Vuốt ngang để xem ảnh', 'Có ảnh từng phòng.'],
    ['facts', 'home', 'Giá và số phòng ở đây', 'Muốn hỏi giá thì bấm dòng cuối.'],
  ],
  papers: [
    ['papers-answer', 'paper', 'Đọc dòng này là đủ', 'Dòng chữ to nói việc cần biết nhất.'],
    ['papers-list', 'clock', 'Từng giấy tờ ở dưới', 'Giấy chưa xong nằm trên cùng.'],
  ],
  support: [
    ['help', 'phone', 'Gọi là nhanh nhất', 'Bấm nút xanh dương để gọi.'],
    ['questions', 'message', 'Hoặc chọn việc cần hỏi', 'Người chăm sẽ gọi lại.'],
  ],
};

/* Only one answer of a group can be chosen at a time. */
export const ANSWER_GROUPS = [
  ['accept', 'other-time'],
  ['wants-home', 'needs-time', 'not-suitable'],
  ['question-time', 'question-papers', 'question-loan'],
];
