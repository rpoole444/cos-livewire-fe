/**
 * Exercise actual React pages and components with isolated API fixtures.
 * No real API calls, user accounts, uploads, emails or browser state.
 * React test-renderer drives component event handlers/effects; this is not a
 * browser/visual test and does not simulate native form validity or navigation.
 */
const assert = require('node:assert/strict');
const { test, beforeEach, afterEach } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { act, create } = require('react-test-renderer');

const origin = 'https://agg-fixture.invalid';
process.env.NEXT_PUBLIC_API_URL = origin;
const sourceRoot = path.resolve(__dirname, '../src');
const resolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
  return resolveFilename.call(this, request.startsWith('@/') ? path.join(sourceRoot, request.slice(2)) : request, ...args);
};
function compile(module, filename) {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true, target: ts.ScriptTarget.ES2020,
    },
    fileName: filename,
  });
  module._compile(result.outputText, filename);
}
require.extensions['.ts'] = compile;
require.extensions['.tsx'] = compile;
require.extensions['.css'] = () => {};

const e = React.createElement;
let router;
const originalLoad = Module._load;
Module._load = function (request, ...args) {
  if (request === 'next/router') return { useRouter: () => router };
  if (request === 'next/head') return ({ children }) => e(React.Fragment, null, children);
  if (request === 'next/link') return ({ children, href, ...props }) => e('a', { ...props, href }, children);
  // Keep reviews out of the admin newsletter test: they are unrelated and
  // their own API writes are prohibited by the fixture guard below.
  if (['@/components/EventReview', '@/components/ArtistReview', '@/components/EventClaimReview'].includes(request)) return () => null;
  return originalLoad.call(this, request, ...args);
};

const { AuthProvider } = require('../src/context/AuthContext.tsx');
const Registration = require('../src/components/registration.tsx').default;
const RegisterPage = require('../src/pages/RegisterPage.tsx').default;
const ArtistSignup = require('../src/pages/artist-signup.tsx').default;
const Claim = require('../src/components/ProfileOwnershipRequest.tsx').default;
const Newsletter = require('../src/components/NewsletterPreferences.tsx').default;
const Admin = require('../src/pages/AdminService.tsx').default;
const ThisWeekGuide = require('../src/components/ThisWeekGuide.tsx').default;
const WeeklyPoster = require('../src/pages/weekly-poster.tsx').default;
const { SaveShowButton, FollowProfileButton } = require('../src/components/FanActions.tsx');
const { FAN_LIBRARY_KEY } = require('../src/util/fanLibrary.ts');

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json' },
});
const fixtureUser = {
  id: 721, first_name: 'Fixture', last_name: 'Fan',
  email: 'fixture@example.invalid', display_name: 'Fixture Fan',
  top_music_genres: [], is_admin: false,
};
const pending = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
const event = { preventDefault() {} };
const renderers = [];
let requests, unexpected, navigation, local, listeners, handler, user, confirmResult;
const originalFetch = globalThis.fetch;
const originalWindow = globalThis.window;

