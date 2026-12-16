import { describe, expect, test } from 'vitest';
import { HOLD_MAX, KINDS, LOOKS, NEXT, NIGHT_CHANCE, SHIFT, Weather, rollKind, rollNight, type Look } from '../src/weather';
import { SKIS, addFlakes, isUnlocked, lifetime, newlyUnlocked, nextUnlock, pick, picked, type Store } from '../src/gear';

/** A repeatable random source. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const memStore = (): Store & { data: Record<string, string> } => {
  const data: Record<string, string> = {};
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; } };
};

function inRange(l: Look) {
  expect(l.snow).toBeGreaterThanOrEqual(0); expect(l.snow).toBeLessThanOrEqual(1);
  expect(l.overcast).toBeGreaterThanOrEqual(0); expect(l.overcast).toBeLessThanOrEqual(1);
  expect(l.cool).toBeGreaterThanOrEqual(0); expect(l.cool).toBeLessThanOrEqual(1);
  expect(l.light).toBeGreaterThan(0); expect(l.light).toBeLessThanOrEqual(1);
  expect(l.gloom).toBeGreaterThanOrEqual(0); expect(l.gloom).toBeLessThanOrEqual(1);
  expect(l.fogNear).toBeGreaterThanOrEqual(0);
  expect(l.fogFar).toBeGreaterThan(l.fogNear + 40); // you can always see the run ahead
}

describe('the weather', () => {
  test('every state looks sane on its own', () => {
    for (const k of KINDS) inRange(LOOKS[k]);
  });

  test('blend weights always add up to 1 and the look stays in range', () => {
    const w = new Weather(seeded(1), 'clear');
    for (let t = 0; t < 600; t += 0.25) {
      w.update(0.25);
      const ws = w.weights();
      const sum = KINDS.reduce((a, k) => a + ws[k], 0);
      expect(sum).toBeCloseTo(1, 6);
      for (const k of KINDS) { expect(ws[k]).toBeGreaterThanOrEqual(0); expect(ws[k]).toBeLessThanOrEqual(1); }
      inRange(w.look());
      expect(w.blend).toBeGreaterThanOrEqual(0); expect(w.blend).toBeLessThanOrEqual(1);
    }
  });

  test('starts settled in the state it was given', () => {
    const w = new Weather(seeded(2), 'storm');
    expect(w.kind).toBe('storm');
    expect(w.weights().storm).toBe(1);
    expect(w.look()).toEqual(LOOKS.storm);
  });

  test('changes within the hold time, only to a neighbour, and blends smoothly', () => {
    for (let seed = 0; seed < 20; seed++) {
      const w = new Weather(seeded(seed), 'clear');
      let t = 0, prev = w.look();
      while (w.blend === 1 && t < HOLD_MAX + 1) {
        w.update(1 / 60); t += 1 / 60;
      }
      expect(t).toBeLessThanOrEqual(HOLD_MAX + 1 / 30);
      expect(NEXT.clear).toContain(w.to);
      // during the blend no frame jumps far
      for (let s = 0; s < SHIFT + 1; s += 1 / 60) {
        w.update(1 / 60);
        const l = w.look();
        expect(Math.abs(l.fogFar - prev.fogFar)).toBeLessThan(2);
        expect(Math.abs(l.snow - prev.snow)).toBeLessThan(0.02);
        prev = l;
      }
      expect(w.blend).toBe(1);
      expect(w.from).toBe(w.to);
    }
  });

  test('visits several states over a long time', () => {
    const w = new Weather(seeded(5), 'clear');
    const seen = new Set<string>();
    for (let t = 0; t < 1200; t += 0.5) { w.update(0.5); seen.add(w.kind); }
    expect(seen.size).toBeGreaterThanOrEqual(3);
  });

  test('the wind gusts: its strength changes and stays bounded', () => {
    const w = new Weather(seeded(9), 'storm');
    let lo = Infinity, hi = 0;
    for (let t = 0; t < 30; t += 1 / 30) {
      w.update(1 / 30);
      const sp = Math.hypot(w.wind.x, w.wind.z);
      lo = Math.min(lo, sp); hi = Math.max(hi, sp);
    }
    expect(hi - lo).toBeGreaterThan(3);
    expect(hi).toBeLessThanOrEqual(LOOKS.storm.wind + LOOKS.storm.gust + 1e-6);
  });

  test('night comes up about one run in three; every state can start a run', () => {
    const rng = seeded(11);
    let nights = 0;
    const starts = new Set<string>();
    for (let i = 0; i < 3000; i++) { if (rollNight(rng)) nights++; starts.add(rollKind(rng)); }
    expect(nights / 3000).toBeGreaterThan(NIGHT_CHANCE - 0.05);
    expect(nights / 3000).toBeLessThan(NIGHT_CHANCE + 0.05);
    expect(starts.size).toBe(4);
  });
});

describe('skis and the lifetime snowflake count', () => {
  test('thresholds go up, start free, and the first pair comes in the first couple of runs', () => {
    expect(SKIS[0].need).toBe(0);
    for (let i = 1; i < SKIS.length; i++) expect(SKIS[i].need).toBeGreaterThan(SKIS[i - 1].need);
    expect(SKIS[1].need).toBeLessThanOrEqual(40); // a full run has 84 flakes
    expect(new Set(SKIS.map((s) => s.id)).size).toBe(SKIS.length);
  });

  test('the count adds up and survives a reload', () => {
    const st = memStore();
    expect(lifetime(st)).toBe(0);
    for (let i = 0; i < 10; i++) addFlakes(st);
    expect(addFlakes(st, 5)).toBe(15);
    expect(lifetime(st)).toBe(15);
    // a fresh read from the same storage (a new page load) still sees it
    expect(lifetime({ getItem: (k) => st.data[k] ?? null, setItem: () => {} })).toBe(15);
  });

  test('bad or missing values count as zero; storage errors never throw', () => {
    const st = memStore();
    st.data['kicker-run-flakes'] = 'banana';
    expect(lifetime(st)).toBe(0);
    st.data['kicker-run-flakes'] = '-4';
    expect(lifetime(st)).toBe(0);
    const broken: Store = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
    expect(lifetime(broken)).toBe(0);
    expect(() => addFlakes(broken)).not.toThrow();
  });

  test('unlocks: what is new between two totals, and what is next', () => {
    expect(newlyUnlocked(0, 24)).toEqual([]);
    expect(newlyUnlocked(20, 25).map((s) => s.id)).toEqual(['pink']);
    expect(newlyUnlocked(25, 25)).toEqual([]);
    expect(newlyUnlocked(10, 130).map((s) => s.id)).toEqual(['pink', 'cyan', 'lime']);
    expect(nextUnlock(0)?.id).toBe('pink');
    expect(nextUnlock(60)?.id).toBe('lime');
    expect(nextUnlock(10000)).toBeUndefined();
    expect(isUnlocked(SKIS[2], 59)).toBe(false);
    expect(isUnlocked(SKIS[2], 60)).toBe(true);
  });

  test('only unlocked skis can be picked, and the pick is kept', () => {
    const st = memStore();
    expect(picked(st).id).toBe('dark');
    expect(pick(st, 'cyan')).toBe(false);
    expect(picked(st).id).toBe('dark');
    addFlakes(st, 70);
    expect(pick(st, 'cyan')).toBe(true);
    expect(picked(st).id).toBe('cyan');
    expect(pick(st, 'nope')).toBe(false);
    // a saved pair that is somehow locked falls back to the default
    st.data['kicker-run-skis'] = 'rainbow';
    expect(picked(st).id).toBe('dark');
  });
});
