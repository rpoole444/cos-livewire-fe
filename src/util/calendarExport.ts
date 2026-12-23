type ExportEvent = {
  id: number;
  slug: string;
  title: string;
  date: string;
  start_time?: string | null;
  end_time?: string | null;
};
const APP_URL = 'https://app.alpinegrooveguide.com';
const encoder = new TextEncoder();

function parseDate(value: string): string | null {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/);
  if (!match) return null;
  const iso = match.slice(1).join('-');
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null;
}

function nextDay(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function parseTime(value?: string | null): string | null {
  const match = String(value || '').trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/);
  if (!match) return null;
  const hour = Number(match[1]); const minute = Number(match[2]); const second = Number(match[3] || 0);
  if (hour > 23 || minute > 59 || second > 59) return null;
  return [hour, minute, second].map(n => String(n).padStart(2, '0')).join('');
}

function escapeText(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

// RFC 5545 content lines are at most 75 UTF-8 octets, with continuation space.
function foldLine(line: string) {
  const pieces: string[] = [];
  let piece = '';
  let bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 75) {
      pieces.push(piece);
      piece = ' ';
      bytes = 1;
    }
    piece += character;
    bytes += size;
  }
  pieces.push(piece);
  return pieces.join('\r\n');
}

const mountainTimezone = [
  'BEGIN:VTIMEZONE',
  'TZID:America/Denver',
  'X-LIC-LOCATION:America/Denver',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:-0700',
  'TZOFFSETTO:-0600',
  'TZNAME:MDT',
  'DTSTART:20070311T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:-0600',
  'TZOFFSETTO:-0700',
  'TZNAME:MST',
  'DTSTART:20071104T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
];

export function buildCalendarExport(event: ExportEvent, location: string, now = new Date()): string | null {
  const day = parseDate(String(event.date || ''));
  if (!day || !Number.isSafeInteger(Number(event.id)) || !/^[a-z0-9][a-z0-9_-]{0,159}$/i.test(event.slug)) return null;
  const start = parseTime(event.start_time);
  const end = start ? parseTime(event.end_time) : null;
  const compact = (value: string) => value.replace(/-/g, '');
  const url = `${APP_URL}/eventRouter/${event.slug}`;
  const description = start
    ? `Check Alpine Groove Guide for the latest show details: ${url}`
    : `Show time TBA. Check Alpine Groove Guide before travelling: ${url}`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Alpine Groove Guide//Live music//EN',
    'CALSCALE:GREGORIAN',
    ...(start ? mountainTimezone : []),
    'BEGIN:VEVENT',
    `UID:show-${event.id}@alpinegrooveguide.com`,
    `DTSTAMP:${now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')}`,
    start ? `DTSTART;TZID=America/Denver:${compact(day)}T${start}` : `DTSTART;VALUE=DATE:${compact(day)}`,
    ...(start && end && end !== start ? [`DTEND;TZID=America/Denver:${compact(end < start ? nextDay(day) : day)}T${end}`] : []),
    ...(!start ? [`DTEND;VALUE=DATE:${compact(nextDay(day))}`, 'TRANSP:TRANSPARENT'] : []),
    `SUMMARY:${escapeText(event.title)}`,
    ...(location ? [`LOCATION:${escapeText(location)}`] : []),
    `DESCRIPTION:${escapeText(description)}`,
    `URL:${url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(foldLine).join('\r\n') + '\r\n';
}
