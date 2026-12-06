import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { recent } from './recent.js';

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

const table = (code: string, openedAt: number) => ({ code, name: 'Ana', seatKey: `k-${code}`, openedAt });

describe('recent tables', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('drops the table opened longest ago, not one still in use, when a new one passes the limit', () => {
    for (let i = 0; i < 12; i++) recent.remember(table(`t${String(i).padStart(7, '0')}`, 100 + i));
    recent.update('t0000000', { openedAt: 1_000 });
    recent.remember(table('t0000012', 2_000));
    const codes = recent.list().map((t) => t.code);
    expect(codes).toHaveLength(12);
    expect(codes).toContain('t0000000');
    expect(codes).not.toContain('t0000001');
    expect(codes[0]).toBe('t0000012');
  });

  it('remembers nothing, and fails nothing, without storage', () => {
    vi.stubGlobal('localStorage', undefined);
    recent.remember(table('abcd1234', 1));
    expect(recent.list()).toEqual([]);
  });
});
