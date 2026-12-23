/* Run with node scripts/profile-onboarding-regression.js. No API writes. */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function loadSource(filename) {
  const source = readFileSync(path.resolve(__dirname, '../src/util', filename), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, {
    exports: module.exports,
    module,
    URLSearchParams,
    require: (specifier) => {
      if (specifier === './slugify') return loadSource('slugify.ts');
      throw new Error('Unexpected dependency ' + specifier);
    },
  });
  return module.exports;
}

const helpers = loadSource('profileOnboarding.ts');
assert.equal(helpers.profileSlug('Poole & The Gang'), 'poole-the-gang');
assert.equal(helpers.profileSlug('  Nick Davey! '), 'nick-davey');
assert.equal(helpers.isValidProfileSlug('my-new-room'), true);
for (const slug of ['https:/www.nickdavey.com', 'profile-claims', 'mine', 'Invalid-Slug', 'a--b', '../venue', 'a'.repeat(161), '']) {
  assert.equal(helpers.isValidProfileSlug(slug), false, slug);
}

assert.equal(helpers.signupType({}, 'venue'), 'venue');
assert.equal(helpers.signupType({ type: 'promoter' }, 'artist'), 'promoter');
assert.equal(helpers.signupType({ type: 'venue;something' }, 'artist'), 'artist');

const query = { type: 'venue', slug: 'armadillo-ranch', displayName: 'Armadillo Ranch', source: 'shell-venue', redirect: '/eventRouter/sample-event' };
const resume = new URL(helpers.signupResumePath(query, 'artist'), 'https://example.test');
assert.equal(resume.pathname, '/artist-signup');
for (const [key, value] of Object.entries(query)) assert.equal(resume.searchParams.get(key), value, key);
assert.equal(helpers.claimTargetSlug(query), 'armadillo-ranch');
assert.equal(helpers.claimTargetSlug({ ...query, slug: '../x' }), '');
assert.equal(helpers.claimTargetSlug({ slug: 'a-room' }), '');

assert.equal(helpers.signupAfterCreate({ redirect: '/eventRouter/sample-event' }), '/eventRouter/sample-event#claim-listing');
assert.equal(helpers.signupAfterCreate({ redirect: '/eventRouter/sample-event#claim-listing' }), '/eventRouter/sample-event#claim-listing');
for (const redirect of ['//example.com', 'https://example.com', '/eventRouter/../admin', '/eventRouter/show/../', '/eventRouter/show?next=//example.com']) {
  assert.equal(helpers.eventClaimReturn(redirect), '', redirect);
  assert.equal(helpers.signupAfterCreate({ redirect }), '/UserProfile?submitted=true');
  assert.equal(new URL(helpers.signupResumePath({ redirect }, 'artist'), 'https://example.test').searchParams.get('redirect'), null);
}

console.log('Profile onboarding regression checks passed.');
