import { describe, expect, test } from 'vitest';
import * as THREE from 'three';
import { DROPS, KICKERS, baseHeight, hill } from '../src/terrain';
import { FIXED_TOKENS, FOREST, GATES, HOMES, HOME_MAP, OBSTACLES, gateDist, planFor } from '../src/course';
import { HomeMap, areaDist, footprint, roofY, toWorld, touch, wallsOf, withHomes, type Home } from '../src/homes';
import { collide, collideBlocks, newRider, stepRider, type StepEvents } from '../src/rider';
import { layout, villageColliders } from '../src/villagemap';
import { JIBS } from '../src/rails';
import { lampSpots } from '../src/night';
import { homeSnow, buildHome } from '../src/homeview';
import { newKit } from '../src/chalet';

const DT = 1 / 120, SEEDS = Array.from({ length: 24 }, (_, i) => i + 1), PLANS = SEEDS.map((s) => planFor(s));
const noEv = (): StepEvents => ({ takeoff: false, land: 0, hit: 0 });
const go = { steer: 0, brake: 0, jump: false };
const what = (h: Home, i: number) => `seed ${SEEDS[i]}: ${h.zone} x ${h.x.toFixed(1)} s ${h.s.toFixed(1)}`;

describe('the houses, whatever the seed', () => {
  test('laying them out is quick', () => {
    const t = performance.now();
    for (let i = 0; i < 5; i++) planFor(100 + i);
    expect((performance.now() - t) / 5).toBeLessThan(400);
  });

  test('a new layout every time, with plenty of houses and some to ride over in each place', () => {
    for (const plan of PLANS) for (const [zone, all, ride] of [['village', 18, 4], ['forest', 5, 3], ['town', 18, 2]] as const) {
      const z = plan.filter((h) => h.zone === zone);
      expect(z.length, zone).toBeGreaterThanOrEqual(all);
      expect(z.filter((h) => h.drift).length, `${zone} rides`).toBeGreaterThanOrEqual(ride);
    }
    expect(PLANS[0].map((h) => h.x)).not.toEqual(PLANS[1].map((h) => h.x));
    expect(planFor(5)).toEqual(PLANS[4]);
  });

  test('not in rows: they are turned every way and stand at all distances', () => {
    for (const plan of PLANS) {
      const town = plan.filter((h) => h.zone !== 'forest');
      expect(new Set(town.map((h) => Math.round((((h.yaw % Math.PI) + Math.PI) % Math.PI) * 6))).size).toBeGreaterThan(8);
    }
  });

  test('they stand apart, clear of the slalom, the flakes, the rails, the drops and the rocks', () => {
    PLANS.forEach((plan, i) => {
      for (const h of plan) {
        const f = footprint(h);
        for (const o of plan) if (o !== h) expect(touch(f, footprint(o), 1), what(h, i)).toBe(false);
        for (const g of GATES) for (const e of [-1, 1]) expect(areaDist(f, g.x + (e * g.w) / 2, g.s), what(h, i)).toBeGreaterThan(0.5);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (h.s < 1800) expect(gateDist(...toWorld(f, a * f.hu, b * f.hv))).toBeGreaterThanOrEqual(3);
        for (const t of FIXED_TOKENS) if (t.up < 7 && !h.drift) expect(areaDist(f, t.x, t.s)).toBeGreaterThan(1.7);
        for (const j of JIBS) for (const q of j.pts) expect(areaDist(f, j.x, q.s)).toBeGreaterThan(1.5);
        for (const d of DROPS) expect(areaDist(f, d.x, d.s)).toBeGreaterThan(10);
        for (const o of OBSTACLES) expect(areaDist(f, o.x, o.s)).toBeGreaterThan(o.r + 1);
      }
    });
  });

  test('the walls reach the snow, and there is a way in', () => {
    for (const plan of PLANS) for (const h of plan) {
      const { wu, wv } = wallsOf(h);
      let tall = 0;
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const [x, s] = toWorld(h, a * wu, b * wv); tall = Math.max(tall, roofY(h, h.hu, b * wv) - baseHeight(x, -s)); }
      expect(tall).toBeGreaterThan(1.5);
      expect(tall).toBeLessThan(8);
    }
  });

  test('off the village kickers you never hit a house, at any speed', () => {
    for (const plan of PLANS.slice(0, 8)) {
      const map = new HomeMap(plan), g = withHomes(hill, map);
      for (const k of KICKERS) if (k.s0 < 260) for (const v of [12, 18, 25]) for (const yaw of [-0.06, 0, 0.06]) {
        const r = newRider(g, k.x, -(k.s0 - 14));
        r.v = v; r.yaw = yaw;
        for (let t = 0, down = -1; t < 5 && (down < 0 || t < down + 0.8); t += DT) {
          const ev = noEv();
          stepRider(r, go, g, DT, ev);
          if (ev.land && -r.z > k.s0 + k.L) down = t;
          const hit = noEv();
          map.collide(r, hit);
          expect(hit.hit).toBe(0);
        }
      }
    }
  });

  test('the ones with a drift: ride on, over the roof, off the end and down, without hitting a thing', () => {
    let flew = 0, all = 0;
    PLANS.slice(0, 12).forEach((plan, i) => {
      const map = new HomeMap(plan), g = withHomes(hill, map), V = villageColliders(layout(plan, SEEDS[i]));
      for (const h of plan) if (h.drift) for (const v of h.zone === 'town' ? [11, 13.5] : [10, 14, 18]) for (const off of [-0.5, 0, 0.5]) {
        const [x, s] = toWorld(h, off * h.hu, -h.hv - h.drift - 5), r = newRider(g, x, -s);
        r.yaw = h.yaw; r.v = v;
        let on = false, far = 0, down = -1;
        for (let t = 0; t < 7; t += DT) {
          const ev = noEv(), hit = noEv();
          stepRider(r, go, g, DT, ev);
          map.collide(r, hit); collide(r, V.posts, hit); collideBlocks(r, V.blocks, hit);
          if (map.roofAt(r.x, r.y, r.z) === h) on = true;
          if (on && !r.air && areaDist(h, r.x, -r.z) > 0.5 && down < 0) { down = t; far = areaDist(h, r.x, -r.z); }
          if (down >= 0 && t > down + 0.25) break;
          expect(hit.hit, `${what(h, i)} v ${v} off ${off}`).toBeLessThan(0.01);
        }
        expect(on, `${what(h, i)} v ${v} off ${off}: on the roof`).toBe(true);
        expect(down, what(h, i)).toBeGreaterThan(0);
        all++;
        if (far > 3) flew++;
      }
    });
    expect(flew / all).toBeGreaterThan(0.8);
  });

  test('from below or beside a house is a wall', () => {
    const g = withHomes(hill, HOME_MAP);
    for (const h of HOMES) {
      const r = newRider(g, ...((p) => [p[0], -p[1]] as [number, number])(toWorld(h, h.hu + 3, h.hv * 0.8)));
      if (roofY(h, h.hu, h.hv * 0.8) - baseHeight(r.x, r.z) < 1.5) continue;
      r.yaw = h.yaw - Math.PI / 2; r.v = 5;
      for (let i = 0; i < 150; i++) { const ev = noEv(); stepRider(r, go, g, DT, ev); HOME_MAP.collide(r, ev); }
      expect(areaDist(h, r.x, -r.z)).toBeGreaterThan(0.2);
    }
  });
});