beforeEach(() => {
  requests = []; unexpected = []; navigation = []; local = new Map(); listeners = new Map();
  user = null; confirmResult = false;
  router = {
    pathname: '/', route: '/', asPath: '/', isReady: true, query: {},
    push: async href => { navigation.push(['push', href]); return true; },
    replace: async href => { navigation.push(['replace', href]); return true; },
  };
  handler = () => undefined;
  globalThis.window = {
    localStorage: { getItem: k => local.get(k) || null, setItem: (k, v) => local.set(k, v) },
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: (name, fn) => { if (listeners.get(name) === fn) listeners.delete(name); },
    confirm: () => confirmResult,
  };
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(String(input));
    const method = init.method || 'GET';
    const req = { url, method, init };
    requests.push(req);
    if (url.origin !== origin) {
      unexpected.push(method + ' ' + url);
      throw new Error('Non-fixture network request blocked');
    }
    const result = await handler(req);
    if (result !== undefined) return result;
    if (method === 'GET' && url.pathname === '/api/auth/session') return json({ isLoggedIn: !!user, user });
    if (method === 'GET' && url.pathname === '/api/auth/profile-picture') return json({ profile_picture_url: null });
    unexpected.push(method + ' ' + url.pathname);
    throw new Error('Unexpected fixture request: ' + method + ' ' + url.pathname);
  };
});
afterEach(async () => {
  try {
    for (const instance of renderers.splice(0)) await act(async () => instance.unmount());
    assert.deepEqual(unexpected, [], 'all requests must be explicitly handled by isolated fixtures');
  } finally {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) delete globalThis.window; else globalThis.window = originalWindow;
  }
});
const get = (req, endpoint) => req.method === 'GET' && req.url.pathname === endpoint;
const post = (req, endpoint) => req.method === 'POST' && req.url.pathname === endpoint;
const writeRequests = () => requests.filter(r => !['GET', 'HEAD'].includes(r.method));
const body = req => JSON.parse(req.init.body);
async function mount(node, auth = false) {
  let instance;
  await act(async () => { instance = create(auth ? e(AuthProvider, null, node) : node); });
  renderers.push(instance);
  return instance;
}
const strings = node => typeof node === 'string' || typeof node === 'number' ? String(node) : node?.children?.map(strings).join('') || '';
const content = instance => strings(instance.toJSON()?.children ? instance.toJSON() : { children: [].concat(instance.toJSON() || []) });
function field(instance, type, prop, value) {
  const match = instance.root.findAllByType(type).filter(n => n.props[prop] === value);
  assert.equal(match.length, 1, `Expected one ${type} with ${prop}=${value}`);
  return match[0];
}
const button = (instance, text) => {
  const matches = instance.root.findAllByType('button').filter(n => strings(n).trim() === text);
  assert.equal(matches.length, 1, 'Expected exactly one button ' + text);
  return matches[0];
};
async function change(instance, type, prop, id, value) {
  await act(async () => field(instance, type, prop, id).props.onChange({ target: { name: id, value } }));
}
async function submit(instance) {
  const form = instance.root.findByType('form');
  await act(async () => form.props.onSubmit(event));
}
async function click(instance, name) {
  const target = button(instance, name);
  assert.notEqual(target.props.disabled, true, 'Button is disabled: ' + name);
  await act(async () => target.props.onClick(event));
}
async function fillAccount(instance) {
  await change(instance, 'input', 'id', 'first-name', '  Fixture ');
  await change(instance, 'input', 'id', 'last-name', ' Fan ');
  await change(instance, 'input', 'id', 'email', ' FIXTURE@EXAMPLE.INVALID ');
  await change(instance, 'input', 'id', 'password', 'fixture-password-123');
}
async function fillMusicPage(instance, name = 'Fixture Stage') {
  await change(instance, 'input', 'name', 'display_name', name);
  await change(instance, 'input', 'name', 'contact_email', ' booking@example.invalid ');
  await act(async () => field(instance, 'input', 'name', 'profile_image').props.onChange({
    target: { name: 'profile_image', files: [new File(['fixture'], 'logo.png', { type: 'image/png' })] },
  }));
}

test('register: validates short passwords before API writes', async () => {
  const instance = await mount(e(Registration, { setAuthMode() {} }), true);
  await fillAccount(instance);
  await change(instance, 'input', 'id', 'password', 'short');
  await submit(instance);
  assert.match(content(instance), /between 8 and 128/);
  assert.equal(writeRequests().length, 0);
});

test('register: normalizes private account fields, then signs in and resumes original local claim', async () => {
  router.pathname = '/RegisterPage';
  router.query = { redirect: '/artist-signup?slug=fixture-stage&source=profile-claim', invite: 'Fixture+Invite' };
  handler = req => {
    if (post(req, '/api/auth/register')) return json({}, 201);
    if (post(req, '/api/auth/login')) { user = fixtureUser; return json({ user }); }
  };
  const instance = await mount(e(RegisterPage), true);
  await fillAccount(instance);
  await submit(instance);
  const [registration, login] = writeRequests();
  assert.equal(writeRequests().length, 2);
  assert.equal(registration.url.pathname, '/api/auth/register');
  assert.deepEqual(body(registration), {
    first_name: 'Fixture', last_name: 'Fan', displayName: 'Fixture Fan',
    email: 'fixture@example.invalid', password: 'fixture-password-123',
    user_description: '', top_music_genres: [], inviteCode: 'Fixture+Invite',
  });
  assert.equal(registration.init.credentials, 'include');
  assert.equal(login.url.pathname, '/api/auth/login');
  assert.deepEqual(body(login), { email: 'fixture@example.invalid', password: 'fixture-password-123' });
  assert.ok(navigation.some(([method, href]) => method === 'replace' && href === router.query.redirect));
});

