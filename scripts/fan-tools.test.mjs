import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FAN_LIBRARY_KEY, parseFanLibrary, normalizeShow, normalizeFollow,
  toggleSavedShow, toggleFollowedProfile,
} from '../src/util/fanLibrary.ts';
import { buildCalendarExport } from '../src/util/calendarExport.ts';

const show = {
  id: 42, slug: 'my-show', title: 'A show', startTime: '2027-01-01T19:00:00',
  timeKnown: true, venueName: 'Room', city: 'Denver', region: 'denver', imageUrl: null,
};
const artist = { id: 43, slug: 'local-band', name: 'Local Band', type: 'artist' };
const venue = { id: 44, slug: 'my-venue', name: 'My Venue', type: 'venue' };

test('parses malformed storage safely; deduplicates stable IDs; rejects invalid routes', () => {
  assert.deepEqual(parseFanLibrary('{broken'), { shows: [], follows: [] });
  assert.equal(normalizeShow({ ...show, slug: 'https://other.site' }), null);
  assert.equal(normalizeFollow({ ...artist, slug: '../secret' }), null);
  assert.equal(parseFanLibrary(JSON.stringify({
    shows: [show, show, { ...show, id: 0 }],
    follows: [artist, venue, artist],
  })).shows.length, 1);
  const parsed = parseFanLibrary(JSON.stringify({ follows: [artist, venue, artist] }));
  assert.equal(parsed.follows.length, 2);
  assert.deepEqual(normalizeShow({ ...show, email: 'dont-store@example.test' }), show);
});

test('saves and removes shows independently from following profiles', () => {
  const memory = new Map();
  globalThis.window = {
    localStorage: {
      getItem: key => memory.get(key) || null,
      setItem: (key, value) => memory.set(key, value),
    },
  };
  try {
    toggleSavedShow(show);
    toggleFollowedProfile(artist);
    toggleFollowedProfile(venue);
    assert.deepEqual(parseFanLibrary(memory.get(FAN_LIBRARY_KEY)), {
      shows: [show], follows: [artist, venue],
    });
    toggleSavedShow({ ...show, title: 'Updated title' });
    toggleFollowedProfile(artist);
    assert.deepEqual(parseFanLibrary(memory.get(FAN_LIBRARY_KEY)), { shows: [], follows: [venue] });
  } finally {
    delete globalThis.window;
  }
});

const now = new Date('2026-12-22T00:00:00Z');
const event = {
  id: show.id, slug: show.slug, title: 'Music; 🎷, Co.\\Live\nLine 2',
  date: '2027-01-01T00:00:00.000Z', start_time: '21:00', end_time: '00:30:00',
};
const unfold = ics => ics.replace(/\r\n /g, '');

test('calendar export has stable URL/UID, Mountain timezone, escaped content, overnight end', () => {
  const ics = buildCalendarExport(event, 'Venue, Denver', now);
  const text = unfold(ics);
  assert.match(text, /DTSTART;TZID=America\/Denver:20270101T210000/);
  assert.match(text, /DTEND;TZID=America\/Denver:20270102T003000/);
  assert.match(text, /DTSTAMP:20261222T000000Z/);
  assert.match(text, /UID:show-42@alpinegrooveguide.com/);
  assert.match(text, /URL:https:\/\/app.alpinegrooveguide.com\/eventRouter\/my-show/);
  assert.match(text, /SUMMARY:Music\\; 🎷\\, Co\.\\\\Live\\nLine 2/);
  assert.match(text, /LOCATION:Venue\\, Denver/);
  assert.match(text, /TZOFFSETTO:-0600/);
  assert.match(text, /TZOFFSETTO:-0700/);
  assert.match(text, /END:VCALENDAR\r\n$/);
});

test('date-only export is transparent, explicitly time TBA, and uses all-day date', () => {
  const text = unfold(buildCalendarExport({
    ...event, date: '2028-02-29', start_time: null, end_time: null,
  }, '', now));
  assert.match(text, /DTSTART;VALUE=DATE:20280229/);
  assert.match(text, /DTEND;VALUE=DATE:20280301/);
  assert.match(text, /TRANSP:TRANSPARENT/);
  assert.match(text, /Show time TBA/);
  assert.doesNotMatch(text, /BEGIN:VTIMEZONE/);
});

test('invalid dates rejected; invalid times use date only; UTF-8 line folding has no split characters', () => {
  assert.equal(buildCalendarExport({ ...event, date: '2027-02-30' }, '', now), null);
  assert.match(buildCalendarExport({ ...event, start_time: '25:60' }, '', now), /DTSTART;VALUE=DATE/);
  const title = '🎷 musical soirée '.repeat(20);
  const ics = buildCalendarExport({ ...event, title }, '', now);
  assert.ok(ics.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
  assert.ok(unfold(ics).includes(`SUMMARY:${title}`));
});