describe('this layout', () => {
  test('no tree or lamp stands in a house or in the way over one', () => {
    for (const h of HOMES) {
      for (const t of FOREST) if (Math.abs(t.s - h.s) < 40) expect(areaDist(footprint(h), t.x, t.s)).toBeGreaterThan(t.r);
      for (const l of lampSpots()) expect(areaDist(footprint(h), l.x, l.s)).toBeGreaterThan(0.5);
    }
  });

  test('its meshes are sound and light enough for phones', () => {
    let verts = 0;
    const snow = Array.from({ length: 12 }, () => new THREE.MeshBasicMaterial()), K = newKit(() => 0.4);
    const sound = (o: THREE.Object3D) => o.traverse((m) => {
      const geo = (m as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
      if (!geo) return;
      verts += geo.getAttribute('position').count;
      for (const a of Object.values(geo.attributes)) for (let i = 0; i < a.array.length; i++) if (!Number.isFinite(a.array[i])) throw new Error('a bad number in a mesh');
    });
    const snows = homeSnow(HOMES, snow);
    sound(snows);
    expect(snows.children.length).toBeLessThan(26);
    // the roof you see is the roof you ride on: every upward triangle of it faces up
    for (const c of snows.children) {
      const g = (c as THREE.Mesh).geometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), ix = g.index!;
      const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
      for (let i = 0; i < ix.count; i += 3) {
        A.fromBufferAttribute(p, ix.getX(i)); B.fromBufferAttribute(p, ix.getX(i + 1)); C.fromBufferAttribute(p, ix.getX(i + 2));
        N.fromBufferAttribute(n, ix.getX(i));
        const face = B.sub(A).cross(C.sub(A));
        if (face.length() > 0.02) expect(face.dot(N)).toBeGreaterThan(0);
      }
    }
    for (const h of HOMES) buildHome(K, h);
    for (const b of [K.solid, K.fine, K.glow]) sound(b.mesh(new THREE.MeshBasicMaterial(), false)!);
    expect(verts).toBeLessThan(120000);
    expect(K.bulbs.pos.length / 3).toBeLessThan(9000);
  });
});
