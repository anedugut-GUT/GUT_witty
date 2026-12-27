/* One picture that says everything about a home, to send to the family. Drawn on the phone.
   It never holds a name, a phone number, the private link or the floor price: a picture travels further than anyone thinks. */
const WIDTH = 1080;
const HEIGHT = 1350;
const LOWER_PART = 370; // the facts and the last line
const LINE_PART = 92; // papers, time of the visit
const DISPLAY = '"Source Serif 4", Cambria, serif';
const TEXT = '"Be Vietnam Pro", system-ui, sans-serif';

const loadPicture = (address) =>
  new Promise((done) => {
    const picture = new Image();
    picture.onload = () => done(picture);
    picture.onerror = () => done(null);
    picture.src = address;
  });

/** Like object-fit: cover. */
function drawPhoto(pen, picture, photoHeight) {
  const scale = Math.max(WIDTH / picture.width, photoHeight / picture.height);
  const [width, height] = [WIDTH / scale, photoHeight / scale];
  pen.drawImage(picture, (picture.width - width) / 2, (picture.height - height) / 2, width, height, 0, 0, WIDTH, photoHeight);
}

/** Splits a text into lines that fit. The last allowed line ends with "…" when something is left over. */
export function wrapText(measure, text, maxWidth, maxLines) {
  const lines = [''];
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (measure(longer) <= maxWidth || !lines.at(-1)) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  if (lines.length <= maxLines) return lines;
  let last = lines[maxLines - 1];
  while (last && measure(`${last}…`) > maxWidth) last = last.slice(0, -1).trimEnd();
  return [...lines.slice(0, maxLines - 1), `${last}…`];
}

const KINDS = { MB: 'Nhà bán', CT: 'Nhà cho thuê', HS: 'Homestay' };
/** The name of a home is typed freely and may hold the owner's name or the house number, so it never goes on the card. */
export const cardTitle = (line, district) => `${KINDS[line]}${district ? ` ở ${district}` : ''}`;

/** card: { photo, price, title, facts: [[value, name]], papers: { text, isDone }, visit }. Texts only, photo is an address or ''.
    photoNote says so when the photo is not of this home. */
export async function drawHomeCard(card) {
  await Promise.all(
    [`600 100px ${DISPLAY}`, `700 40px ${TEXT}`, `400 40px ${TEXT}`].map((font) => document.fonts.load(font, 'ệ').catch(() => {})),
  );
  const lines = [
    card.visit && [card.visit, '#1c2027'],
    card.papers && [card.papers.text, card.papers.isDone ? '#146c40' : '#8a5200'],
  ].filter(Boolean);
  const photoHeight = HEIGHT - LOWER_PART - lines.length * LINE_PART;
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT });
  const pen = canvas.getContext('2d');
  const picture = card.photo && (await loadPicture(card.photo));
  pen.fillStyle = '#f6f0e4';
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  if (picture) drawPhoto(pen, picture, photoHeight);
  else {
    pen.fillStyle = '#14203f';
    pen.fillRect(0, 0, WIDTH, photoHeight);
  }
  const shade = pen.createLinearGradient(0, photoHeight - 380, 0, photoHeight);
  shade.addColorStop(0, 'rgba(12, 20, 42, 0)');
  shade.addColorStop(1, 'rgba(12, 20, 42, 0.86)');
  pen.fillStyle = shade;
  pen.fillRect(0, photoHeight - 380, WIDTH, 380);
  const write = (text, x, y, font, colour, maxWidth = WIDTH - 2 * 64, maxLines = 1, lineHeight = 0) => {
    pen.font = font;
    pen.fillStyle = colour;
    const lines = wrapText((part) => pen.measureText(part).width, text, maxWidth, maxLines);
    lines.forEach((line, index) => pen.fillText(line, x, y + index * lineHeight));
    return lines.length;
  };
  pen.textBaseline = 'alphabetic';
  if (picture && card.photoNote) write(card.photoNote, 64, photoHeight - 14, `400 26px ${TEXT}`, '#dfe6f5');
  const priceFont = (size) => `600 ${size}px ${DISPLAY}`;
  pen.font = priceFont(124);
  const priceSize = Math.min(124, Math.floor((124 * (WIDTH - 2 * 64)) / pen.measureText(card.price).width));
  write(card.price, 64, photoHeight - 132, priceFont(priceSize), '#fff');
  write(card.title, 64, photoHeight - 62, `400 42px ${TEXT}`, '#fff');
  const facts = card.facts.slice(0, 4);
  const column = (WIDTH - 2 * 64) / Math.max(facts.length, 1);
  facts.forEach(([value, name], index) => {
    write(value, 64 + index * column, photoHeight + 112, `700 52px ${TEXT}`, '#1c2027', column - 16);
    write(name, 64 + index * column, photoHeight + 162, `400 33px ${TEXT}`, '#575c66', column - 16);
  });
  pen.fillStyle = '#d9cdb4';
  pen.fillRect(64, photoHeight + 214, WIDTH - 128, 3);
  let y = photoHeight + 296;
  for (const [text, colour] of lines) {
    pen.fillStyle = colour;
    pen.beginPath();
    pen.arc(80, y - 14, 13, 0, 2 * Math.PI);
    pen.fill();
    y += write(text, 120, y, `700 40px ${TEXT}`, colour, WIDTH - 120 - 64, 2, 54) * 54 + 26;
  }
  write(card.footer, 64, HEIGHT - 62, `400 32px ${TEXT}`, '#575c66');
  return new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.9));
}

/** Hands the picture to Zalo or another app. Without that, saves it. Returns what to tell the person, if anything. */
export async function sendHomeCard(blob) {
  const file = new File([blob], 'can-nha.jpg', { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'Đã chuyển thiệp sang ứng dụng bạn chọn.';
    } catch (problem) {
      if (problem.name === 'AbortError') return '';
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return 'Đã lưu ảnh thiệp vào máy. Mở Zalo rồi gửi ảnh này.';
}
