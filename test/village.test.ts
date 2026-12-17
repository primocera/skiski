import { describe, expect, test } from 'vitest';
import * as THREE from 'three';
import { DROPS, KICKERS, PIPE, baseHeight, hill, type Ground } from '../src/terrain';
import { BOULDERS, FOREST, GATES, LIFT_X, OBSTACLES, TOKENS } from '../src/course';
import { inHit } from '../src/wild';
import { collide, collideBlocks, newRider, stepRider, stepWalk, type Block, type Post, type Rider, type StepEvents } from '../src/rider';
import { JIBS, park } from '../src/rails';
import { TILE_L, TILE_S0, tileOf } from '../src/tracks';
import { LIFT_TOP, ROOFS, VILLAGE, VMAP, roofAdd, roofEnd, villageColliders, type String3 } from '../src/villagemap';
import { Village } from '../src/village';
import { Mats } from '../src/chalet';
import { TRAIL, Trail, trailColliders } from '../src/trail';
import { LAMP_L0, LAMP_N, LAMP_R0, LAMP_SP, LAMP_X, lampGaps, lampSpots } from '../src/night';
import { liftTowers } from '../src/props';

const V = villageColliders(), T = trailColliders(), BODY = 0.35, DT = 1 / 120;
const noEv = (): StepEvents => ({ takeoff: false, land: 0, hit: 0 });
/** How far (x, s) is from the nearest solid thing. */
function gap(x: number, s: number, c: { blocks: readonly Block[]; posts: readonly Post[] }): number {
  let d = Infinity;
  for (const p of c.posts) d = Math.min(d, Math.hypot(p.x - x, -p.z - s) - p.r);
  for (const b of c.blocks) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x - b.x) - b.hx), Math.max(0, Math.abs(s + b.z) - b.hz)));
  return d;
}
/** Ride from (x, s) at speed v; calls `each` every step. */
function ride(g: Ground, x: number, s: number, v: number, yaw: number, time: number, each: (r: Rider, ev: StepEvents, t: number) => void, jumpAt = -1): Rider {
  const r = newRider(g, x, -s);
  r.yaw = yaw; r.v = v;
  let jumped = false;
  for (let t = 0; t < time; t += DT) {
    const ev = noEv(), jump = !jumped && jumpAt >= 0 && -r.z >= jumpAt;
    if (jump) jumped = true;
    stepRider(r, { steer: 0, brake: 0, jump }, g, DT, ev);
    each(r, ev, t);
  }
  return r;
}

