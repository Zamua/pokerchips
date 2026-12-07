/**
 * Security headers for every response. The Worker sets them on its own
 * responses; the static client gets the same set from `client/public/_headers`,
 * which a test keeps in step with this list.
 *
 * The client loads everything from its own origin (fonts and icons are
 * bundled; Vite may inline small assets as data: URLs), talks to the table over
 * a same-origin WebSocket, and is never framed. Table codes ride in the URL
 * path, so no referrer is sent anywhere.
 */
export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Strict-Transport-Security': 'max-age=31536000',
};

/** The response with the security headers added; a WebSocket upgrade passes through as it is. */
export function secured(res: Response): Response {
  if (res.status === 101) return res;
  const out = new Response(res.body, res);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) out.headers.set(name, value);
  return out;
}

/** `SECURITY_HEADERS` as a `_headers` file applying them to every static path. */
export function headersFile(): string {
  return ['/*', ...Object.entries(SECURITY_HEADERS).map(([n, v]) => `  ${n}: ${v}`)].join('\n') + '\n';
}
