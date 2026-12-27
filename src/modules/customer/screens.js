/* What each kind of customer sees. All names, prices and dates are invented.
   The answer to a question stands on the screen itself. A person is the last choice, not the first. */
import {
  answer,
  bill,
  carerCard,
  chips,
  expandableList,
  facts,
  gallery,
  journey,
  loanCalculator,
  mainButton,
  opinionCard,
  priceOffer,
  quietButton,
  status,
  updatedAt,
  visitCard,
  visitTime,
} from './parts.js';
import { comparison, cardPart, sunItem } from './extras.js';
import { buyingCosts, depositAdvice, formatMoney } from './rules.js';
import { BUYING_STEPS, RENTING_STEPS } from './steps.js';

export const HOME_PRICE = 3600;
const MONTHLY_RENT = 7;
const SAMPLE_DAY = '2026-12-27';
const doneOf3 = (count) => Array.from({ length: 3 }, (_, index) => ({ state: index < count ? 'done' : 'waiting' }));

const BUYER_HOMES = {
  mine: {
    name: 'Nhà phố gần sông Hàn',
    price: HOME_PRICE,
    area: 72,
    rooms: 3,
    toilet: 2,
    direction: 'Nam',
    frontage: 'Ô tô vào tận nhà',
    papers: doneOf3(2),
  },
  others: [
    {
      name: 'Nhà 3 tầng, nhiều cây',
      price: 3800,
      area: 85,
      rooms: 4,
      toilet: 3,
      direction: 'Đông',
      frontage: 'Hẻm xe máy',
      papers: doneOf3(3),
    },
    { name: 'Căn hộ gần biển', price: 3200, area: 64, rooms: 2, toilet: 2, direction: 'Tây', frontage: '', papers: doneOf3(1) },
  ],
};

/** The picture for the family, for the two samples who choose a home. */
export const SAMPLE_CARDS = {
  buyer: {
    code: '',
    price: formatMoney(HOME_PRICE),
    title: BUYER_HOMES.mine.name,
    photoNote: 'Ảnh minh họa, chưa phải nhà thật',
    facts: [
      ['72 m²', 'diện tích đất'],
      ['3', 'phòng ngủ'],
      ['2', 'nhà vệ sinh'],
      ['Nam', 'hướng nhà'],
    ],
    papers: { text: 'Đã kiểm 2 trên 3 giấy', isDone: false },
    visit: '',
    footer: 'Bản mẫu, số liệu là giả định.',
  },
  renter: {
    code: '',
    price: '7 triệu một tháng',
    title: 'Căn hộ gần biển, có sẵn nội thất',
    photoNote: 'Ảnh minh họa, chưa phải nhà thật',
    facts: [
      ['1', 'phòng ngủ'],
      ['1', 'nhà vệ sinh'],
      ['Có', 'chỗ để xe'],
      ['6 tháng', 'thuê ít nhất'],
    ],
    papers: null,
    visit: '',
    footer: 'Bản mẫu, số liệu là giả định.',
  },
};

export const HOME_PAPERS = [
  {
    id: 'paper-planning',
    iconName: 'map',
    name: 'Quy hoạch',
    title: 'Đất có bị làm đường không?',
    status: 'waiting',
    detail: 'Giấy quy hoạch, có ngày 05/01',
    body: 'Đã gửi hỏi phường ngày 26/12. Đất sắp làm đường thì nhà có thể bị lấy lại một phần. Có kết quả là hiện ngay tại đây.',
  },
  {
    id: 'paper-title',
    iconName: 'paper',
    name: 'Sổ hồng',
    title: 'Sổ hồng đúng tên chủ nhà',
    status: 'done',
    detail: 'Đã xem bản gốc ngày 24/12',
    body: 'Người bán đúng là chủ nhà. Diện tích ghi trên sổ là 72 m².',
  },
  {
    id: 'paper-mortgage',
    iconName: 'bank',
    name: 'Thế chấp ngân hàng',
    title: 'Nhà không nợ ngân hàng',
    status: 'done',
    detail: 'Đã tra ngày 24/12',
    body: 'Chủ nhà không đem nhà đi vay (không thế chấp). Mua xong, ngân hàng không lấy lại được.',
  },
];
/* The company takes deposits with its own form and into its own account, so anything else is a warning sign. */
const safeDeposit = (condition) => ({
  id: 'safe-deposit',
  iconName: 'alert',
  title: 'Đặt cọc sao cho an toàn',
  detail: '3 điều cần nhớ',
  body: `<ul><li>${condition}</li><li>Chỉ chuyển vào tài khoản đứng tên công ty, và nhận phiếu cọc của công ty.</li><li>Ai xin chuyển vào tài khoản riêng hoặc giục cọc gấp thì đừng chuyển. Gọi công ty hỏi lại.</li></ul>`,
});
/* One sentence for every place that talks about getting the rent deposit back. */
const DEPOSIT_RETURN = 'Trả nhà đúng hạn, hoặc báo trước 30 ngày, và nhà không hư hỏng thì được trả đủ cọc.';
const PAPER_STATUS_TEXT = { done: 'Xong', waiting: 'Đang kiểm' };