describe('the old village', () => {
  test('the run through it is open: nothing solid within 14 m of the middle', () => {
    for (let s = VILLAGE.s0; s <= 256; s += 2) for (let x = -14; x <= 14; x += 2) expect(gap(x, s, V), `x ${x} s ${s}`).toBeGreaterThan(0.5);
  });

  test('the first jump line, its landing, the box, the rail, the gates, the flakes and the drop points are clear', () => {
    for (const k of KICKERS) if (k.s0 < 260) for (let s = k.s0 - 20; s < 200; s += 2) for (const e of [-1, 0, 1]) expect(gap(k.x + (e * k.w) / 2, s, V)).toBeGreaterThan(2);
    for (const j of JIBS) for (const p of j.pts) if (p.s < 260) expect(gap(j.x, p.s, V)).toBeGreaterThan(2.5);
    for (const g of GATES) for (const e of [-1, 1]) if (g.s < 270) expect(gap(g.x + (e * g.w) / 2, g.s, V)).toBeGreaterThan(2);
    for (const t of TOKENS) if (Math.abs(t.s) < 270) expect(gap(t.x, t.s, V)).toBeGreaterThan(1.5);
    for (const d of DROPS) expect(gap(d.x, d.s, V)).toBeGreaterThan(8);
  });

  test('you never hit anything off the kickers, in the air or just after landing, at any speed', () => {
    for (const k of KICKERS) if (k.s0 < 260) for (const v of [12, 17, 21, 25]) for (const yaw of [-0.06, 0, 0.06]) for (const jump of [-1, k.s0 + k.L - 0.5]) {
      let hit = 0, down = -1;
      ride(hill, k.x, k.s0 - 14, v, yaw, 6, (r, e, t) => {
        const ev = noEv();
        // in the air, and for a second after landing
        if (e.land && -r.z > k.s0 + k.L) down = t;
        if (down >= 0 && t > down + 1) return;
        collide(r, V.posts, ev); collideBlocks(r, V.blocks, ev);
        if (ev.hit) console.log('HIT', r.x.toFixed(1), (-r.z).toFixed(1), r.air, t, down, v, yaw, jump, V.blocks.filter(b=>Math.abs(b.x-r.x)<b.hx+1&&Math.abs(b.z-r.z)<b.hz+1), V.posts.filter(b=>Math.hypot(b.x-r.x,b.z-r.z)<2));
        hit = Math.max(hit, ev.hit);
      }, jump);
      expect(hit, `kicker ${k.x} v ${v} yaw ${yaw}`).toBe(0);
    }
  });

  test('the strings of lights hang clear of every flight, and high over the run', () => {
    const at = (l: String3, t: number) => l.a.map((a, i) => a + (l.b[i] - a) * t - (i === 1 ? l.sag * 4 * t * (1 - t) : 0));
    const points = VMAP.strings.filter((l) => l.across).flatMap((l) => Array.from({ length: 61 }, (_, i) => at(l, i / 60)));
    // over the run there is room for a jump (the skier is under 2 m tall)
    for (const [x, y, s] of points) if (Math.abs(x) < 14) expect(y - baseHeight(x, -s)).toBeGreaterThan(6.3);
    const check = (r: Rider, what: string) => {
      for (const [x, y, s] of points) if (Math.abs(s + r.z) < 1.2 && Math.abs(x - r.x) < 1.2) expect(y < r.y - 0.4 || y > r.y + 2.2, `${what}: string at s ${s}, skier ${(r.y - baseHeight(r.x, r.z)).toFixed(1)} m up`).toBe(true);
    };
    for (const k of KICKERS) if (k.s0 < 260) for (const v of [12, 17, 21, 25]) for (const yaw of [-0.2, 0, 0.2]) for (const jump of [-1, k.s0 + k.L - 0.5]) {
      ride(hill, k.x - Math.sin(yaw) * 10, k.s0 - 10, v, yaw, 5, (r) => check(r, `kicker ${k.x} v ${v} jump ${jump}`), jump);
    }
    // a jump with a full charge anywhere on the way down
    for (let s = 10; s < 250; s += 3) for (const x of [-9, 0, 9]) if (s < 100 || s > 190) ride(hill, x, s - 6, 14, 0, 2.5, (r) => check(r, `a jump at s ${s}`), s);
  });

  test('the houses stand in the snow, clear of the forest, the boulders, the wild and the lift', () => {
    expect(VMAP.houses.length).toBeGreaterThan(20);
    for (const h of VMAP.houses) {
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const y = baseHeight(h.x + a * h.hx, -(h.s + b * h.hs));
        expect(h.low - 0.7).toBeLessThan(y); // the stone reaches the ground at every corner
        expect(y - h.y).toBeLessThan(1.4);   // and the snow does not bury the windows
        expect(inHit(h.x + a * h.hx, h.s + b * h.hs, 1)).toBe(false);
      }
      expect(Math.abs(h.x) + h.hx).toBeLessThan(48); // the wind lips and cornices start at 52
    }
    for (const t of [...FOREST, ...BOULDERS, ...OBSTACLES]) if (t.s < 270 && t.s > -60) expect(gap(t.x, t.s, V)).toBeGreaterThan(t.r);
    for (const s of liftTowers()) expect(gap(LIFT_X, s, V)).toBeGreaterThan(2);
    for (let s = LIFT_TOP.s + 8; s < 260; s += 4) expect(gap(LIFT_X, s, V)).toBeGreaterThan(3);
  });

  test('chairs clear the snow all the way into the top station', () => {
    const last = liftTowers().pop()!, y0 = baseHeight(LIFT_X, -last) + 8.8, y1 = baseHeight(LIFT_X, -LIFT_TOP.s) + LIFT_TOP.wheel;
    for (let t = 0; t <= 1; t += 0.05) {
      const s = last + (LIFT_TOP.s - last) * t;
      for (const sx of [-2.1, 2.1]) expect(y0 + (y1 - y0) * t - 2.35 - baseHeight(LIFT_X + sx, -s)).toBeGreaterThan(1);
    }
  });
});

