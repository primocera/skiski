import { describe, expect, test } from 'vitest';
import { DAYTIMES, TIMES, isTime, rollTime, type TimeKind } from '../src/daytime';

describe('the times of day', () => {
  test('every one comes up, and never twice in a row', () => {
    const seen = new Map<TimeKind, number>();
    let last: TimeKind | null = null;
    for (let i = 0; i < 4000; i++) {
      const t = rollTime(last);
      expect(t).not.toBe(last);
      seen.set(t, (seen.get(t) ?? 0) + 1);
      last = t;
    }
    for (const t of TIMES) expect(seen.get(t)! / 4000).toBeGreaterThan(0.1);
  });

  test('the light is above the hill and ahead, and the windows are always at least a little lit', () => {
    for (const t of TIMES) {
      const d = DAYTIMES[t];
      expect(d.light[1]).toBeGreaterThan(0.08);
      expect(d.light[2]).toBeLessThan(0);
      expect(d.windows).toBeGreaterThan(0.2);
      for (const p of [d.clear, d.grey]) for (const v of Object.values(p)) if (typeof v === 'string') expect(v).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(new Set(TIMES.map((t) => DAYTIMES[t].name)).size).toBe(TIMES.length);
  });

  test('only real times pass the address check', () => {
    expect(isTime('blue')).toBe(true);
    expect(isTime('noon')).toBe(false);
    expect(isTime(null)).toBe(false);
  });
});
