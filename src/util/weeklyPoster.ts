import dayjs from 'dayjs';
import { getRegionLabel, REGION_ALL, RegionFilterValue } from '@/constants/regions';
import { Event } from '@/interfaces/interfaces';
import { parseLocalDayjs } from '@/util/dateHelper';

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1350;

const CONTENT_TOP = 262;
const FOOTER_HEIGHT = 108;
const CONTENT_BOTTOM = POSTER_HEIGHT - FOOTER_HEIGHT;
const MARGIN = 48;
const GAP = 24;

export type PosterFormat = 'social' | 'full' | 'tall';
export const POSTER_FORMATS = [
  { value: 'social', label: 'One-page social' },
  { value: 'full', label: 'Complete guide' },
  { value: 'tall', label: 'All shows · long image' },
] as const;

const escapeXml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

const dayLabel = (event: Event) => {
  const parsed = parseLocalDayjs(event.date);
  return parsed.isValid() ? parsed.format('ddd, MMM D').toUpperCase() : 'DATE TBA';
};
const timeLabel = (event: Event) => {
  const time = dayjs(`1970-01-01T${event.start_time || ''}`);
  return event.start_time && time.isValid() ? time.format('h:mm A') : 'Time TBA';
};

// Estimate glyph widths conservatively, without needing a browser or external fonts.
// Use the same measure for line wrapping and the title/venue baseline calculations.
const units = (s: string) => Array.from(s).reduce((width, c) => width + (
  /[ilI1.,:;!|']/u.test(c) ? 0.37 : /[MW@#%&]/u.test(c) ? 0.92 : /[A-Z0-9]/u.test(c) ? 0.72 : /[\u2e80-\uffff]/u.test(c) ? 1.05 : c === ' ' ? 0.34 : 0.61
), 0);
const wrap = (value: string, width: number, size: number, maxLines: number) => {
  const max = width / size;
  const lines: string[] = [];
  let line = '';
  const words = value.trim().split(/\s+/u).filter(Boolean);
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (units(next) <= max) { line = next; continue; }
    if (line) { lines.push(line); line = ''; }
    for (const char of Array.from(word)) {
      if (line && units(line + char) > max) { lines.push(line); line = ''; }
      line += char;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const short = lines.slice(0, maxLines);
  let last = short[maxLines - 1];
  while (last && units(last + '…') > max) last = Array.from(last).slice(0, -1).join('');
  short[maxLines - 1] = last.trimEnd() + '…';
  return short;
};

export const formatWeeklyEventLine = (event: Event) => {
  const eventDate = parseLocalDayjs(event.date);
  const date = eventDate.isValid() ? eventDate.format('ddd, MMM D') : 'Date TBA';
  const time = timeLabel(event);
  const region = event.region ? ` (${getRegionLabel(event.region)})` : '';
  const venue = event.venue_name || event.location || 'Venue TBA';
  return `${date} - ${time} - ${event.title} at ${venue}${region}`;
};

export const getWeeklyEvents = (events: Event[], weekStart: dayjs.Dayjs, weekEnd: dayjs.Dayjs) => (
  events
    .filter((event) => {
      const parsed = parseLocalDayjs(event.date);
      if (!parsed.isValid()) return false;
      return (
        (parsed.isSame(weekStart, 'day') || parsed.isAfter(weekStart, 'day')) &&
        (parsed.isSame(weekEnd, 'day') || parsed.isBefore(weekEnd, 'day'))
      );
    })
    .sort((a, b) => {
      const aDate = parseLocalDayjs(a.date);
      const bDate = parseLocalDayjs(b.date);
      return `${aDate.isValid() ? aDate.format('YYYY-MM-DD') : a.date} ${a.start_time || ''}`
        .localeCompare(`${bDate.isValid() ? bDate.format('YYYY-MM-DD') : b.date} ${b.start_time || ''}`);
    })
);

export const selectWeeklyEvents = (events: unknown[], region: RegionFilterValue, weekStart: dayjs.Dayjs, weekEnd: dayjs.Dayjs) =>
  getWeeklyEvents(events.filter((event): event is Event => {
    if (!event || typeof event !== 'object') return false;
    const item = event as Partial<Event>;
    return Boolean(item.is_approved === true && typeof item.date === 'string' &&
      (region === REGION_ALL || item.region === region));
  }), weekStart, weekEnd);

type Layout = { columns: number; width: number; titleSize: number; detailSize: number; line: number; detailLine: number; spacing: number; header: number; maxTitle: number; maxDetail: number };
type Row = { event: Event; day: string; title: string[]; detail: string[]; height: number };
export type PosterPage = { svg: string; width: number; height: number; eventCount: number };
export type PosterResult = { pages: PosterPage[]; total: number; shown: number };
const layoutFor = (columns: number, dense: boolean): Layout => ({
  columns, width: (POSTER_WIDTH - MARGIN * 2 - GAP * (columns - 1)) / columns,
  titleSize: dense ? 22 : 28, detailSize: dense ? 18 : 23,
  line: dense ? 25 : 32, detailLine: dense ? 21 : 27,
  spacing: dense ? 8 : 13, header: dense ? 37 : 44,
  maxTitle: dense ? 2 : 3, maxDetail: dense ? 2 : 3,
});
const createRows = (events: Event[], layout: Layout, region: RegionFilterValue): Row[] => events.map(event => {
  const title = wrap(event.title || 'Untitled show', layout.width - 8, layout.titleSize, layout.maxTitle);
  const venue = event.venue_profile_display_name || event.venue_name || event.location || 'Venue TBA';
  const city = region === REGION_ALL ? event.venue_profile_city || (event.region ? getRegionLabel(event.region) : '') : '';
  const detail = wrap(`${timeLabel(event)} · ${venue}${city ? ` · ${city}` : ''}`, layout.width - 8, layout.detailSize, layout.maxDetail);
  return { event, day: dayLabel(event), title, detail,
    height: title.length * layout.line + detail.length * layout.detailLine + layout.spacing };
});
// Columns are chronological and repeat the day label when a day continues into the next column.
const pack = (rows: Row[], layout: Layout, available: number): Row[][] => {
  const result: Row[][] = [];
  let current: Row[] = [];
  let used = 0;
  for (const row of rows) {
    let header = current.at(-1)?.day === row.day ? 0 : layout.header;
    if (current.length && used + header + row.height > available) {
      result.push(current); current = []; used = 0; header = layout.header;
    }
    current.push(row); used += header + row.height;
  }
  if (current.length) result.push(current);
  return result;
};
const balancedHeight = (rows: Row[], layout: Layout) => {
  let min = 0, max = rows.reduce((sum, row) => sum + row.height + layout.header, 0);
  while (min < max) {
    const mid = Math.floor((min + max) / 2);
    if (pack(rows, layout, mid).length <= layout.columns && mid >= Math.max(0, ...rows.map(row => row.height + layout.header))) max = mid;
    else min = mid + 1;
  }
  return min;
};
const renderColumns = (cols: Row[][], layout: Layout, height: number) => cols.map((rows, index) => {
  let y = CONTENT_TOP;
  let day = '';
  const x = MARGIN + index * (layout.width + GAP);
  const items = rows.map(row => {
    let markup = '';
    if (day !== row.day) {
      day = row.day;
      markup += `<rect x="${x}" y="${y}" width="${layout.width}" height="${layout.header - 8}" rx="5" fill="#DDE7D7"/><text x="${x + 9}" y="${y + layout.header - 17}" font-size="${layout.detailSize}" font-weight="700" letter-spacing="1" fill="#123E35">${escapeXml(day)}</text>`;
      y += layout.header;
    }
    markup += `<g><title>${escapeXml(formatWeeklyEventLine(row.event))}</title>`;
    for (const line of row.title) {
      markup += `<text x="${x + 3}" y="${y + layout.titleSize}" font-size="${layout.titleSize}" font-weight="700" fill="#182F2B">${escapeXml(line)}</text>`;
      y += layout.line;
    }
    for (const line of row.detail) {
      markup += `<text x="${x + 3}" y="${y + layout.detailSize}" font-size="${layout.detailSize}" fill="#40544D">${escapeXml(line)}</text>`;
      y += layout.detailLine;
    }
    y += layout.spacing;
    return markup + '</g>';
  }).join('');
  const divider = index ? `<line x1="${x - GAP / 2}" y1="${CONTENT_TOP}" x2="${x - GAP / 2}" y2="${height - FOOTER_HEIGHT - 12}" stroke="#CBD5C9" stroke-width="1"/>` : '';
  return divider + items;
}).join('');

const renderPage = (cols: Row[][], layout: Layout, height: number, weekStart: dayjs.Dayjs, weekEnd: dayjs.Dayjs, region: RegionFilterValue, page: number, count: number, total: number, shown: number, format: PosterFormat): PosterPage => {
  const regionTitle = region === REGION_ALL ? 'Front Range Shows' : `${getRegionLabel(region)} Shows`;
  const regionSize = Math.min(52, Math.floor(960 / Math.max(1, units(regionTitle))));
  const eventCount = cols.reduce((sum, col) => sum + col.length, 0);
  const summary = format === 'social' && shown < total ? `${shown} OF ${total} SHOWS · FULL LIST ONLINE` : `${total} ${total === 1 ? 'SHOW' : 'SHOWS'}${count > 1 ? ` · PAGE ${page} OF ${count}` : ' · LIVE & LOCAL'}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${POSTER_WIDTH}" height="${height}" viewBox="0 0 ${POSTER_WIDTH} ${height}" style="display:block;width:100%;height:auto;max-width:100%;" font-family="Arial, Helvetica, sans-serif" role="img" aria-label="${escapeXml(`${regionTitle}, ${weekStart.format('MMM D')} - ${weekEnd.format('MMM D')}. ${summary}`)}">
  <rect width="1080" height="${height}" fill="#FAF7EF"/>
  <rect width="1080" height="222" fill="#173E35"/>
  <path d="M805 222 L958 53 L1080 185 L1080 222 Z" fill="#255347"/><path d="M887 222 L1004 98 L1080 177 L1080 222 Z" fill="#326452"/>
  <path d="M48 62 L65 35 L79 52 L93 30 L112 62 Z" fill="none" stroke="#EBC37B" stroke-width="4" stroke-linejoin="round"/>
  <text x="130" y="54" fill="#F7EDD7" font-size="22" font-weight="700" letter-spacing="2">ALPINE GROOVE GUIDE</text>
  <text x="48" y="105" fill="#EBC37B" font-size="23" font-weight="700" letter-spacing="3">THIS WEEK IN LIVE MUSIC</text>
  <text x="48" y="163" fill="#FAF7EF" font-size="${regionSize}" font-weight="800">${escapeXml(regionTitle)}</text>
  <text x="48" y="200" fill="#DDE7D7" font-size="25" font-weight="600">${escapeXml(`${weekStart.format('MMM D')} - ${weekEnd.format('MMM D')}`)}</text>
  <rect x="0" y="222" width="1080" height="5" fill="#CA8E3A"/>
  <text x="48" y="250" fill="#53675F" font-size="19" font-weight="700" letter-spacing="1">${escapeXml(summary)}</text>
  ${renderColumns(cols, layout, height)}
  <rect y="${height - FOOTER_HEIGHT}" width="1080" height="${FOOTER_HEIGHT}" fill="#173E35"/>
  <text x="48" y="${height - 60}" fill="#F7EDD7" font-size="27" font-weight="800">APP.ALPINEGROOVEGUIDE.COM</text>
  <text x="48" y="${height - 29}" fill="#EBC37B" font-size="20" font-weight="600">Full calendar, tickets &amp; details online</text>
  <text x="1032" y="${height - 29}" fill="#DDE7D7" text-anchor="end" font-size="17" font-weight="600">LOCAL MUSIC · HUMAN CURATED</text>
  </svg>`;
  return { svg, width: POSTER_WIDTH, height, eventCount };
};

export const buildWeeklyPoster = (events: Event[], weekStart: dayjs.Dayjs, weekEnd: dayjs.Dayjs, region: RegionFilterValue = REGION_ALL, format: PosterFormat = 'social'): PosterResult => {
  const total = events.length;
  const available = CONTENT_BOTTOM - CONTENT_TOP - 8;
  const standard = layoutFor(2, false);
  const dense = layoutFor(3, true);
  let layout = standard;
  let rows = createRows(events, layout, region);
  let cols = pack(rows, layout, available);
  let height = POSTER_HEIGHT;
  if (format === 'social' && cols.length > layout.columns) {
    layout = dense;
    rows = createRows(events, layout, region);
    cols = pack(rows, layout, available);
    // Round-robin across days, preserving chronological ordering after selection.
    // This never silently drops shows: both the graphic and UI show coverage counts.
    if (cols.length > layout.columns) {
      const days = new Map<string, Row[]>();
      rows.forEach(row => days.set(row.day, [...(days.get(row.day) || []), row]));
      const selected = new Set<Row>();
      const queues = Array.from(days.values());
      let more = true;
      while (more) {
        more = false;
        for (const queue of queues) {
          const row = queue.shift();
          if (!row) continue;
          selected.add(row);
          if (pack(rows.filter(item => selected.has(item)), layout, available).length <= layout.columns) more = true;
          else selected.delete(row);
        }
      }
      rows = rows.filter(row => selected.has(row));
      cols = pack(rows, layout, available);
    }
  } else if (format === 'tall') {
    const required = balancedHeight(rows, layout);
    height = Math.min(16000, Math.max(POSTER_HEIGHT, CONTENT_TOP + required + FOOTER_HEIGHT + 8));
    cols = pack(rows, layout, height - CONTENT_TOP - FOOTER_HEIGHT - 8);
  }
  const shown = rows.length;
  if (format === 'social' || format === 'tall') {
    // Keep short posters balanced rather than filling the left column first.
    const balanced = balancedHeight(rows, layout);
    if (balanced <= height - CONTENT_TOP - FOOTER_HEIGHT - 8) cols = pack(rows, layout, balanced);
  }
  const pages: Row[][][] = [];
  for (let index = 0; index < cols.length; index += layout.columns) pages.push(cols.slice(index, index + layout.columns));
  if (!pages.length) pages.push([]);
  return { total, shown, pages: pages.map((page, index) => renderPage(page, layout, height, weekStart, weekEnd, region, index + 1, pages.length, total, shown, format)) };
};

export const buildPosterSvgPages = (events: Event[], weekStart: dayjs.Dayjs, weekEnd: dayjs.Dayjs, region: RegionFilterValue = REGION_ALL, format: PosterFormat = 'full') =>
  buildWeeklyPoster(events, weekStart, weekEnd, region, format).pages.map(page => page.svg);
