import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';

const expectedDescription = 'A free three-hour workshop with Larry and Staci Wallace on the Legacy Framework. Look for a separate email from Zoom with your personal link. Saving this event does not register you.';

test('ICS has one valid, stable nonrecurring event with CRLF, folded lines and escaped text', async () => {
  const calendar = await import(moduleUrl.href);
  assert.equal(typeof calendar.calendarIcs, 'function');
  const ics = calendar.calendarIcs();
  assert.equal(ics, calendar.calendarIcs());
  assert.ok(ics.endsWith('\r\n'));
  assert.doesNotMatch(ics.replaceAll('\r\n', ''), /[\r\n]/);
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75);
  const unfolded = ics.replace(/\r\n[ \t]/g, '');
  assert.match(unfolded, /^BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:/);
  assert.ok(unfolded.endsWith('END:VCALENDAR\r\n'));
  const events = [...unfolded.matchAll(/BEGIN:VEVENT\r\n([\s\S]*?)END:VEVENT\r\n/g)];
  assert.equal(events.length, 1);
  const uids = new Set();
  events.forEach(([_, event], i) => {
    const fields = Object.fromEntries(event.trim().split('\r\n').map((line: string) => { const at=line.indexOf(':'); return [line.slice(0,at),line.slice(at+1)]; }));
    assert.equal(fields.DTSTART, '20270113T180000Z');
    assert.equal(fields.DTEND, '20270113T210000Z');
    assert.equal(fields.UID, 'kiw-legacy-20270113T180000Z@kingdomintel.com');
    assert.equal(fields.RRULE, undefined);
    assert.match(fields.DTSTAMP, /^\d{8}T\d{6}Z$/);
    assert.equal(fields.URL, calendar.dashboardUrl);
    assert.equal(fields.DESCRIPTION, calendar.escapeIcsText(calendar.description));
    const decodedDescription = fields.DESCRIPTION.replace(/\\([nN,;\\])/g, (_: string, escaped: string) => /[nN]/.test(escaped) ? '\n' : escaped);
    assert.equal(decodedDescription, expectedDescription);
    uids.add(fields.UID);
  });
  assert.equal(uids.size, 1);
  assert.doesNotMatch(unfolded, /^(ATTENDEE|ORGANIZER)[;:]/im);
  assert.equal(calendar.escapeIcsText('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
  const folded = calendar.foldIcsLine('DESCRIPTION:' + 'é😀'.repeat(50));
  assert.equal(folded.replace(/\r\n /g,''), 'DESCRIPTION:' + 'é😀'.repeat(50));
  folded.split('\r\n').forEach((line: string) => assert.ok(Buffer.byteLength(line) <= 75));
});

test('dashboard mounts a native calendar disclosure with one action and exactly three provider choices', () => {
  const page = readFileSync(new URL('../app/dashboard/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /<AddToCalendar\/>/);
  assert.doesNotMatch(page, /className="action-card whatsapp-card"/);
  const card = readFileSync(new URL('../app/dashboard/AddToCalendar.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(card, /<section/, 'nested card must avoid global mobile section padding');
  assert.doesNotMatch(card, /Save each|Save all|Download all|Import the|download=|sessions.map/i);
  assert.equal((card.match(/<a /g) || []).length, 3);
  for (const marker of ['<details', '<summary className="action-cta">Add to Calendar</summary>', '<EventTime variant="range" />', '>Google Calendar</a>', '>Apple Calendar</a>', '>Outlook</a>', 'noopener noreferrer']) assert.ok(card.includes(marker), marker);
});

test('calendar endpoint delivers an inline handoff containing the generated calendar', async () => {
  const routeUrl = new URL('../app/dashboard/calendar.ics/route.ts', import.meta.url);
  assert.ok(existsSync(routeUrl), 'download route must exist');
  const { GET } = await import(routeUrl.href);
  const { calendarIcs } = await import(moduleUrl.href);
  const response = GET();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'text/calendar; charset=utf-8');
  assert.equal(response.headers.get('content-disposition'), 'inline; filename="kingdom-intelligence-january-2027.ics"');
  assert.equal(await response.text(), calendarIcs());
});

const moduleUrl = new URL('../app/dashboard/calendar.ts', import.meta.url);
test('Google URL carries the nonrecurring series with Chicago timezone', async () => {
  assert.ok(existsSync(moduleUrl), 'calendar module must exist');
  const { googleCalendarUrl } = await import(moduleUrl.href);
  {
    const session = { start: '20270113T180000Z', end: '20270113T210000Z', title: 'Kingdom Intelligence Workshop' };
    const url = new URL(googleCalendarUrl());
    assert.equal(url.origin + url.pathname, 'https://calendar.google.com/calendar/r/eventedit');
    assert.equal(url.searchParams.get('action'), 'TEMPLATE');
    assert.equal(url.searchParams.get('dates'), `${session.start}/${session.end}`);
    assert.equal(url.searchParams.get('stz'), 'America/Chicago');
    assert.equal(url.searchParams.get('etz'), 'America/Chicago');
    assert.equal(url.searchParams.get('text'), session.title);
    assert.equal(url.searchParams.get('details'), expectedDescription);
    assert.equal(url.searchParams.get('recur'), null);
    assert.equal(url.searchParams.get('ctz'), 'America/Chicago');

    assert.match(url.href, /%2F/);
  }
});
