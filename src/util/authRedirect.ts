// Redirects come from untrusted query parameters. Keep navigation on this app,
// preserving the original destination (including claim/query/anchor context).
const LOCAL_ORIGIN = "https://agg.invalid";
export const ACCOUNT_HOME = "/UserProfile";

export function safeAuthRedirect(value: unknown): string {
  if (typeof value !== "string" || value.length > 4096 ||
      !value.startsWith("/") || value.startsWith("//") ||
      /[\\\u0000-\u0020\u007f]/.test(value.split(/[?#]/, 1)[0])) {
    return ACCOUNT_HOME;
  }
  try {
    const url = new URL(value, LOCAL_ORIGIN);
    if (url.origin !== LOCAL_ORIGIN) return ACCOUNT_HOME;

    // The router and server may decode a path. Reject ambiguous slash/control
    // encodings and auth-page redirects rather than risk an external navigation
    // or a sign-in loop.
    let path = url.pathname;
    for (let level = 0; level < 4; level++) {
      if (!path.startsWith("/") || path.includes("//") ||
          /[\\\u0000-\u001f\u007f]/.test(path) ||
          /^(?:\/LoginPage|\/RegisterPage)\/?$/i.test(path)) {
        return ACCOUNT_HOME;
      }
      if (/%(?:2f|5c)/i.test(path)) return ACCOUNT_HOME;
      const decoded = decodeURIComponent(path);
      if (decoded === path) return `${url.pathname}${url.search}${url.hash}`;
      path = decoded;
    }
  } catch {
    // Invalid URL/percent escapes are not valid in-app destinations.
  }
  return ACCOUNT_HOME;
}

export function authPageHref(
  mode: "login" | "register",
  destination: unknown,
  inviteCode?: string
): string {
  const params = new URLSearchParams({ redirect: safeAuthRedirect(destination) });
  if (inviteCode) params.set("invite", inviteCode);
  return `${mode === "login" ? "/LoginPage" : "/RegisterPage"}?${params.toString()}`;
}
