export const dashboardUrl='https://www.kingdomintel.com/dashboard';
export const description='A free three-hour workshop with Larry and Staci Wallace on the Legacy Framework. Look for a separate email from Zoom with your personal link. Saving this event does not register you.';
const series={title:'Kingdom Intelligence Workshop',start:'20270113T180000Z',end:'20270113T210000Z',uid:'kiw-legacy-20270113T180000Z@kingdomintel.com'};
// RFC 5545 TEXT escaping and UTF-8-safe 75-octet content-line folding.
export function escapeIcsText(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

export function foldIcsLine(value: string) {
  const lines: string[] = [];
  let line = '';
  for (const character of value) {
    if (Buffer.byteLength(line + character, 'utf8') > 75) {
      lines.push(line);
      line = ' ';
    }
    line += character;
  }
  return [...lines, line].join('\r\n');
}

export function calendarIcs() {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fueled By Fire//Kingdom Intelligence//EN', 'CALSCALE:GREGORIAN'];
  lines.push('BEGIN:VEVENT', `UID:${series.uid}`, 'DTSTAMP:20261228T000000Z',
    `DTSTART:${series.start}`, `DTEND:${series.end}`,
    `SUMMARY:${escapeIcsText(series.title)}`, `DESCRIPTION:${escapeIcsText(description)}`,
    'LOCATION:Online via Zoom', `URL:${dashboardUrl}`, 'END:VEVENT');
  return [...lines, 'END:VCALENDAR'].map(foldIcsLine).join('\r\n') + '\r\n';
}

export function googleCalendarUrl() {
  const params = new URLSearchParams({
    action: 'TEMPLATE', dates: `${series.start}/${series.end}`,
    stz: 'America/Chicago', etz: 'America/Chicago',
    ctz: 'America/Chicago',
    text: series.title, details: description, location: 'Online via Zoom',
  });
  return `https://calendar.google.com/calendar/r/eventedit?${params}`;
}