test('register: failed automatic sign-in does not repeat successful registration', async () => {
  let continued = 0;
  handler = req => {
    if (post(req, '/api/auth/register')) return json({}, 201);
    if (post(req, '/api/auth/login')) return json({ message: 'Fixture sign-in failed' }, 401);
  };
  const instance = await mount(e(Registration, { setAuthMode() {}, onSuccess: () => continued++ }), true);
  await fillAccount(instance);
  await submit(instance);
  assert.match(content(instance), /Account created!/);
  await click(instance, 'Sign in');
  assert.equal(continued, 1);
  assert.equal(writeRequests().filter(r => r.url.pathname === '/api/auth/register').length, 1);
});

test('register: rejected registration never attempts login', async () => {
  handler = req => post(req, '/api/auth/register') ? json({ error: 'Fixture duplicate' }, 409) : undefined;
  const instance = await mount(e(Registration, { setAuthMode() {} }), true);
  await fillAccount(instance);
  await submit(instance);
  assert.match(content(instance), /Fixture duplicate/);
  assert.deepEqual(writeRequests().map(r => r.url.pathname), ['/api/auth/register']);
});

test('new profile: an existing shell routes to safe claim without POSTing old create endpoint', async () => {
  user = fixtureUser;
  handler = req => {
    if (get(req, '/api/artists/mine')) return json({ profiles: [] });
    if (get(req, '/api/artists/fixture-stage')) return json({ is_shell: true, profile_type: 'venue' });
  };
  const instance = await mount(e(ArtistSignup), true);
  await fillMusicPage(instance);
  await submit(instance);
  assert.equal(writeRequests().length, 0);
  const last = navigation.at(-1);
  assert.equal(last[0], 'push');
  const destination = new URL(last[1], origin);
  assert.equal(destination.pathname, '/artist-signup');
  assert.equal(destination.searchParams.get('source'), 'profile-claim');
  assert.equal(destination.searchParams.get('slug'), 'fixture-stage');
  assert.equal(destination.searchParams.get('type'), 'venue');
});

test('new profile: uncertain lookup rejects creation rather than risking an existing page', async () => {
  user = fixtureUser;
  handler = req => {
    if (get(req, '/api/artists/mine')) return json({ profiles: [] });
    if (get(req, '/api/artists/fixture-stage')) return json({}, 500);
  };
  const instance = await mount(e(ArtistSignup), true);
  await fillMusicPage(instance);
  await submit(instance);
  assert.equal(writeRequests().length, 0);
  assert.match(content(instance), /could not check whether this public link is available/i);
});

test('new profile: genuinely absent slug creates required payload and explicitly publishes draft', async () => {
  user = fixtureUser;
  handler = req => {
    if (get(req, '/api/artists/mine')) return json({ profiles: [] });
    if (get(req, '/api/artists/fixture-stage')) return json({}, 404);
    if (post(req, '/api/artists')) return json({ id: 89 }, 201);
    if (req.method === 'PUT' && req.url.pathname === '/api/artists/89/publish') return json({});
  };
  const instance = await mount(e(ArtistSignup), true);
  await fillMusicPage(instance);
  await submit(instance);
  const [createRequest, publish] = writeRequests();
  assert.equal(writeRequests().length, 2);
  assert.equal(createRequest.url.pathname, '/api/artists');
  assert.equal(createRequest.init.body.get('display_name'), 'Fixture Stage');
  assert.equal(createRequest.init.body.get('contact_email'), 'booking@example.invalid');
  assert.equal(createRequest.init.body.get('slug'), 'fixture-stage');
  assert.equal(createRequest.init.body.get('profile_type'), 'artist');
  assert.equal(createRequest.init.body.get('profile_image').name, 'logo.png');
  assert.equal(publish.url.pathname, '/api/artists/89/publish');
  assert.ok(navigation.some(([, href]) => href === '/UserProfile?submitted=true'));
});