const privacyQuestion = (carer) => ({
  id: 'question-privacy',
  iconName: 'eye',
  title: 'Ai thấy số điện thoại của tôi?',
  body: `Khi chạy thật: chỉ ${carer} và chủ công ty, mỗi lần xem số đều được ghi lại. <a href="/privacy" target="_top">Đọc chính sách dữ liệu</a>`,
});
const questionScreen = (state, carer, questions) =>
  `<div class="card raised">${answer('Có trả lời ngay', 'Bấm vào câu hỏi, không cần chờ ai.')}</div>
  ${expandableList(state, 'questions', [...questions, privacyQuestion(carer)])}
  <h3>Vẫn cần người thật?</h3>${carerCard(carer, 'Gặp người thật, trả lời trong ngày')}`;

/* The visits stand apart from the screens because the calendar and the message to the family need them too. */
export const VISITS = {
  buyer: {
    title: 'Lịch xem nhà',
    place: 'Gặp ở đầu kiệt (hẻm) 12 Hoa Sen',
    accept: 'Tôi sẽ tới',
    cancel: 'Không đi được, hủy lịch',
    cancelReply: 'Đã hủy lịch. Muốn xem lại thì chọn giờ mới.',
    acceptReply: 'Đã giữ lịch cho cô:',
    times: [
      ['Thứ Bảy, 9:30', '02/01', '2027-01-02T09:30'],
      ['Thứ Bảy, 15:00', '02/01', '2027-01-02T15:00'],
      ['Chủ nhật, 9:00', '03/01', '2027-01-03T09:00'],
      ['Thứ Hai, 17:30', '04/01', '2027-01-04T17:30'],
    ],
  },
  renter: {
    title: 'Lịch xem căn hộ',
    place: 'Gặp ở sảnh tòa nhà',
    accept: 'Tôi sẽ tới',
    cancel: 'Không đi được, hủy lịch',
    cancelReply: 'Đã hủy lịch. Muốn xem lại thì chọn giờ mới.',
    acceptReply: 'Đã giữ lịch cho chị:',
    times: [
      ['Thứ Bảy, 17:00', '02/01', '2027-01-02T17:00'],
      ['Chủ nhật, 10:00', '03/01', '2027-01-03T10:00'],
      ['Chủ nhật, 17:00', '03/01', '2027-01-03T17:00'],
      ['Thứ Hai, 18:00', '04/01', '2027-01-04T18:00'],
    ],
  },
  homeOwner: {
    isHomeOwner: true,
    title: 'Có khách muốn xem nhà chú',
    place: 'Hà đi cùng khách',
    accept: 'Đồng ý cho xem',
    cancel: 'Không cho xem lần này',
    cancelReply: 'Đã báo khách. Muốn cho xem lại thì chọn giờ mới.',
    acceptReply: 'Đã báo khách:',
    inviteReply: 'Đã mời khách giờ mới:',
    // The last number is the opening time it belongs to. The first visit is the one the customer asked for.
    times: [
      ['Chủ nhật, 10:00', '03/01', '2027-01-03T10:00', 2],
      ['Thứ Bảy, 9:00', '02/01', '2027-01-02T09:00', 0],
      ['Thứ Bảy, 15:00', '02/01', '2027-01-02T15:00', 1],
      ['Chủ nhật, 15:00', '03/01', '2027-01-03T15:00', 3],
    ],
  },
};