describe('the barn roofs', () => {
  test('ride up, off the end and land without hitting anything', () => {
    for (const R of ROOFS) for (const v of [10, 14, 18]) for (const off of [-1, 0, 1]) {
      let top = 0, flew = false, landed = 0, hit = 0, down = Infinity;
      ride(park, R.x + off, R.s0 - 8, v, 0, 5, (r, ev, t) => {
        if (t > down + 0.8) return; // time to turn back into the street
        const e = noEv();
        collide(r, V.posts, e); collideBlocks(r, V.blocks, e);
        hit = Math.max(hit, e.hit);
        if (!r.air) top = Math.max(top, roofAdd(r.x, -r.z));
        if (r.air && -r.z > roofEnd(R)) flew = true;
        if (ev.land && flew && !landed) { landed = -r.z; down = t; }
      });
      const what = `roof ${R.x} v ${v} off ${off}`;
      expect(hit, what).toBe(0);
      expect(top, what).toBeGreaterThan(1.8);
      expect(flew, what).toBe(true);
      expect(landed, what).toBeGreaterThan(roofEnd(R) + 3);
      expect(landed, what).toBeLessThan(roofEnd(R) + 30);
    }
  });

  test('the bank up is smooth, and only there in freestyle', () => {
    for (const R of ROOFS) {
      for (let s = R.s0 - 1; s < roofEnd(R) - 0.2; s += 0.1) expect(Math.abs(park.height(R.x, -(s + 0.1)) - park.height(R.x, -s))).toBeLessThan(0.1);
      expect(hill.height(R.x, -(roofEnd(R) - 2))).toBeCloseTo(baseHeight(R.x, -(roofEnd(R) - 2)), 5);
    }
  });

  test('from the side it is a wall; on foot you can stand on top and step off', () => {
    for (const R of ROOFS) {
      const s = roofEnd(R) - 6, inside = Math.sign(-R.x);
      const r = newRider(park, R.x + inside * (R.w / 2 + 3), -s);
      r.yaw = (-inside * Math.PI) / 2; r.v = 6;
      let hit = 0;
      for (let i = 0; i < 200; i++) {
        const ev = noEv();
        stepRider(r, { steer: 0, brake: 0, jump: false }, park, DT, ev);
        collideBlocks(r, V.blocks, ev);
        hit = Math.max(hit, ev.hit);
      }
      expect(hit).toBeGreaterThan(1);
      expect(Math.abs(r.x - R.x)).toBeGreaterThan(R.w / 2);
      const w = newRider(park, R.x, -s), y = w.y;
      for (let i = 0; i < 60; i++) { const ev = noEv(); stepWalk(w, 0, -0.5, false, park, DT, ev); collideBlocks(w, V.blocks, ev); expect(ev.hit).toBe(0); }
      expect(Math.abs(w.y - y)).toBeLessThan(1.2);
    }
  });

  test('each is inside one tile of the track map, on the park', () => {
    for (const R of ROOFS) {
      expect(tileOf(R.s0 - 0.5)).toBe(tileOf(roofEnd(R) + 0.5));
      expect(Math.abs(R.x) + R.w / 2).toBeLessThan(32);
    }
    expect((216 - TILE_S0) % TILE_L).toBe(0);
  });
});

describe('the lamps', () => {
  const spots = lampSpots();
  test('at the edge of the trees, at least 2 m from any of them, none in the village or round the halfpipe', () => {
    expect(spots.length).toBeGreaterThan(60);
    for (const l of spots) {
      expect(Math.abs(l.x)).toBe(LAMP_X);
      expect(l.s > 260 && l.s < 1860 && !(l.s > 1080 && l.s < 1400)).toBe(true);
      for (const t of [...FOREST, ...OBSTACLES]) if (Math.abs(t.s - l.s) < 6) expect(Math.hypot(t.x - l.x, t.s - l.s) - t.r - 0.11, `lamp ${l.x} ${l.s}`).toBeGreaterThanOrEqual(2);
      for (const g of GATES) if (Math.abs(g.s - l.s) < 5) expect(Math.abs(g.x - l.x)).toBeGreaterThan(g.w / 2 + 0.8);
      for (const k of KICKERS) if (l.s > k.s0 - 10 && l.s < k.s0 + k.L + 25) expect(Math.abs(k.x - l.x)).toBeGreaterThan(k.w / 2 + 2);
      for (const d of DROPS) expect(Math.hypot(d.x - l.x, d.s - l.s)).toBeGreaterThan(10);
      expect(inHit(l.x, l.s, 1)).toBe(false);
    }
  });

  test('the snow is lit under the lamps that are there, and only those', () => {
    for (const row of [0, 1] as const) {
      const gaps = lampGaps(row), side = row ? 1 : -1, s0 = row ? LAMP_R0 : LAMP_L0;
      for (let k = 0; k < LAMP_N; k++) {
        const dark = gaps.some(([a, b]) => k >= a && k <= b);
        expect(spots.some((l) => l.side === side && l.s === s0 + k * LAMP_SP)).toBe(!dark);
      }
      expect(gaps.length).toBeLessThan(7); // each one costs the shader a few sums
    }
  });
});

