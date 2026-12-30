/* The agent pastes what the customer wrote, or says it, and the form fills itself in. Plain rules, on this phone: the words are sent nowhere.
   What is not sure stays empty. The agent looks at it before it is saved. */

const LETTER = '\\p{L}';
const PHONE = /(?<!\d)(?:\+?84|0)(?:[ .-]?\d){9}(?!\d)/g;
const CALLED = '(?:anh|chị|cô|chú|bác|em)';
const NAME = '\\p{Lu}\\p{Ll}*(?: \\p{Lu}\\p{Ll}*){0,3}';

const amount = (text) => parseFloat(text.replace(',', '.'));
const hasWord = (text, words) => new RegExp(`(?<!${LETTER})(?:${words})(?!${LETTER}|\\d)`, 'iu').test(text);

function findPhone(text) {
  const numbers = (text.match(PHONE) ?? []).map((found) => found.replace(/\D/g, '').replace(/^84/, '0'));
  return new Set(numbers).size === 1 ? numbers[0] : '';
}

/** Any text with a phone number in it, however it is written. */
export const hasPhoneNumber = (text) => (String(text).match(PHONE) ?? []).length > 0;
/** The one number in a text as ten digits, or an empty text. */
export const readPhoneNumber = (text) => findPhone(String(text));

const upper = (word) => word[0].toUpperCase() + word.slice(1).toLowerCase();

/* "Em là Lan", "chị tên Hương", "Anh Phong 0900…". Never the person who is spoken to: "chào anh Minh", "Minh ơi". */
function findName(text, agent) {
  const isAgent = (name) => name.toLowerCase() === agent.toLowerCase();
  const introduced = new RegExp(`(?<!${LETTER})(${CALLED}|mình|tôi)? ?(?:tên là|tên|là) (${NAME})(?!${LETTER}| ơi)`, 'iu').exec(text);
  const isWritten = introduced && /^\p{Lu}/u.test(introduced[2]);
  if (isWritten && !isAgent(introduced[2].split(' ').at(-1))) {
    const name = new RegExp(`^${NAME}`, 'u').exec(introduced[2])[0];
    const isPolite = /^(anh|chị|cô|chú|bác)$/i.test(introduced[1] ?? '');
    return isPolite ? `${upper(introduced[1])} ${name}` : name;
  }
  for (const found of text.matchAll(new RegExp(`(?<!${LETTER})(Anh|Chị|Cô|Chú|Bác) (${NAME})(?!${LETTER}| ơi| à| ạ)`, 'gu'))) {
    const before = text.slice(0, found.index).trimEnd().toLowerCase();
    if (!/(chào|gửi|nhờ|dạ)$/.test(before) && !isAgent(found[2])) return `${found[1]} ${found[2]}`;
  }
  return '';
}

function findLine(text) {
  if (hasWord(text, 'homestay|home stay|airbnb')) return 'HS';
  // "Mua để cho thuê" is a buyer, "thuê trước, mua sau" is a renter: the first word is the wish.
  const wish = /(?<!\p{L})(mua|thuê)(?!\p{L})/iu.exec(text);
  if (wish) return wish[1].toLowerCase() === 'mua' ? 'MB' : 'CT';
  if (/\d ?(?:tỷ|tỉ|ty)(?!\p{L})/iu.test(text)) return 'MB';
  return '';
}

export function readKind(text, line) {
  if (line !== 'CT' && hasWord(text, 'biệt thự')) return line === 'HS' ? 'Biệt thự' : '';
  if (line === 'CT' && hasWord(text, 'nguyên căn')) return 'Nhà nguyên căn';
  if (hasWord(text, 'căn hộ|chung cư')) return 'Căn hộ';
  if (line !== 'CT' && hasWord(text, 'nhà phố|nhà riêng')) return 'Nhà phố';
  if (line === 'MB' && hasWord(text, 'đất|lô đất')) return 'Đất';
  if (line === 'CT' && /phòng trọ|thuê (?:1 |một )?phòng(?! ngủ)/iu.test(text)) return 'Phòng';
  return '';
}

