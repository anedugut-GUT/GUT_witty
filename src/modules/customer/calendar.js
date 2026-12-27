/* A visit the customer can keep in the phone calendar or send to the family. */

const VIETNAM_HOURS_AHEAD = 7;
const MINUTES_LONG = 30;

/* '2027-01-02T09:30' in Vietnam becomes '20270102T023000Z', the form calendars expect. */
export function calendarTime(vietnamTime, minutesLater = 0) {
  const time = new Date(`${vietnamTime}:00Z`);
  time.setUTCHours(time.getUTCHours() - VIETNAM_HOURS_AHEAD);
  time.setUTCMinutes(time.getUTCMinutes() + minutesLater);
  return `${time.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
}

/* Commas, semicolons and line ends have a meaning in a calendar file. */
const calendarText = (text) => text.replace(/([\\,;])/g, '\\$1').replace(/\r?\n/g, '\\n');

/* The phone reminds the customer the day before and one hour before. */
export const calendarFile = ({ title, place, startsAt }) =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Nha dat Da Nang//VI',
    'BEGIN:VEVENT',
    `UID:visit-${startsAt}@bat-dong-san`,
    `DTSTAMP:${calendarTime(startsAt)}`,
    `DTSTART:${calendarTime(startsAt)}`,
    `DTEND:${calendarTime(startsAt, MINUTES_LONG)}`,
    `SUMMARY:${calendarText(title)}`,
    `LOCATION:${calendarText(place)}`,
    ...['-P1D', '-PT1H'].flatMap((before) => [
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${calendarText(title)}`,
      `TRIGGER:${before}`,
      'END:VALARM',
    ]),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');

export const familyMessage = ({ title, time, date, place }) =>
  [`${title}: ${time}, ngày ${date}.`, place && `${place}.`].filter(Boolean).join(' ');

/** Saves the visit as a file that the calendar of the phone opens. */
export function downloadCalendar(visit) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([calendarFile(visit)], { type: 'text/calendar' }));
  link.download = 'xem-nha.ics';
  link.click();
  URL.revokeObjectURL(link.href);
  return 'Mở tệp vừa tải để lưu. Lịch nhắc trước 1 ngày và 1 giờ.';
}

/** Only the time and the place go out, never the customer's own link. Returns what to tell the customer, if anything. */
export async function shareVisit(visit) {
  const message = familyMessage(visit);
  try {
    if (navigator.share) return void (await navigator.share({ text: message }));
    await navigator.clipboard.writeText(message);
    return 'Đã chép lời nhắn. Dán vào Zalo để gửi.';
  } catch (problem) {
    return problem.name === 'AbortError' ? undefined : message;
  }
}