const SIGNING_TIMES = [
  ['Thứ Hai, 9:00', '04/01'],
  ['Thứ Hai, 17:30', '04/01'],
];
/* The contract tab of a renter follows the wish: nothing to do, choose a time to sign, or signing is arranged. */
function contractAnswer(state) {
  if (!state.chosen.has('wants-home'))
    return answer('Chị chưa cần đóng tiền', 'Xem nhà xong mới tới hợp đồng và tiền cọc.', 'done', 'check');
  const bring = `Mang căn cước và ${formatMoney(MONTHLY_RENT)} tiền cọc.`;
  const signing = SIGNING_TIMES.find((time, index) => state.chosen.has(`sign-${index}`));
  if (signing)
    return `${status('done', 'Đã hẹn ký hợp đồng')}${visitTime(...signing)}<p>Tại văn phòng công ty. ${bring}</p>
    <button class="quiet-button" id="undo-signing" data-undo="sign-0">Đổi giờ ký</button>`;
  return `${answer('Chọn giờ ký hợp đồng', `Đọc các điều chính ở dưới trước. ${bring}`)}${chips(
    SIGNING_TIMES.map(([time, date], index) => ({
      id: `sign-${index}`,
      text: `<small>${time.split(', ')[0]}, ${date}</small> <span class="number">${time.split(', ')[1]}</span>`,
      isChosen: false,
      data: `data-choose="sign-${index}" data-reply="Đã hẹn ký hợp đồng: ${time}."`,
    })),
  )}`;
}