/* The most the customer wants to pay, in millions. A number after the billions is a part of one: "3 tỷ 2" is 3.2 billion. */
export function readAmount(text) {
  const billions =
    /(\d+(?:[.,]\d+)?) ?(?:tỷ|tỉ|ty)(?!\p{L})(?: ?(rưỡi|\d{1,3})(?!\d|[.,]\d|\p{L}| ?(?:pn|phòng|m|tháng|triệu|tr|căn)))?/giu;
  const found = [...text.matchAll(billions)].map(([, whole, rest]) => {
    const part = rest === 'rưỡi' ? 0.5 : rest ? Number(`0.${rest}`) : 0;
    return (amount(whole) + part) * 1000;
  });
  const millions = [...text.matchAll(/(\d+(?:[.,]\d+)?) ?(?:triệu|tr)(?!\p{L})/giu)].map(([, whole]) => amount(whole));
  return Math.max(0, ...(found.length ? found : millions));
}

const RANGES = {
  MB: [
    [2000, 'Dưới 2 tỷ'],
    [4000, '2 đến 4 tỷ'],
    [7000, '4 đến 7 tỷ'],
    [Infinity, 'Trên 7 tỷ'],
  ],
  CT: [
    [5, 'Dưới 5 triệu'],
    [10, '5 đến 10 triệu'],
    [20, '10 đến 20 triệu'],
    [Infinity, 'Trên 20 triệu'],
  ],
};

function findBudget(text, line) {
  const money = readAmount(text);
  if (!money || !RANGES[line]) return '';
  const [first, ...others] = RANGES[line];
  if (money < first[0] || (money === first[0] && hasWord(text, 'dưới'))) return first[1];
  return others.find(([limit]) => money <= limit)[1];
}

function findArea(text, areas) {
  const known = areas.find((area) => hasWord(text, area.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  if (known) return known;
  const numbered = /(?<!\p{L})(?:quận |q\.? ?)(\d{1,2})(?!\d)/iu.exec(text);
  return numbered ? `Quận ${numbered[1]}` : '';
}

function findWhen(text, line) {
  if (hasWord(text, 'chưa vội|không vội|chưa gấp|không gấp|tham khảo')) return 'Chưa vội';
  if (hasWord(text, 'tháng này|tuần này|gấp|càng sớm càng tốt')) return line === 'HS' ? 'Giao nhà ngay' : 'Trong tháng này';
  if (hasWord(text, 'tháng sau|tháng tới|[1-3] tháng nữa')) return '1 đến 3 tháng';
  return '';
}

/* Only a wish the customer wrote down. Pasting a message from Zalo is not a yes to being called. */
function findChannel(text) {
  if (/(?:đừng|không|khỏi|chưa)(?: \p{L}+)? gọi/iu.test(text)) return hasWord(text, 'zalo') ? 'Zalo' : '';
  if (/(?:nhắn|kết bạn|liên hệ|qua|add) (?:\p{L}+ )?zalo/iu.test(text)) return 'Zalo';
  return /gọi (?:lại )?(?:cho |giúp )?(?:em|anh|chị|mình|tôi|cô|chú|bác)(?!\p{L})/iu.test(text) ? 'Gọi' : '';
}

/** What the message says, as the fields of the form. A field that is not there is an empty text. */
export function readMessage(message, { areas = [], agent = '' } = {}) {
  const text = message.normalize('NFC').replace(/\s+/g, ' ').trim();
  const line = findLine(text);
  const usedLine = line || 'MB';
  // The number has its own place. It must not stand a second time in the story, which more people read.
  const note = text.replace(PHONE, '').replace(/\s+/g, ' ').trim();
  return {
    phone: findPhone(text),
    name: findName(text, agent),
    line,
    kind: readKind(text, usedLine),
    budget: findBudget(text, usedLine),
    area: findArea(text, areas),
    when: findWhen(text, usedLine),
    consentChannel: findChannel(text),
    note: note.length > 300 ? `${note.slice(0, 299)}…` : note,
  };
}
