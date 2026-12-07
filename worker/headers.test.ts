import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import staticHeaders from '../client/public/_headers?raw';
import { SECURITY_HEADERS, headersFile } from './headers.js';

const BASE = 'https://pokerchips.test';

describe('security headers', () => {
  it('are on the Worker\'s own answers, refusals included', async () => {
    for (const [path, init] of [
      ['/healthz', {}],
      ['/api/tables/abcd1234', {}],
      ['/api/nowhere', {}],
      ['/api/tables', { method: 'POST', body: '{}', headers: { Origin: 'https://elsewhere.test' } }],
    ] as const) {
      const res = await SELF.fetch(`${BASE}${path}`, init);
      await res.arrayBuffer();
      for (const [name, value] of Object.entries(SECURITY_HEADERS)) expect(res.headers.get(name), `${path} ${name}`).toBe(value);
    }
  });

  it('match the static client\'s _headers file, line for line', () => {
    expect(staticHeaders).toBe(headersFile());
  });

  it('forbid framing, scripts from elsewhere, and referrers', () => {
    const csp = SECURITY_HEADERS['Content-Security-Policy'];
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain('unsafe');
    expect(SECURITY_HEADERS['Referrer-Policy']).toBe('no-referrer');
  });
});