const shell = { slug: 'fixture-stage', display_name: 'Fixture Stage', profile_type: 'venue', is_shell: true };
test('claim: legacy backend 404 hides claim form and never calls legacy creation', async () => {
  handler = req => {
    if (get(req, '/api/artists/fixture-stage')) return json(shell);
    if (get(req, '/api/artists/profile-claims/mine')) return json({}, 404);
  };
  const instance = await mount(e(Claim, { slug: 'fixture-stage', returnTo: '' }));
  assert.match(content(instance), /temporarily unavailable.*existing listing is unchanged/i);
  assert.equal(instance.root.findAllByType('form').length, 0);
  assert.equal(writeRequests().length, 0);
});

test('claim: pending request suppresses duplicate submission', async () => {
  handler = req => {
    if (get(req, '/api/artists/fixture-stage')) return json(shell);
    if (get(req, '/api/artists/profile-claims/mine')) return json([{ id: 10, profile_slug: shell.slug, status: 'pending' }]);
  };
  const instance = await mount(e(Claim, { slug: shell.slug, returnTo: '' }));
  assert.match(content(instance), /awaiting review/);
  assert.equal(instance.root.findAllByType('form').length, 0);
  assert.equal(writeRequests().length, 0);
});

test('claim: validates evidence, submits only verified request endpoint and leaves shell unchanged', async () => {
  handler = req => {
    if (get(req, '/api/artists/fixture-stage')) return json(shell);
    if (get(req, '/api/artists/profile-claims/mine')) return json([]);
    if (post(req, '/api/artists/profile-claims/fixture-stage')) return json({ id: 10, profile_slug: shell.slug, status: 'pending' }, 201);
  };
  const instance = await mount(e(Claim, { slug: shell.slug, returnTo: '' }));
  await change(instance, 'input', 'placeholder', 'e.g. Owner, booker, band member', 'Fixture booker');
  await submit(instance);
  assert.match(content(instance), /Please add a website link or a short explanation/);
  await change(instance, 'input', 'placeholder', 'https://...', 'javascript:alert(1)');
  await submit(instance);
  assert.match(content(instance), /beginning with https/);
  assert.equal(writeRequests().length, 0);
  await change(instance, 'input', 'placeholder', 'https://...', 'https://fixture.invalid/about');
  await submit(instance);
  assert.equal(writeRequests().length, 1);
  assert.equal(writeRequests()[0].url.pathname, '/api/artists/profile-claims/fixture-stage');
  assert.deepEqual(body(writeRequests()[0]), { relationship: 'Fixture booker', evidence_url: 'https://fixture.invalid/about' });
  assert.match(content(instance), /awaiting review/);
});

test('newsletter preference: older backend 404 offers no consent mutation', async () => {
  user = fixtureUser;
  handler = req => get(req, '/api/auth/newsletter/preferences') ? json({}, 404) : undefined;
  const instance = await mount(e(Newsletter), true);
  assert.equal(instance.toJSON(), null);
  assert.equal(writeRequests().length, 0);
});

test('newsletter preference: malformed old response cannot show usable opt-in form', async () => {
  user = fixtureUser;
  handler = req => get(req, '/api/auth/newsletter/preferences') ? json({ subscribed: 'yes', region: 'denver' }) : undefined;
  const instance = await mount(e(Newsletter), true);
  assert.match(content(instance), /email preferences could not be loaded/i);
  assert.equal(instance.root.findAllByType('form').length, 0);
  assert.equal(writeRequests().length, 0);
});