export const CUSTOMER_TYPES = {
  buyer: {
    name: 'Người mua',
    greeting: 'Chào cô Lan',
    tabs: { visit: ['Lịch hẹn', 'calendar'], home: ['Căn nhà', 'home'], papers: ['Giấy tờ', 'paper'], support: ['Hỏi đáp', 'message'] },
    topPhoto: () => 'house',
    visit: (state) =>
      state.isAfterVisit
        ? opinionCard(state, {
            question: 'Cô thấy căn nhà thế nào?',
            wish: 'Tôi muốn mua căn này',
            wishReply: 'Đã báo công ty. Đủ giấy tờ là hiện bước đặt cọc',
            matches: [
              [
                'garden-house',
                '3,8 tỷ',
                'Nhà 3 tầng, nhiều cây',
                [
                  ['Chủ nhật, 9:00', '03/01'],
                  ['Chủ nhật, 16:00', '03/01'],
                ],
              ],
              [
                'apartment',
                '3,2 tỷ',
                'Căn hộ 2 phòng ngủ, gần biển',
                [
                  ['Thứ Hai, 9:00', '04/01'],
                  ['Thứ Hai, 17:00', '04/01'],
                ],
              ],
            ],
          }) + journey(state, BUYING_STEPS, 2)
        : visitCard(state, VISITS.buyer) +
          expandableList(state, 'preparation', [
            {
              id: 'before-visit',
              iconName: 'clock',
              title: 'Cần biết trước khi đi',
              detail: 'Chỗ để xe, thời gian, người đón',
              body: 'Xem khoảng 30 phút. Để xe máy trước nhà, ô tô đậu ở đầu kiệt. Minh đứng đón ở đó. Cô không cần mang giấy tờ.',
            },
          ]) +
          journey(state, BUYING_STEPS, 1),
    home: (state) => {
      const costs = buyingCosts(HOME_PRICE);
      return (
        gallery(['house', 'living', 'kitchen', 'bedroom', 'bathroom', 'city']) +
        `<div class="card raised" id="facts">${answer('3,6 tỷ', 'Nhà phố gần sông Hàn, 50 triệu một m²')}${facts([
          ['map', '72 m²', 'diện tích đất'],
          ['home', '2', 'tầng'],
          ['bed', '3', 'phòng ngủ'],
          ['bath', '2', 'nhà vệ sinh'],
          ['compass', 'Nam', 'hướng nhà'],
          ['car', 'Ô tô', 'vào tận nhà'],
        ])}</div>` +
        expandableList(state, 'home-answers', [
          {
            id: 'total-cost',
            iconName: 'paper',
            title: 'Tổng tiền cần có',
            detail: `Khoảng ${formatMoney(costs.total)}`,
            body:
              bill([
                ['Giá nhà', formatMoney(HOME_PRICE)],
                ['Thuế sang tên 0,5% (lệ phí trước bạ)', formatMoney(costs.registration)],
                ['Phí làm hợp đồng (công chứng)', formatMoney(costs.notary)],
                ['Tổng', formatMoney(costs.total), 'total'],
              ]) + '<p class="soft">Số ước tính, chưa gồm phí làm hồ sơ.</p>',
          },
          {
            id: 'loan-question',
            iconName: 'bank',
            title: 'Nếu vay ngân hàng',
            detail: 'Tự tính tiền trả mỗi tháng',
            body: loanCalculator(state, HOME_PRICE),
          },
          ...sunItem(state, BUYER_HOMES.mine, SAMPLE_DAY),
          ...comparison(state, BUYER_HOMES),
          {
            id: 'nearby',
            iconName: 'pin',
            title: 'Quanh nhà có gì',
            detail: 'Chợ, trường học, sông Hàn',
            body: bill([
              ['Chợ', '400 m'],
              ['Trường tiểu học', '600 m'],
              ['Sông Hàn', '900 m'],
            ]),
          },
          {
            id: 'price-offer',
            iconName: 'edit',
            title: 'Muốn trả giá khác',
            detail: state.offer.step === 'sent' ? `Đã gửi ${formatMoney(state.offer.millions)}` : 'Chủ nhà còn bớt giá được',
            body: priceOffer(state.offer),
          },
        ]) +
        cardPart(state, SAMPLE_CARDS.buyer)
      );
    },
    papers: (state) => {
      const advice = depositAdvice(HOME_PAPERS);
      return `<div class="card raised" id="papers-answer">${answer(advice.text, advice.detail, advice.isReady ? 'done' : 'waiting', advice.isReady ? 'check' : 'clock')}${updatedAt('hôm nay, 10:20')}</div>
      ${expandableList(
        state,
        'papers-list',
        HOME_PAPERS.map((paper) => ({ ...paper, statusLine: status(paper.status, PAPER_STATUS_TEXT[paper.status]) })),
      )}${expandableList(state, 'deposit-safety', [safeDeposit('Đủ cả 3 giấy ở trên mới đặt cọc.')])}`;
    },
    support: (state) =>
      questionScreen(state, 'Minh', [
        {
          id: 'question-deposit',
          iconName: 'paper',
          title: 'Khi nào được đặt cọc?',
          body: 'Khi cả 3 giấy ở mục Giấy tờ đều ghi Xong. Trước lúc đó, công ty không nhận cọc.',
        },
        {
          id: 'question-deposit-payment',
          iconName: 'bank',
          title: 'Cọc bao nhiêu, đưa cho ai?',
          body: 'Số tiền do hai bên thống nhất, ghi trong phiếu cọc. Chỉ chuyển vào tài khoản đứng tên công ty. Chưa có phiếu thì chưa đưa tiền.',
        },
        {
          id: 'question-deposit-return',
          iconName: 'edit',
          title: 'Có lấy lại cọc được không?',
          body: 'Theo luật, cô đổi ý thì mất cọc. Chủ nhà đổi ý thì trả lại cọc và đền thêm một khoản bằng tiền cọc. Phiếu cọc ghi khác thì theo phiếu. Cô nên yêu cầu ghi rõ: giấy tờ có vấn đề thì được trả đủ cọc.',
        },
        {
          id: 'question-loan',
          iconName: 'bank',
          title: 'Tôi vay được không?',
          body: 'Mở mục Căn nhà, bấm "Nếu vay ngân hàng" để tính thử. Ngân hàng là nơi quyết định cho vay.',
        },
        {
          id: 'question-stop',
          iconName: 'alert',
          title: 'Tôi không mua nữa thì sao?',
          body: 'Chưa đi xem: bấm "Đổi giờ khác" rồi chọn hủy lịch. Đã xem: bấm "Không hợp". Cả hai ở mục Lịch hẹn, không ai gọi giục cô.',
        },
      ]),
  },
  renter: {
    name: 'Người thuê',
    greeting: 'Chào chị Ngân',
    tabs: { visit: ['Lịch hẹn', 'calendar'], home: ['Căn hộ', 'home'], papers: ['Hợp đồng', 'paper'], support: ['Hỏi đáp', 'message'] },
    topPhoto: (state) => (state.isAfterVisit ? 'studio' : 'apartment'),
    visit: (state) =>
      state.isAfterVisit
        ? opinionCard(state, {
            question: 'Chị thấy căn hộ thế nào?',
            wish: 'Tôi muốn thuê căn này',
            wishReply: 'Đã báo công ty. Chọn giờ ký ở mục Hợp đồng',
            matches: [
              [
                'bedroom',
                '6,5 triệu một tháng',
                '1 phòng ngủ, gần chợ',
                [
                  ['Chủ nhật, 10:00', '03/01'],
                  ['Chủ nhật, 17:00', '03/01'],
                ],
              ],
              [
                'living',
                '8 triệu một tháng',
                '2 phòng ngủ, gần biển',
                [
                  ['Thứ Hai, 10:00', '04/01'],
                  ['Thứ Hai, 18:00', '04/01'],
                ],
              ],
            ],
          }) + journey(state, RENTING_STEPS, 2)
        : visitCard(state, VISITS.renter) +
          expandableList(state, 'preparation', [
            {
              id: 'before-visit',
              iconName: 'clock',
              title: 'Cần biết trước khi đi',
              detail: 'Chỗ để xe, thời gian, người đón',
              body: 'Xem khoảng 20 phút. Gửi xe ở hầm B1. Minh chờ ở sảnh. Chị chưa cần mang giấy tờ hay tiền.',
            },
          ]) +
          journey(state, RENTING_STEPS, 1),
    home: (state) =>
      gallery(['studio', 'bathroom', 'apartment']) +
      `<div class="card raised" id="facts">${answer('7 triệu một tháng', 'Căn hộ gần biển, có sẵn bàn ghế, giường tủ. Thêm khoảng 620 nghìn phí mỗi tháng.')}${facts(
        [
          ['bed', '1', 'phòng ngủ'],
          ['bath', '1', 'nhà vệ sinh'],
          ['car', 'Có', 'chỗ để xe'],
          ['clock', '6 tháng', 'thuê ít nhất'],
        ],
      )}</div>` +
      expandableList(state, 'home-answers', [
        {
          id: 'move-in-cost',
          iconName: 'paper',
          title: 'Tiền cần có khi dọn vào',
          detail: formatMoney(MONTHLY_RENT * 2),
          body:
            bill([
              ['Cọc 1 tháng', formatMoney(MONTHLY_RENT)],
              ['Tháng đầu', formatMoney(MONTHLY_RENT)],
              ['Tổng', formatMoney(MONTHLY_RENT * 2), 'total'],
            ]) + `<p class="soft">${DEPOSIT_RETURN}</p>`,
        },
        {
          id: 'monthly-cost',
          iconName: 'bank',
          title: 'Mỗi tháng tốn thêm gì',
          detail: 'Phí quản lý, gửi xe, điện nước',
          body: bill([
            ['Phí quản lý', '500 nghìn'],
            ['Gửi xe máy', '120 nghìn'],
            ['Điện, nước', 'Theo đồng hồ'],
          ]),
        },
        {
          id: 'nearby',
          iconName: 'pin',
          title: 'Quanh nhà có gì',
          detail: 'Biển, siêu thị, trạm xe buýt',
          body: bill([
            ['Bãi biển', '300 m'],
            ['Siêu thị', '500 m'],
            ['Trạm xe buýt', '200 m'],
          ]),
        },
      ]) +
      cardPart(state, SAMPLE_CARDS.renter),
    papers: (state) =>
      `<div class="card raised" id="papers-answer">${contractAnswer(state)}</div>
      ${expandableList(state, 'papers-list', [
        {
          id: 'paper-identity',
          iconName: 'paper',
          title: 'Căn cước',
          detail: 'Mang theo khi ký',
          statusLine: status('needed', 'Chị cần chuẩn bị'),
          body: 'Chỉ cần mang bản gốc để so lại khi ký. Không cần gửi ảnh trước. Người nước ngoài mang hộ chiếu.',
        },
        {
          id: 'paper-contract',
          iconName: 'edit',
          title: 'Hợp đồng thuê',
          detail: 'Xem các điều chính',
          statusLine: status('later', state.chosen.has('wants-home') ? 'Ký ở buổi hẹn' : 'Ký sau khi xem nhà'),
          body:
            bill([
              ['Thời hạn', 'Từ 6 tháng'],
              ['Muốn trả nhà sớm', 'Báo trước 30 ngày'],
              ['Tăng giá', 'Không tăng trong hạn'],
            ]) + `<p class="soft">${DEPOSIT_RETURN}</p>`,
        },
        {
          id: 'paper-deposit',
          iconName: 'bank',
          title: 'Tiền cọc',
          detail: formatMoney(MONTHLY_RENT),
          statusLine: status('later', 'Sau khi ký hợp đồng'),
          body: `Chỉ đóng khi đã ký hợp đồng. ${DEPOSIT_RETURN}`,
        },
      ])}${expandableList(state, 'deposit-safety', [safeDeposit('Xem nhà và ký hợp đồng rồi mới đóng cọc.')])}`,
    support: (state) =>
      questionScreen(state, 'Minh', [
        {
          id: 'question-deposit',
          iconName: 'bank',
          title: 'Khi nào phải đóng cọc?',
          body: 'Sau khi chị xem nhà, đọc và ký hợp đồng. Trước lúc đó không cần đóng gì.',
        },
        {
          id: 'question-leave',
          iconName: 'clock',
          title: 'Trả nhà sớm có mất cọc không?',
          body: DEPOSIT_RETURN,
        },
        {
          id: 'question-pet',
          iconName: 'home',
          title: 'Có được nuôi thú cưng không?',
          body: 'Căn này cho nuôi mèo và chó nhỏ dưới 10 kg.',
        },
      ]),
  },
  homeOwner: {
    name: 'Chủ nhà',
    greeting: 'Chào chú Bình',
    tabs: { visit: ['Tin mới', 'calendar'], home: ['Nhà của tôi', 'home'], papers: ['Giấy tờ', 'paper'], support: ['Hỏi đáp', 'message'] },
    topPhoto: () => 'garden-house',
    visit: (state) =>
      visitCard(state, VISITS.homeOwner) +
      expandableList(state, 'preparation', [
        {
          id: 'views',
          iconName: 'eye',
          title: '3 lượt xem tuần này',
          detail: 'Từ đầu tới nay 8 lượt',
          body: bill([
            ['Thứ Ba 22/12', '1 lượt'],
            ['Thứ Năm 24/12', '1 lượt'],
            ['Thứ Bảy 26/12', '1 lượt'],
          ]),
        },
        {
          id: 'visitor-words',
          iconName: 'message',
          title: 'Khách nói gì về nhà',
          detail: '2 ý khen, 1 ý chê',
          body: '<ul><li>"Nhà mát, nhiều cây"</li><li>"Phòng ngủ rộng"</li><li>"Bếp hơi nhỏ"</li></ul>',
        },
      ]),
    home: (state) =>
      gallery(['garden-house', 'living', 'kitchen', 'bedroom']) +
      `<div class="card raised" id="facts">${answer('9 triệu một tháng', 'Đang tìm người thuê, 8 lượt xem')}${facts([
        ['home', '3', 'tầng'],
        ['bed', '3', 'phòng ngủ'],
        ['bath', '2', 'nhà vệ sinh'],
        ['clock', '12 ngày', 'đã đăng'],
      ])}</div>` +
      expandableList(state, 'home-answers', [
        {
          id: 'similar-prices',
          iconName: 'bank',
          title: 'Nhà tương tự quanh đây',
          detail: 'Từ 8 tới 10 triệu',
          body: 'Giá của chú nằm ở giữa. Muốn đổi giá, gọi Hà ở cuối mục Hỏi đáp.',
        },
        {
          id: 'free-times',
          iconName: 'clock',
          title: 'Giờ chú mở cửa cho xem',
          detail: 'Khách chỉ đặt được trong giờ này',
          body: chips(
            ['Sáng thứ Bảy', 'Chiều thứ Bảy', 'Sáng Chủ nhật', 'Chiều Chủ nhật'].map((text, index) => ({
              id: `free-${index}`,
              text,
              isChosen: state.freeTimes.has(index),
              data: `data-free="${index}"`,
            })),
          ),
        },
      ]),
    papers: (state) =>
      `<div class="card raised" id="papers-answer">${
        state.chosen.has('no-drawing')
          ? `${answer('Đủ giấy rồi', 'Không có bản vẽ vẫn cho thuê được.', 'done', 'check')}<button class="quiet-button" id="undo-drawing" data-undo="no-drawing">Tôi tìm thấy bản vẽ rồi</button>`
          : `${answer('Nên có thêm bản vẽ nhà', 'Để khách hình dung các phòng. Không có cũng được.', 'waiting', 'clock')}${mainButton('send-drawing', 'Chụp bản vẽ nhà', 'paper', 'Bản thật sẽ mở máy ảnh để chụp.')}${quietButton(state, 'no-drawing', 'Tôi không có bản vẽ', 'Đã ghi nhận. Nhà vẫn cho thuê bình thường.')}`
      }${updatedAt('hôm nay, 9:05')}</div>
      ${expandableList(state, 'papers-list', [
        {
          id: 'paper-drawing',
          iconName: 'home',
          title: 'Bản vẽ nhà',
          detail: 'Để khách biết rõ căn nhà',
          statusLine: state.chosen.has('no-drawing') ? status('later', 'Không có, bỏ qua') : status('waiting', 'Nên có'),
          body: 'Là tờ vẽ các phòng, thường kẹp trong sổ hồng. Chụp thẳng, đủ bốn góc.',
        },
        {
          id: 'paper-title',
          iconName: 'paper',
          title: 'Sổ hồng',
          detail: 'Đã xem bản gốc ngày 20/12',
          statusLine: status('done', 'Xong'),
          body: 'Tên trên sổ đúng với chú. Công ty không giữ bản gốc.',
        },
        {
          id: 'paper-agreement',
          iconName: 'edit',
          title: 'Giấy giao cho thuê',
          detail: 'Chú ký ngày 20/12',
          statusLine: status('done', 'Xong'),
          body: 'Cho phép công ty giới thiệu nhà và dẫn khách xem.',
        },
      ])}`,
    support: (state) =>
      questionScreen(state, 'Hà', [
        {
          id: 'question-price',
          iconName: 'bank',
          title: 'Khách trả giá thấp thì sao?',
          body: 'Mức khách trả hiện ở mục Tin mới để chú quyết. Không ai tự giảm giá thay chú.',
        },
        {
          id: 'question-visits',
          iconName: 'calendar',
          title: 'Khách tới bất chợt được không?',
          body: 'Không. Khách chỉ đặt được trong giờ chú chọn ở mục Nhà của tôi.',
        },
      ]),
  },
};

