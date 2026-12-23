#!/usr/bin/env node
/* Read-only unit regressions; transpile TypeScript with the already-installed compiler. */
const assert = require('node:assert/strict');
const Module = require('node:module');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const original = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
  if (request.startsWith('@/')) request = path.join(root, 'src', request.slice(2));
  return original.call(this, request, ...args);
};
require.extensions['.ts'] = (mod, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2020 },
  });
  mod._compile(outputText, filename);
};

const { mountainDateKey, resolveWeeklyStart, weeklyRange, weeklyFeedParams, weeklyCalendarHref, weeklyGuideHref, weeklyPosterHref } = require('../src/util/weeklyRange.ts');
const { selectWeeklyEvents, buildPosterSvgPages } = require('../src/util/weeklyPoster.ts');
const { directoryProfileHref } = require('../src/util/directoryProfileHref.ts');
const { REGION_ALL } = require('../src/constants/regions.ts');

const beforeMidnight = new Date('2026-12-23T06:59:59Z');
const afterMidnight = new Date('2026-12-23T07:00:00Z');
assert.equal(mountainDateKey(beforeMidnight), '2026-12-22');
assert.equal(mountainDateKey(afterMidnight), '2026-12-23');
assert.equal(mountainDateKey(new Date('2027-08-15T05:59:59Z')), '2027-08-14');
assert.equal(mountainDateKey(new Date('2027-08-15T06:00:00Z')), '2027-08-15');
assert.equal(resolveWeeklyStart('2027-02-30', afterMidnight), '2026-12-23');
assert.equal(resolveWeeklyStart(['2026-12-24'], afterMidnight), '2026-12-24');
let range = weeklyRange('2026-12-28');
assert.equal(range.from, '2026-12-28');
assert.equal(range.to, '2027-01-03');
range = weeklyRange('2027-03-12');
assert.equal(range.to, '2027-03-18'); // crosses US daylight saving start
assert.equal(weeklyRange('2027-11-05').to, '2027-11-11'); // crosses US daylight saving end
const { from, to, start, end } = weeklyRange('2026-12-22');
assert.deepEqual(Object.fromEntries(weeklyFeedParams('denver', from)), { from, to, region: 'denver' });
assert.deepEqual(Object.fromEntries(weeklyFeedParams(REGION_ALL, from)), { from, to });
assert.equal(weeklyGuideHref('denver', from), '/this-week/denver?date=2026-12-22');
assert.equal(weeklyPosterHref('denver', from), '/weekly-poster?region=denver&date=2026-12-22');
assert.equal(weeklyCalendarHref(REGION_ALL, from), '/?region=all-front-range&date=2026-12-22&view=week');

const ev = (id, date, time, region='denver', approved=true) => ({
  id, date, title: 'Show ' + id, start_time: time, region, is_approved: approved, venue_name: 'Test Venue',
});
const fixture = [ev(8, '2026-12-29', '12:00'), ev(2, '2026-12-22', '20:00'), ev(1, '2026-12-22T00:00:00Z', '13:00'), ev(3, '2026-12-28', '23:59'), ev(4, '2026-12-21', '23:59'), ev(5, '2026-12-24', '19:00','colorado-springs'), ev(6, '2026-12-25', '13:00', 'denver', false), null, { is_approved: true }];
const results = selectWeeklyEvents(fixture, 'denver', start, end);
assert.deepEqual(results.map(e=>e.id), [1,2,3]);
assert.deepEqual(selectWeeklyEvents(fixture, REGION_ALL, start, end).map(e=>e.id), [1,2,5,3]);
const svg = buildPosterSvgPages(results, start, end, 'denver').join('\n');
assert.match(svg, /Denver Shows/);
assert.match(svg, /Dec 22 - Dec 28/);
assert.match(svg, /Show 3/);
assert.doesNotMatch(svg, /Show [568]/);
assert.match(buildPosterSvgPages(results, start, end, REGION_ALL).join('\n'), /Front Range Shows/);
assert.deepEqual(directoryProfileHref({ slug: 'poole-and-the-gang', display_name: 'Reid Poole' }), { href: '/artists/poole-and-the-gang', valid: true });
const legacy = directoryProfileHref({ slug: 'https://www.nickdavey.com/', display_name: 'Nick Davey', home_region: 'colorado-springs' });
assert.deepEqual(legacy, { href: '/?view=all&region=colorado-springs&q=Nick+Davey', valid: false });
for (const slug of ['//example.org', '..', '%2F', 'denver', 'bad/slug', 'bad?query']) assert.equal(directoryProfileHref({ slug }).valid, false);
console.log('Weekly and directory regression tests passed (' + process.env.TZ + ').');
