/* Makes a photo small on the phone before it is sent: a full one of about 200 KB and a small one for lists.
   Drawing it again also drops what the camera hid inside, such as the exact place it was taken. */
const FULL_SIDE = 1280;
const SMALL_SIDE = 320;
const MAX_FULL = 650_000;
const MAX_SMALL = 55_000;

function draw(picture, longSide, maxBytes) {
  const scale = Math.min(1, longSide / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  let text = '';
  for (let quality = 0.74; quality > 0.2; quality -= 0.12) {
    text = canvas.toDataURL('image/jpeg', quality).split(',')[1];
    if (text.length * 0.75 <= maxBytes) break;
  }
  return text;
}

/** A photo ready to show and to send. Throws when the phone cannot read the file. */
export async function shrinkPhoto(file) {
  const picture = await createImageBitmap(file);
  const data = { full: draw(picture, FULL_SIDE, MAX_FULL), small: draw(picture, SMALL_SIDE, MAX_SMALL) };
  picture.close();
  const bytes = Uint8Array.from(atob(data.full), (letter) => letter.charCodeAt(0));
  // `data` stays until the server has the photo. See shell/home-photos.js.
  return { id: crypto.randomUUID(), url: URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })), data };
}