describe('the lights through the forest', () => {
  test('a few firs and three cabins, none near the pipe, the jumps, the gates or the wild', () => {
    expect(TRAIL.cabins.length).toBe(3);
    expect(TRAIL.firs.length).toBeGreaterThan(8);
    expect(TRAIL.firs.length).toBeLessThan(16);
    for (const o of [...TRAIL.firs, ...TRAIL.cabins]) {
      expect(o.s > 265 && o.s < 1830 && !(o.s > 1080 && o.s < 1400)).toBe(true);
      expect(inHit(o.x, o.s, 1)).toBe(false);
    }
    for (const t of [...FOREST, ...OBSTACLES, ...BOULDERS]) expect(gap(t.x, t.s, T)).toBeGreaterThan(t.r + 0.3);
    for (const g of GATES) for (const e of [-1, 1]) expect(gap(g.x + (e * g.w) / 2, g.s, T)).toBeGreaterThan(2);
    for (const t of TOKENS) expect(gap(t.x, t.s, T)).toBeGreaterThan(1.5);
    for (const l of lampSpots()) expect(gap(l.x, l.s, T)).toBeGreaterThan(2);
    for (const k of KICKERS) for (let s = k.s0 - 10; s < k.s0 + 40; s += 2) for (const e of [-1, 0, 1]) expect(gap(k.x + (e * k.w) / 2, s, T)).toBeGreaterThan(2);
    for (let s = 262; s < 1840; s += 2) for (let x = -14; x <= 14; x += 2) expect(gap(x, s, T)).toBeGreaterThan(BODY);
    for (const d of DROPS) expect(gap(d.x, d.s, T)).toBeGreaterThan(8);
    for (let s = PIPE.s0 - 20; s < PIPE.s1; s += 10) expect(gap(PIPE.x, s, T)).toBeGreaterThan(20);
  });
});

describe('light enough for phones', () => {
  const count = (g: THREE.Object3D) => {
    let verts = 0, bulbs = 0, calls = 0;
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.geometry) return;
      calls++;
      const n = m.geometry.getAttribute('position').count;
      for (const a of Object.values(m.geometry.attributes)) for (let i = 0; i < a.array.length; i++) if (!Number.isFinite(a.array[i])) throw new Error('a bad number in a mesh');
      if (m.geometry.getAttribute('kind')) bulbs += n; else if (!(o as THREE.Points).isPoints) verts += n;
    });
    return { verts, bulbs, calls };
  };
  test('the village stays within 60,000 vertices and 4,000 bulbs, the forest lights far less', () => {
    const M = new Mats(1), snow = Array.from({ length: 12 }, () => new THREE.MeshBasicMaterial());
    const v = count(new Village(M, snow).group), t = count(new Trail(M).group);
    console.log('village', v, 'trail', t, 'houses', VMAP.houses.length, 'lamps', lampSpots().length, 'firs', TRAIL.firs.map((f) => Math.round(f.s) + '@' + f.x).join(' '), 'cabins', TRAIL.cabins.map((f) => Math.round(f.s) + '@' + f.x).join(' '), 'gaps', JSON.stringify([lampGaps(0), lampGaps(1)]));
    expect(v.verts).toBeLessThan(60000);
    expect(v.bulbs).toBeLessThan(4000);
    expect(v.calls).toBeLessThan(16);
    expect(t.verts).toBeLessThan(25000);
    expect(t.bulbs).toBeLessThan(2500);
  });
});