test('newsletter preference: no automatic consent; explicit region and consent submitted together', async () => {
  user = fixtureUser;
  handler = req => {
    if (get(req, '/api/auth/newsletter/preferences')) return json({ subscribed: false, region: 'denver' });
    if (req.method === 'PUT' && req.url.pathname === '/api/auth/newsletter/preferences') return json(body(req));
  };
  const instance = await mount(e(Newsletter), true);
  assert.equal(field(instance, 'input', 'type', 'checkbox').props.checked, false);
  assert.equal(button(instance, 'Save email preferences').props.disabled, true);
  assert.equal(writeRequests().length, 0);
  await act(async () => field(instance, 'input', 'type', 'checkbox').props.onChange({ target: { checked: true } }));
  await act(async () => instance.root.findByType('select').props.onChange({ target: { value: 'colorado-springs' } }));
  await submit(instance);
  assert.equal(writeRequests().length, 1);
  assert.deepEqual(body(writeRequests()[0]), { subscribed: true, region: 'colorado-springs' });
  assert.equal(writeRequests()[0].init.credentials, 'include');
  assert.match(content(instance), /preference is saved/i);
  assert.equal(button(instance, 'Save email preferences').props.disabled, true);
});

const adminFixture = req => {
  if (get(req, '/api/artists/pending') || get(req, '/api/events/claims/review')) return json([]);
  if (get(req, '/api/artists/profile-claims/admin/pending')) return json({}, 404);
  if (get(req, '/api/events/admin/summary')) return json({ counts: {}, recent_approved_events: [], recent_imports: [], quick_links: [] });
};
async function adminDraft(instance) {
  await change(instance, 'input', 'placeholder', 'What’s new on Alpine Groove Guide', 'Fixture subject');
  await act(async () => instance.root.findByType('textarea').props.onChange({ target: { value: 'Fixture message' } }));
}

test('admin newsletter: legacy preview missing explicit consent marker cannot enable send', async () => {
  user = { ...fixtureUser, is_admin: true };
  handler = req => {
    if (post(req, '/api/auth/newsletter/opt-in')) return json({ dry_run: true, recipient_count: 999, region: body(req).region });
    return adminFixture(req);
  };
  const instance = await mount(e(Admin), true);
  await adminDraft(instance);
  assert.equal(button(instance, 'Send newsletter').props.disabled, true);
  await click(instance, 'Preview recipient count');
  assert.match(content(instance), /explicit-consent newsletter endpoint is not ready.*Nothing was sent/i);
  assert.equal(button(instance, 'Send newsletter').props.disabled, true);
  assert.equal(writeRequests().length, 1);
  assert.equal(body(writeRequests()[0]).dry_run, true);
});

test('admin newsletter: verified scoped preview expires if region or draft changes, cancellation never sends', async () => {
  user = { ...fixtureUser, is_admin: true };
  handler = req => {
    if (post(req, '/api/auth/newsletter/opt-in')) {
      const payload = body(req);
      assert.equal(payload.dry_run, true, 'fixture allows previews only');
      return json({ dry_run: true, opt_in_only: true, region: payload.region, recipient_count: 2 });
    }
    return adminFixture(req);
  };
  const instance = await mount(e(Admin), true);
  await adminDraft(instance);
  await click(instance, 'Preview recipient count');
  assert.equal(button(instance, 'Send newsletter').props.disabled, false);
  await click(instance, 'Send newsletter'); // browser confirmation is mocked false
  assert.equal(writeRequests().length, 1);
  await act(async () => instance.root.findByType('select').props.onChange({ target: { value: 'denver' } }));
  assert.equal(button(instance, 'Send newsletter').props.disabled, true);
  await click(instance, 'Preview recipient count');
  assert.equal(button(instance, 'Send newsletter').props.disabled, false);
  await change(instance, 'input', 'placeholder', 'What’s new on Alpine Groove Guide', 'Changed subject');
  assert.equal(button(instance, 'Send newsletter').props.disabled, true);
  assert.match(content(instance), /Preview the opted-in audience again/);
  assert.equal(writeRequests().length, 2);
  assert.ok(writeRequests().every(r => body(r).dry_run === true));
});

