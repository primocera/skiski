// The forest between the two villages stays a forest, with a light here and there to lead you on: a lit fir
// now and then at the edge of the run, a lone cabin with its windows lit and smoke from the chimney three
// times, lights on the halfpipe's arch, and the town's glow in the sky ahead as you come down to it.
import * as THREE from 'three';
import { KICKERS, PIPE, PIPE_HALF, TOWN_S0, baseHeight } from './terrain';
import { BOULDERS, FOREST, GATES, LIFT_X, OBSTACLES, TOKENS, seeded } from './course';
import { inHit } from './wild';
import { VILLAGE, type OldHouse } from './villagemap';
import { lampSpots } from './night';
import type { Block, Post } from './rider';
import { CHASE, MULTI, STEADY, TWINKLE, WARM, archLights, dress, ground, litTree, newKit, oldHouse, smokeOver, type Mats, type Round } from './chalet';

/** The slalom goes round the halfpipe here, right across the run. */
const ROUND_PIPE = { s0: 1080, s1: 1400 };

/** Nothing else within r metres: trees, rocks, flakes, gates, lamps, where you jump and land, the wild's hits. */
function clear(x: number, s: number, r: number, lamps: readonly { x: number; s: number }[]): boolean {
  if (s < VILLAGE.s1 + 20 || s > TOWN_S0 - 40 || (s > ROUND_PIPE.s0 && s < ROUND_PIPE.s1)) return false;
  const near = (o: { x: number; s: number }, d: number) => Math.abs(o.s - s) < d && Math.hypot(o.x - x, o.s - s) < d;
  return !FOREST.some((o) => near(o, r + o.r + 0.6)) && !OBSTACLES.some((o) => near(o, r + o.r + 1.5))
    && !BOULDERS.some((o) => near(o, r + o.r + 1.5)) && !TOKENS.some((o) => near(o, r + 2)) && !lamps.some((o) => near(o, r + 4))
    && !GATES.some((g) => Math.abs(g.x - x) < g.w / 2 + r + 1.5 && Math.abs(g.s - s) < 6 + r)
    && !KICKERS.some((k) => Math.abs(k.x - x) < k.w / 2 + r + 3 && s > k.s0 - 15 - r && s < k.s0 + k.L + 35 + r)
    && Math.abs(x - LIFT_X) > r + 5 && !inHit(x, s, r);
}

/** The lit firs (one every 110 m or so, left and right in turn) and the three cabins. */
function place(): { firs: Round[]; cabins: OldHouse[] } {
  const lamps = lampSpots(), rnd = seeded(77), cabins: OldHouse[] = [], firs: Round[] = [];
  for (const [at, first] of [[470, 1], [960, -1], [1580, 1]]) {
    const hx = 3.2, hs = 2.9, wall = 3.2, roof = 2.6;
    search: for (let k = 0; k < 60; k++) for (const side of [first, -first]) for (let a = 27; a < 37; a += 1) {
      const s = at + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 2, x = side * a;
      if (!clear(x, s, 4.4, lamps)) continue;
      const door = s - hs * 0.5, y = ground(x - side * hx, door);
      const corner = [-1, 1].flatMap((i) => [-1, 1].map((j) => ground(x + i * hx, s + j * hs)));
      // not dug in deep, and nothing in front of it as you come down the run
      if (Math.max(...corner) - y > 1.1 || hidden(x, s)) continue;
      cabins.push({ x, s, hx, hs, wall, roof, side, y, low: Math.min(...corner), door, chimney: 1, look: rnd() * 0.6, row: 0 });
      break search;
    }
  }
  let side = -1;
  for (let at = 330; at < TOWN_S0 - 60; at += 108) {
    search: for (let k = 0; k < 40; k++) for (const sd of [side, -side]) for (const a of [17, 16.5, 17.5, 18, 18.5, 19]) {
      const s = at + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 2;
      if (!clear(sd * a, s, 1.1, lamps) || cabins.some((c) => Math.abs(c.s - s) < 12)) continue;
      firs.push({ x: sd * a, s, r: 1.1, h: rnd(3.6, 4.6) });
      side = -sd;
      break search;
    }
  }
  return { firs, cabins };
}
/** Trees in the way, seen from the middle of the run 40 m up the hill. */
function hidden(x: number, s: number): boolean {
  return FOREST.some((f) => {
    const ds = f.s - (s - 40);
    if (ds < 0 || ds > 40) return false;
    const t = (f.x * x + ds * 40) / (x * x + 1600);
    return t > 0 && t < 0.92 && Math.hypot(f.x - x * t, ds - 40 * t) < 1.3;
  });
}
export const TRAIL = place();

/** What is solid along the way. */
export function trailColliders(): { blocks: Block[]; posts: Post[] } {
  return {
    blocks: TRAIL.cabins.map((c) => ({ x: c.x, z: -c.s, hx: c.hx, hz: c.hs, top: c.y + c.wall + c.roof })),
    posts: TRAIL.firs.map((t) => ({ x: t.x, z: -t.s, r: t.r * 0.8, top: ground(t.x, t.s) + t.h })),
  };
}

