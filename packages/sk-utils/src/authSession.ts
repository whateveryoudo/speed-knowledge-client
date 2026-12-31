const CSRF_COOKIE_NAME = "csrf_token";

/** Read a cookie value by name from document.cookie. */
export function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

/** Read the Double-Submit CSRF token from cookies. */
export function getCsrfToken(): string | null {
  return getCookie(CSRF_COOKIE_NAME);
}

/** Quick synchronous hint for whether a session CSRF cookie is present. */
export function isLoggedIn(): boolean {
  return Boolean(getCsrfToken());
}