const show = { id: 5, slug: 'fixture-jazz', title: 'Fixture Jazz', startTime: '2027-01-01T19:00:00', timeKnown: true, venueName: 'Fixture room', city: 'Denver', region: 'denver', imageUrl: null };
const profile = { id: 6, slug: 'fixture-band', name: 'Fixture Band', type: 'artist' };
test('fan actions: two buttons share local state; follows are separate, and no backend mutation', async () => {
  const instance = await mount(e(React.Fragment, null, e(SaveShowButton, { show }), e(SaveShowButton, { show, compact: true }), e(FollowProfileButton, { profile })));
  const saves = () => instance.root.findAllByType('button').filter(b => /(?:Save show|Remove saved show):/.test(b.props['aria-label']));
  assert.equal(saves().length, 2);
  assert.ok(saves().every(b => !b.props['aria-pressed'] && !b.props.disabled));
  await act(async () => saves()[0].props.onClick({ stopPropagation() {} }));
  assert.ok(saves().every(b => b.props['aria-pressed']));
  await click(instance, 'Follow artist');
  assert.equal(button(instance, 'Following').props['aria-pressed'], true);
  const stored = JSON.parse(local.get(FAN_LIBRARY_KEY));
  assert.equal(stored.shows[0].id, show.id);
  assert.equal(stored.follows[0].id, profile.id);
  await act(async () => saves()[1].props.onClick({ stopPropagation() {} }));
  assert.ok(saves().every(b => !b.props['aria-pressed']));
  assert.equal(JSON.parse(local.get(FAN_LIBRARY_KEY)).follows.length, 1);
  assert.equal(requests.length, 0);
});

const concert = (id, date, region, approved = true) => ({ id, slug: 'fixture-show-' + id, title: 'Fixture Show ' + id, date, region, is_approved: approved, start_time: '19:00', venue_name: 'Fixture Stage' });
const weeklyFeed = [
  concert(1, '2027-01-01', 'denver'), concert(2, '2027-01-07', 'denver'),
  concert(3, '2027-01-08', 'denver'), concert(4, '2027-01-04', 'boulder'),
  concert(5, '2027-01-02', 'denver', false),
];
test('weekly guide and printable poster request exact regional seven-day window and render same approved shows', async () => {
  handler = req => get(req, '/api/events') ? json(weeklyFeed) : undefined;
  const guide = await mount(e(ThisWeekGuide, { initialRegion: 'denver', date: '2027-01-01' }));
  const poster = await mount(e(WeeklyPoster, { region: 'denver', date: '2027-01-01' }));
  for (const instance of [guide, poster]) {
    assert.match(content(instance), /2 shows this week/);
    assert.match(content(instance), /Fixture Show 1/);
    assert.match(content(instance), /Fixture Show 2/);
    assert.doesNotMatch(content(instance), /Fixture Show [345]/);
  }
  assert.equal(requests.length, 2);
  assert.ok(requests.every(r => r.url.pathname === '/api/events' && r.url.searchParams.get('region') === 'denver' && r.url.searchParams.get('from') === '2027-01-01' && r.url.searchParams.get('to') === '2027-01-07'));
  assert.ok(guide.root.findAllByType('a').some(a => a.props.href === '/weekly-poster?region=denver&date=2027-01-01'));
  assert.ok(poster.root.findAllByType('a').some(a => a.props.href === '/this-week/denver?date=2027-01-01'));
  assert.ok(poster.root.findAll(n => n.props.dangerouslySetInnerHTML?.__html?.includes('Fixture Show 1')).length > 0);
});

test('weekly poster switches formats without refetching or losing the full calendar list', async () => {
  const feed = Array.from({length: 120}, (_, i) => ({ ...concert(i + 1, `2027-01-0${Math.floor(i / 20) + 1}`, 'denver'), title: `Busy Week Show ${i + 1} Featuring Many Guests` }));
  handler = req => get(req, '/api/events') ? json(feed) : undefined;
  const instance = await mount(e(WeeklyPoster, { region: 'denver', date: '2027-01-01' }));
  const svgs = () => instance.root.findAll(n => n.props.dangerouslySetInnerHTML?.__html?.includes('<svg'));
  assert.equal(svgs().length, 1);
  assert.match(content(instance), /Showing \d+ of 120 shows/);
  assert.match(content(instance), /Busy Week Show 120/);
  await click(instance, 'Complete guide');
  assert.ok(svgs().length > 1);
  assert.equal(svgs().flatMap(n => n.props.dangerouslySetInnerHTML.__html.match(/<title>/g)).length, 120);
  await click(instance, 'All shows · long image');
  assert.equal(svgs().length, 1);
  assert.equal(svgs()[0].props.dangerouslySetInnerHTML.__html.match(/<title>/g).length, 120);
  assert.equal(requests.length, 1);
  await click(instance, 'One-page social');
  assert.equal(svgs().length, 1);
});

