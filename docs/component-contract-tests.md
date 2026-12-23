# Component contract regression tests

Run `npm ci` and `npm run test:contracts` on Node 24. Frontend CI also runs this suite.
It mounts actual React pages/components, uses the real internal auth provider and fetch clients,
and checks interactions, visible results, request payloads and fail-closed states.
Its fixture guard throws on every unhandled API request and rejects every non-fixture origin.
No production endpoint, email, account creation, claim, upload, or database is exercised.

Coverage:

- Registration validates before writing, normalizes the essential private-account fields, preserves
  the claimed listing return path, and does not retry a successful signup when automatic login fails.
- Public-profile creation performs a duplicate/shell preflight, routes shell ownership to the
  verified path, requires venue location, retains the requested profile type and upload fields,
  and distinguishes saved draft from publication failure.
- Ownership claims stay disabled against the old API, for managed pages or for a pending request;
  evidence is validated before requesting ownership.
- Optional newsletter preferences require explicit consent, hide safely on older API versions,
  and report failed saves. Newsletter admin must have a versioned, consent-only, matching-region,
  nonzero preview for the unchanged draft; canceling confirmation never sends.
- Saved/followed buttons update shared local state independently, without any remote writes.
- Weekly guide and printable poster use the same exact seven-day regional feed, exclude unapproved
  and out-of-range listings, preserve navigation parameters, distinguish loading/error/empty,
  retry transient failures, and discard outdated regional responses.

These are interaction-level component and API contract regressions (using React 18 test renderer).
They do not simulate native HTML form constraint validation, actual browser navigation/hydration,
responsive layout, real account creation/SSO, uploads, newsletter delivery, or printed output.
Keep separate production read-only smoke checks, staging tests, and manual device/browser QA
for those workflows. A passing fixture does not prove that a backend capability is deployed.
Expected errors are deliberately injected in several tests, so console error messages for those
fixtures are normal while the assertions pass.
