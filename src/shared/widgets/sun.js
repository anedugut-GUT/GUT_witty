/* Where the sun stands over Da Nang, and which side of a home it shines on. Worked out on the phone, no service needed.
   An estimate: nothing here knows about the house next door, a tree or a cloud. */
const LATITUDE = 16.05;
const LONGITUDE = 108.2;
const HOURS_AHEAD = 7;
const RADIANS = Math.PI / 180;

/** Direction of a home as the book writes it, in degrees from north. */
export const FACINGS = Object.fromEntries(
  ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'].map((direction, index) => [direction, index * 45]),
);

const dayOfYear = (day) => (Date.parse(`${day}T00:00Z`) - Date.parse(`${day.slice(0, 4)}-01-01T00:00Z`)) / 864e5 + 1;

/** day: "2027-06-21", hour: 14.5 is half past two. Degrees: azimuth from north by the east, height above the ground. */
export function sunAt(day, hour) {
  const turn = ((2 * Math.PI) / 365) * (dayOfYear(day) - 1 + (hour - 12) / 24);
  const minutesOff =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(turn) - 0.032077 * Math.sin(turn) - 0.014615 * Math.cos(2 * turn) - 0.040849 * Math.sin(2 * turn));
  const tilt =
    0.006918 -
    0.399912 * Math.cos(turn) +
    0.070257 * Math.sin(turn) -
    0.006758 * Math.cos(2 * turn) +
    0.000907 * Math.sin(2 * turn) -
    0.002697 * Math.cos(3 * turn) +
    0.00148 * Math.sin(3 * turn);
  const angle = ((hour * 60 + minutesOff + 4 * LONGITUDE - 60 * HOURS_AHEAD) / 4 - 180) * RADIANS;
  const latitude = LATITUDE * RADIANS;
  const height = Math.asin(Math.sin(latitude) * Math.sin(tilt) + Math.cos(latitude) * Math.cos(tilt) * Math.cos(angle));
  const azimuth = Math.atan2(Math.sin(angle), Math.cos(angle) * Math.sin(latitude) - Math.tan(tilt) * Math.cos(latitude));
  return { azimuth: (azimuth / RADIANS + 180 + 360) % 360, height: height / RADIANS };
}

const LOWEST = 3; // below this the sun is behind the houses across the street
const difference = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

/** Does the sun shine on a wall that looks this way? */
export const shinesOn = ({ azimuth, height }, facing) => height > LOWEST && difference(azimuth, facing) < 85;

/** The hours the front of the home has sun, as [from, to] in half hours, or null for a day in the shade. */
export function sunnyHours(day, direction) {
  const facing = FACINGS[direction];
  const hours = [];
  for (let hour = 5; hour <= 19; hour += 0.5) if (shinesOn(sunAt(day, hour), facing)) hours.push(hour);
  return hours.length ? [hours[0], hours.at(-1)] : null;
}

export const hourText = (hour) => `${Math.floor(hour)}:${hour % 1 ? '30' : '00'}`;

/** One plain sentence for people who only want the answer. */
export function sunAnswer(day, direction) {
  const hours = sunnyHours(day, direction);
  if (!hours) return ['Mặt tiền râm mát cả ngày', 'Nắng không chiếu thẳng vào mặt trước của nhà.'];
  const [from, to] = hours;
  const range = `từ ${hourText(from)} tới ${hourText(to)}`;
  if (to <= 13) return ['Mặt tiền có nắng sáng', `Nắng chiếu ${range}. Buổi chiều râm mát.`];
  if (from >= 10.5) return ['Mặt tiền có nắng chiều', `Nắng chiếu ${range}. Nên xem nhà lúc 14:00 tới 16:00 để biết có nóng không.`];
  return ['Mặt tiền có nắng gần cả ngày', `Nắng chiếu ${range}.`];
}