test('weekly poster distinguishes loading/error from a verified empty feed and retries', async () => {
  const delayed = pending();
  let count = 0;
  handler = req => get(req, '/api/events') ? (++count === 1 ? delayed.promise : json([])) : undefined;
  const instance = await mount(e(WeeklyPoster, { region: 'denver', date: '2027-01-01' }));
  assert.match(content(instance), /Loading shows/);
  assert.doesNotMatch(content(instance), /No approved events found/);
  await act(async () => delayed.resolve(json({}, 503)));
  assert.match(content(instance), /Shows unavailable/);
  assert.doesNotMatch(content(instance), /No approved events found/);
  await click(instance, 'Try again');
  assert.match(content(instance), /0 shows this week/);
  assert.match(content(instance), /No approved events found/);
  assert.equal(count, 2);
});

test('weekly guide discards a stale response after changing the selected region', async () => {
  const denver = pending();
  handler = req => {
    if (!get(req, '/api/events')) return;
    if (req.url.searchParams.get('region') === 'denver') return denver.promise;
    return json([concert(4, '2027-01-04', 'boulder')]);
  };
  const instance = await mount(e(ThisWeekGuide, { initialRegion: 'denver', date: '2027-01-01' }));
  await act(async () => instance.update(e(ThisWeekGuide, { initialRegion: 'boulder', date: '2027-01-01' })));
  assert.match(content(instance), /Fixture Show 4/);
  await act(async () => denver.resolve(json([concert(1, '2027-01-01', 'denver')])));
  assert.match(content(instance), /Fixture Show 4/);
  assert.doesNotMatch(content(instance), /Fixture Show 1/);
  assert.equal(requests[0].init.signal.aborted, true);
});

test('new profile: venue requires address and city before trying to create', async () => {
  user = fixtureUser;
  handler = req => get(req, '/api/artists/mine') ? json({ profiles: [] }) : undefined;
  const instance = await mount(e(ArtistSignup, { initialProfileType: 'venue' }), true);
  await fillMusicPage(instance);
  await submit(instance);
  assert.match(content(instance), /Venue street address and city are required/);
  assert.equal(writeRequests().length, 0);
  assert.equal(requests.filter(r => r.url.pathname === '/api/artists/fixture-stage').length, 0);
});

test('new profile: publication failure explains that draft was saved, not falsely claiming live success', async () => {
  user = fixtureUser;
  handler = req => {
    if (get(req, '/api/artists/mine')) return json({ profiles: [] });
    if (get(req, '/api/artists/fixture-stage')) return json({}, 404);
    if (post(req, '/api/artists')) return json({ id: 89 }, 201);
    if (req.method === 'PUT' && req.url.pathname === '/api/artists/89/publish') return json({}, 503);
  };
  const instance = await mount(e(ArtistSignup), true);
  await fillMusicPage(instance);
  await submit(instance);
  assert.match(content(instance), /Your page draft was saved/);
  assert.equal(writeRequests().length, 2);
  assert.equal(navigation.some(([, href]) => href === '/UserProfile?submitted=true'), false);
});

test('claim: managed artist cannot be taken over by filing a shell claim', async () => {
  handler = req => {
    if (get(req, '/api/artists/fixture-stage')) return json({ ...shell, is_shell: false });
    if (get(req, '/api/artists/profile-claims/mine')) return json([]);
  };
  const instance = await mount(e(Claim, { slug: shell.slug, returnTo: '' }));
  assert.match(content(instance), /already managed/i);
  assert.equal(instance.root.findAllByType('form').length, 0);
  assert.equal(writeRequests().length, 0);
});

