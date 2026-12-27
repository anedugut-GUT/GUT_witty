/* What the guide says. First a hello with three things this page does, then a walk through the tabs.
   It opens by itself the first time, and once more when the page changes: after the deposit, and after the keys. */
const DONE = 'done';

/** Which hello belongs to this view. The sample without a view is someone who still looks for a home. */
export function stageOf(view) {
  if (!view) return 'looking';
  const isOwner = view.role === 'homeOwner';
  if (isOwner && view.home.line === 'Homestay') return 'homestay';
  const isOver = view.deal?.find(({ id }) => id === 'keys')?.state === DONE;
  if (isOwner) return view.deal ? 'ownerDeal' : 'owner';
  if (view.deal && view.home) return view.step === 'movedIn' || isOver ? 'living' : 'deposit';
  return 'looking';
}

/** { title, points: [icon, what, how], remember } */
const WELCOMES = {
  looking: {
    title: 'Đây là trang tìm nhà của riêng bạn',
    points: [
      ['calendar', 'Tự chọn giờ xem nhà', 'Bận thì đổi, không cần gọi ai.'],
      ['home', 'Biết giá và mọi khoản tiền', 'Tính thử vay, so hai căn, trả giá.'],
      ['paper', 'Xem giấy tờ đã kiểm', 'Giấy chưa xong thì trang nói thẳng.'],
    ],
    remember: 'Chữ to nhất là điều cần biết. Nút xanh dương là việc cần làm.',
  },
  deposit: {
    title: 'Từ đây bạn theo dõi tới lúc nhận nhà',
    points: [
      ['clock', 'Đang tới bước nào', 'Dòng chữ to nhất, mở trang là thấy.'],
      ['eye', 'Ai đang lo, ngày nào xong', 'Trễ hẹn thì trang cũng nói rõ.'],
      ['paper', 'Giấy tờ luôn ở đây', 'Không phải tìm lại trong tin nhắn.'],
    ],
    remember: 'Không cần gọi hỏi. Sale ghi bước nào là hiện ngay ở đây.',
  },
  living: {
    title: 'Đây là sổ nhà của bạn',
    points: [
      ['check', 'Xem lại lúc nhận nhà', 'Số điện, số nước, chìa khóa.'],
      ['alert', 'Hỏng gì thì báo ở đây', 'Bấm một chỗ, thấy đang sửa tới đâu.'],
      ['message', 'Muốn làm gì tiếp', 'Cho thuê, bán, hay chỉ người quen.'],
    ],
    remember: 'Giữ lại link này. Năm sau mở ra vẫn còn đủ, link hết hạn thì xin công ty link mới.',
  },
  owner: {
    title: 'Đây là trang riêng của chủ nhà',
    points: [
      ['clock', 'Tự mở giờ cho khách xem', 'Khách chỉ đặt được giờ bạn mở.'],
      ['bank', 'Trả lời giá ngay tại đây', 'Đồng ý, không nhận, hay một mức khác.'],
      ['message', 'Biết khách nghĩ gì sau khi xem', 'Không hiện tên khách.'],
    ],
    remember: 'Có tin mới là nằm ở mục đầu tiên.',
  },
  ownerDeal: {
    title: 'Nhà bạn đã có khách đặt cọc',
    points: [
      ['clock', 'Đang tới bước nào', 'Ký, thuế, sang tên, bàn giao.'],
      ['eye', 'Ai đang lo, ngày nào xong', 'Khách cũng thấy đúng như bạn.'],
      ['paper', 'Giấy tờ luôn ở đây', 'Mở lúc nào cũng được.'],
    ],
    remember: 'Không cần gọi hỏi. Sale ghi bước nào là hiện ngay ở đây.',
  },
  homestay: {
    title: 'Đây là trang của chủ homestay',
    points: [
      ['bank', 'Tháng này còn lại bao nhiêu', 'Tiền thu, tiền chi, số đêm có khách.'],
      ['calendar', 'Muốn về ở thì giữ ngày', 'Tự chọn, không cần gọi ai.'],
      ['home', 'Còn căn khác', 'Bấm một nút, công ty tới xem.'],
    ],
    remember: 'Có báo cáo tháng mới là nằm ở mục đầu tiên.',
  },
};
export const welcomeOf = (stage) => WELCOMES[stage];

const TAB_WORDS = {
  visit: 'Quay về việc quan trọng nhất.',
  home: 'Ảnh, giá và mọi thứ về căn nhà.',
  papers: 'Giấy nào kiểm rồi, giấy nào chưa.',
  support: 'Câu hỏi hay gặp, và dữ liệu của bạn.',
};

/** The whole walk. draw(tab) gives { screen, tools, guides } of a tab, so only things that are really there are pointed at.
    A step is { tab, id, iconName, title, text }: the tab it stands on and the part it lights up. */
export function listGuideSteps(tabs, draw, { hasVoice }) {
  const steps = [];
  const names = Object.keys(tabs);
  for (const [index, tab] of names.entries()) {
    const [name, iconName] = tabs[tab];
    if (index)
      steps.push({ tab: names[index - 1], id: `tab-${tab}`, iconName, title: `Bấm mục "${name}"`, text: TAB_WORDS[tab], isTab: true });
    const { screen, tools = '', guides } = draw(tab);
    const found = (guides[tab] ?? []).filter(([id]) => screen.includes(`id="${id}"`));
    // The first tab holds what matters most. The others get one hint, so the walk stays short.
    for (const [id, icon, title, text] of index ? found.slice(0, 1) : found) steps.push({ tab, id, iconName: icon, title, text });
    if (!index && hasVoice)
      steps.push({ tab, id: 'read-aloud', iconName: 'sound', title: 'Mỏi mắt thì bấm nghe', text: 'Điện thoại đọc to màn này cho bạn.' });
    if (!index && tools.includes('id="text-size"'))
      steps.push({ tab, id: 'text-size', iconName: 'eye', title: 'Chữ nhỏ quá?', text: 'Bấm "Aa" để chữ to hơn.' });
  }
  steps.push({
    tab: names[0],
    id: 'guide-open',
    iconName: 'help',
    title: 'Xong rồi!',
    text: 'Quên thì bấm "Cách dùng", trang chỉ lại từ đầu.',
  });
  return steps;
}