/* Guide steps of each tab: which part to point at, icon, title, text. */
export const GUIDES = {
  visit: [
    ['visit', 'calendar', 'Việc quan trọng nằm đây', 'Dòng chữ to nhất là điều cần biết.'],
    ['accept', 'check', 'Bấm nút xanh dương', 'Mỗi màn nhiều nhất một nút như vậy.'],
    ['other-time', 'clock', 'Bận thì tự đổi giờ', 'Chọn giờ còn trống, không cần gọi ai.'],
  ],
  home: [
    ['gallery', 'home', 'Vuốt ngang để xem ảnh', 'Có ảnh từng phòng.'],
    ['home-answers', 'message', 'Bấm vào là có câu trả lời', 'Tiền, vay, quanh nhà đều ở đây.'],
  ],
  papers: [
    ['papers-answer', 'paper', 'Đọc dòng này là đủ', 'Dòng chữ to nói việc cần biết nhất.'],
    ['papers-list', 'clock', 'Bấm từng giấy để xem rõ', 'Ngày kiểm và ý nghĩa của giấy.'],
  ],
  support: [['questions', 'message', 'Bấm câu hỏi của mình', 'Câu trả lời hiện ngay bên dưới.']],
};

/* Only one answer of a group can be chosen at a time. */
export const ANSWER_GROUPS = [
  ['accept', 'invite', 'cannot-come'],
  ['wants-home', 'needs-time', 'not-suitable'],
  ['sign-0', 'sign-1'],
  ['no-drawing'],
];