test('newsletter preference: failed mutation preserves unconfirmed state rather than claiming success', async () => {
  user = fixtureUser;
  handler = req => {
    if (get(req, '/api/auth/newsletter/preferences')) return json({ subscribed: false, region: 'denver' });
    if (req.method === 'PUT' && req.url.pathname === '/api/auth/newsletter/preferences') return json({ message: 'Fixture consent save unavailable' }, 503);
  };
  const instance = await mount(e(Newsletter), true);
  await act(async () => field(instance, 'input', 'type', 'checkbox').props.onChange({ target: { checked: true } }));
  await submit(instance);
  assert.match(content(instance), /Fixture consent save unavailable/);
  assert.doesNotMatch(content(instance), /preference is saved/i);
  assert.equal(button(instance, 'Save email preferences').props.disabled, false);
  assert.equal(writeRequests().length, 1);
});

for (const scenario of [
  { name: 'missing capability route', reply: () => json({}, 404) },
  { name: 'wrong region', reply: () => json({ dry_run: true, opt_in_only: true, region: 'boulder', recipient_count: 12 }) },
  { name: 'zero opted-in recipients', reply: req => json({ dry_run: true, opt_in_only: true, region: body(req).region, recipient_count: 0 }) },
]) {
  test('admin newsletter: ' + scenario.name + ' leaves send disabled', async () => {
    user = { ...fixtureUser, is_admin: true };
    handler = req => post(req, '/api/auth/newsletter/opt-in') ? scenario.reply(req) : adminFixture(req);
    const instance = await mount(e(Admin), true);
    await adminDraft(instance);
    await click(instance, 'Preview recipient count');
    assert.equal(button(instance, 'Send newsletter').props.disabled, true);
    assert.equal(writeRequests().length, 1);
    assert.equal(body(writeRequests()[0]).dry_run, true);
  });
}

// The global setting covers all Next Image instances, including profile/admin
// components and future call sites that forget the individual unoptimized prop.
test('Next.js bypasses runtime image transformations across AGG', () => {
  const config = require('../next.config.js');
  assert.equal(config.images?.unoptimized, true);
});


test('Get Down Ball production preview stays unlisted and disables prelaunch actions', async () => {
  const { default: Preview, getServerSideProps } = require('../src/pages/get-down-ball.tsx');
  const previous = process.env.VERCEL_ENV;
  try {
    const headers = {};
    const ctx = { res: { setHeader: (k, v) => { headers[k] = v; } } };
    process.env.VERCEL_ENV = 'production';
    assert.deepEqual(await getServerSideProps(ctx), { props: {} });
    process.env.VERCEL_ENV = 'preview';
    assert.deepEqual(await getServerSideProps(ctx), { props: {} });
    assert.equal(headers['X-Robots-Tag'], 'noindex, nofollow');
    assert.equal(headers['Cache-Control'], 'private, no-store');
    // Render as actual server HTML, without the minimal client-side window fixture.
    const fakeWindow = globalThis.window;
    let html;
    delete globalThis.window;
    try {
      html = require('react-dom/server').renderToStaticMarkup(e(Preview));
    } finally {
      globalThis.window = fakeWindow;
    }
    assert.match(html, /Unlisted planning preview/);
    assert.match(html, /pending final confirmation/);
    assert.match(html, /name="robots" content="noindex,nofollow"/);
    assert.match(html, /poster-concept\.webp/);
    assert.match(html, /disabled=""[^>]*>Tickets coming later/);
    assert.match(html, /disabled=""[^>]*>Signup not open yet/);
    assert.doesNotMatch(html, /<form|type="email"|type="submit"/);
    for (const href of [
  "https://pikespeakbulletin.org/education/ute-pass-elementary-school-teacher-ian-ferguson/",
  "https://www.facebook.com/profile.php?id=61595259794805",
  "https://www.reidpoole.com/bands/poole-and-the-gang",
  "https://www.coloradocollege.edu/basics/contact/directory/people/horanzy_matt.html"
]) {
      assert.ok(html.includes('href="' + href + '" target="_blank" rel="noopener noreferrer"'), 'Missing safe artist link: ' + href);
    }
    assert.equal(requests.length, 0);
  } finally {
    if (previous === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = previous;
  }
});
