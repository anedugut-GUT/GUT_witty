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

/** { title, points: [icon, what] } */
const WELCOMES = {
  looking: {
    title: 'Đây là trang tìm nhà của riêng bạn',
    points: [
      ['calendar', 'Tự chọn giờ xem nhà'],
      ['home', 'Biết giá và mọi khoản tiền'],
      ['paper', 'Xem giấy tờ đã kiểm'],
    ],
  },
  deposit: {
    title: 'Từ đây bạn theo dõi tới lúc nhận nhà',
    points: [
      ['clock', 'Đang tới bước nào'],
      ['eye', 'Ai đang lo, ngày nào xong'],
      ['paper', 'Giấy tờ luôn ở đây'],
    ],
  },
  living: {
    title: 'Đây là sổ nhà của bạn',
    points: [
      ['check', 'Xem lại lúc nhận nhà'],
      ['alert', 'Hỏng gì thì báo ở đây'],
      ['message', 'Muốn làm gì tiếp'],
    ],
  },
  owner: {
    title: 'Đây là trang riêng của chủ nhà',
    points: [
      ['clock', 'Tự mở giờ cho khách xem'],
      ['bank', 'Trả lời giá ngay tại đây'],
      ['message', 'Biết khách nghĩ gì sau khi xem'],
    ],
  },
  ownerDeal: {
    title: 'Nhà bạn đã có khách đặt cọc',
    points: [
      ['clock', 'Đang tới bước nào'],
      ['eye', 'Ai đang lo, ngày nào xong'],
      ['paper', 'Giấy tờ luôn ở đây'],
    ],
  },
  homestay: {
    title: 'Đây là trang của chủ homestay',
    points: [
      ['bank', 'Tháng này còn lại bao nhiêu'],
      ['calendar', 'Muốn về ở thì giữ ngày'],
      ['home', 'Còn căn khác'],
    ],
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
      steps.push({ tab, id: 'read-aloud', iconName: 'sound', title: 'Mỏi mắt thì bấm nghe', text: 'Điện thoại đọc to cho bạn.' });
    if (!index && tools.includes('id="text-size"'))
      steps.push({ tab, id: 'text-size', iconName: 'eye', title: 'Chữ nhỏ quá?', text: 'Bấm "Aa" để chữ to hơn.' });
  }
  steps.push({
    tab: names[0],
    id: 'guide-open',
    iconName: 'help',
    title: 'Xong rồi!',
    text: 'Quên thì bấm dấu hỏi này.',
  });
  return steps;
}