const BLOCK = 260; // metres of hill in one block
const AHEAD_S = TOWN_S0 + 105;

export class Trail {
  readonly group = new THREE.Group();
  /** The town's glow in the sky, for the far pass (it is seen from past the fog). */
  readonly ahead: THREE.Mesh;
  private pools: THREE.ShaderMaterial;
  private glowAmt = { value: 0 };

  constructor(M: Mats) {
    const rnd = seeded(5150), kits = new Map<number, ReturnType<typeof newKit>>();
    const kit = (s: number) => {
      const k = Math.floor(s / BLOCK);
      if (!kits.has(k)) kits.set(k, newKit(rnd));
      return kits.get(k)!;
    };
    TRAIL.firs.forEach((t, i) => litTree(kit(t.s), t, i % 3 === 2 ? { colors: MULTI, kind: TWINKLE } : { colors: [WARM], kind: i % 3 ? CHASE : TWINKLE }));
    for (const c of TRAIL.cabins) {
      oldHouse(kit(c.s), c, false);
      // a lantern on the corner you see first
      kit(c.s).bulbs.add(c.x - c.side * (c.hx + 0.3), c.y + 2.4, -(c.s - c.hs - 0.2), '#ffcc80', STEADY, 0, 2.6);
    }
    archLights(kit(PIPE.s0 - 4), PIPE.s0 - 4, PIPE_HALF + 3);
    const tops = [...kits.values()].flatMap((k) => k.smoke.splice(0));
    for (const k of kits.values()) this.group.add(dress(k, M));
    const smoke = smokeOver(tops, M, rnd);
    if (smoke) this.group.add(smoke);

    // warm light on the snow round each of them: discs that follow the snow, all in one draw call
    this.pools = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      uniforms: { glow: this.glowAmt, color: { value: new THREE.Color('#ffb866') }, fogNear: { value: 70 }, fogFar: { value: 320 } },
      vertexShader: `attribute float lit; uniform float fogNear; uniform float fogFar; varying float vA;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          vA = lit * (1.0 - smoothstep(fogNear, fogFar, -mv.z));
        }`,
      fragmentShader: `uniform vec3 color; uniform float glow; varying float vA;
        void main(){
          gl_FragColor = vec4(color * vA * glow * 0.45, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const pos: number[] = [], lit: number[] = [], idx: number[] = [], RING = 6, SEG = 14;
    const pool = (x: number, s: number, R: number, amt: number) => {
      const base = pos.length / 3;
      for (let i = 0; i <= RING; i++) for (let j = 0; j < SEG; j++) {
        const r = (R * i) / RING, a = (j / SEG) * Math.PI * 2, px = x + Math.cos(a) * r, pz = -s + Math.sin(a) * r, q = 1 - i / RING;
        pos.push(px, baseHeight(px, pz) + 0.05, pz);
        lit.push(amt * q * q);
        if (i === RING) continue;
        const b = base + i * SEG + j, c = base + i * SEG + ((j + 1) % SEG);
        idx.push(b, c, b + SEG, c, c + SEG, b + SEG);
      }
    };
    for (const t of TRAIL.firs) pool(t.x, t.s, 6, 0.8);
    for (const c of TRAIL.cabins) pool(c.x - c.side * c.hx, c.s - 1, 9, 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('lit', new THREE.Float32BufferAttribute(lit, 1));
    g.setIndex(idx);
    this.group.add(new THREE.Mesh(g, this.pools));

    // the glow ahead: a soft patch of warm light standing over the town, behind everything near
    this.ahead = new THREE.Mesh(new THREE.PlaneGeometry(260, 90), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { color: { value: new THREE.Color('#ff9a4a') }, amt: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 color; uniform float amt; varying vec2 vUv;
        void main(){
          float d = min(1.0, length(vUv)), a = pow(1.0 - d * d, 4.0); // (steep, as the screen's gamma lifts the faint edge)
          gl_FragColor = vec4(color * a * amt, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.ahead.position.set(0, baseHeight(0, -AHEAD_S) + 14, -AHEAD_S);
    this.ahead.renderOrder = 5; // after the sky, the mountains and the far snow
    this.ahead.visible = false;
  }

  /** Each frame: where the camera is down the hill, how strongly the lights glow, and the fog. */
  update(s: number, lights: number, fog: THREE.Fog): void {
    this.glowAmt.value = lights;
    this.pools.uniforms.fogNear.value = fog.near;
    this.pools.uniforms.fogFar.value = fog.far;
    const sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    // it comes up from 650 m away, and goes again once the town itself comes out of the fog
    const d = AHEAD_S - s, amt = lights * 0.3 * (1 - sm(450, 650, d)) * sm(180, 330, d) * sm(80, 300, fog.far);
    this.ahead.visible = amt > 0.004;
    (this.ahead.material as THREE.ShaderMaterial).uniforms.amt.value = amt;
  }
}
