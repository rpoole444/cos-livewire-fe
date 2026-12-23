#!/usr/bin/env node
// Pure redirect rules are tested without real accounts, credentials or writes.
// Node 24 uses built-in TypeScript stripping for the production helper.
const assert = require("node:assert/strict");
const { safeAuthRedirect, authPageHref, ACCOUNT_HOME } = require("../src/util/authRedirect.ts");

const claim = "/artist-signup?slug=carboy-winery&source=profile-claim&name=Carboy%20Winery#claim";
assert.equal(safeAuthRedirect(claim), claim);
const event = "/eventRouter/a-show?region=colorado-springs#claim-listing";
assert.equal(safeAuthRedirect(event), event);
const withInvite = new URL(authPageHref("login", claim, "A+B"), "https://app.alpinegrooveguide.com");
assert.equal(withInvite.pathname, "/LoginPage");
assert.equal(withInvite.searchParams.get("redirect"), claim);
assert.equal(withInvite.searchParams.get("invite"), "A+B");
const signup = new URL(authPageHref("register", event), "https://app.alpinegrooveguide.com");
assert.equal(signup.pathname, "/RegisterPage");
assert.equal(signup.searchParams.get("redirect"), event);
assert.equal(safeAuthRedirect("/?date=2027-01-01&view=day"), "/?date=2027-01-01&view=day");
for (const invalid of [
  undefined, null, ["https://evil.invalid", "/profile"], "https://evil.invalid",
  "//evil.invalid", "/\\evil.invalid", "/%5cevil.invalid", "/%2f%2fevil.invalid",
  "/%252f%252fevil.invalid", "/a/..//evil.invalid", "/\nevil.invalid", "/a/%0d%0a",
  "/LoginPage?redirect=/", "/RegisterPage", "/%4coginPage", "javascript:alert(1)", "/%foo",
]) {
  assert.equal(safeAuthRedirect(invalid), ACCOUNT_HOME, String(invalid));
}
console.log("Auth onboarding redirect checks passed.");

// Render the actual public account entry pages under a mock Next router.
// No browser, account creation, API call or session is required for this test.
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { RouterContext } = require("next/dist/shared/lib/router-context.shared-runtime");
const sourceRoot = path.join(__dirname, "../src");
const resolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
  return resolveFilename.call(this, request.startsWith("@/") ? path.join(sourceRoot, request.slice(2)) : request, ...args);
};
const compile = (module, filename) => {
  const code = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
      target: ts.ScriptTarget.ES2020
    },
    fileName: filename,
  }).outputText;
  module._compile(code, filename);
};
require.extensions[".ts"] = compile;
require.extensions[".tsx"] = compile;
require.extensions[".css"] = () => {};

const RegisterPage = require("../src/pages/RegisterPage.tsx").default;
const LoginPage = require("../src/pages/LoginPage.tsx").default;
const mockRouter = (pathname, redirect) => ({
  route: pathname,
  pathname,
  isReady: true,
  query: redirect ? { redirect, invite: "A+B" } : {},
  asPath: pathname,
  push: async () => true,
  replace: async () => true,
  prefetch: async () => {},
  events: { on() {}, off() {} },
});
const renderPage = (Component, route, destination) => renderToStaticMarkup(
  React.createElement(RouterContext.Provider, { value: mockRouter(route, destination) },
    React.createElement(Component))
);

const registration = renderPage(RegisterPage, "/RegisterPage");
assert.match(registration, /Create your free account/);
assert.match(registration, /you don’t need to be a musician/);
assert.match(registration, /autocomplete="given-name"/i);
assert.match(registration, /autocomplete="family-name"/i);
assert.match(registration, /autocomplete="email"/i);
assert.match(registration, /autocomplete="new-password"/i);
assert.doesNotMatch(registration, /Band or artist name|Top genres|About you|Upgrade to Alpine Pro/);
assert.equal((registration.match(/<input\b/g) || []).length, 4);
assert.match(registration, /Continue with Google/);
const profileRegistration = renderPage(RegisterPage, "/RegisterPage", claim);
assert.match(profileRegistration, /create your free public page/);
const login = renderPage(LoginPage, "/LoginPage", claim);
assert.match(login, /Sign in to your free account/);
assert.ok(login.includes(authPageHref("register", claim, "A+B").replaceAll("&", "&amp;")), "login-to-signup must preserve original claim and invite");
console.log("Auth entrypoint rendering checks passed.");
