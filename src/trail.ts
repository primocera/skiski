// The forest between the two villages stays a forest, with a light here and there to lead you on: a lit fir
// now and then at the edge of the run, huts with their windows lit (homes.ts), lights on the halfpipe's arch, and the town's glow in the sky ahead as you come down to it.
import * as THREE from 'three';
import { KICKERS, PIPE, PIPE_HALF, TOWN_S0, baseHeight } from './terrain';
import { BOULDERS, FIXED_TOKENS, FOREST, GATES, HOMES, LIFT_X, OBSTACLES, seeded } from './course';
import { inHit } from './wild';
import { VILLAGE } from './villagemap';
import { inTheWay, type Home } from './homes';
import { buildHome } from './homeview';
import { lampSpots } from './night';
import type { Block, Post } from './rider';
import type { Pool } from './glowmap';
import { CHASE, MULTI, TWINKLE, WARM, archLights, dress, ground, litTree, newKit, smokeOver, type Mats, type Round } from './chalet';

/** The slalom goes round the halfpipe here, right across the run. */
const ROUND_PIPE = { s0: 1080, s1: 1400 };

/** Nothing else within r metres: trees, rocks, flakes, gates, lamps, where you jump and land, the wild's hits. */
function clear(x: number, s: number, r: number, lamps: readonly { x: number; s: number }[]): boolean {
  if (s < VILLAGE.s1 + 20 || s > TOWN_S0 - 40 || (s > ROUND_PIPE.s0 && s < ROUND_PIPE.s1)) return false;
  const near = (o: { x: number; s: number }, d: number) => Math.abs(o.s - s) < d && Math.hypot(o.x - x, o.s - s) < d;
  return !FOREST.some((o) => near(o, r + o.r + 0.6)) && !OBSTACLES.some((o) => near(o, r + o.r + 1.5))
    && !BOULDERS.some((o) => near(o, r + o.r + 1.5)) && !FIXED_TOKENS.some((o) => near(o, r + 2)) && !lamps.some((o) => near(o, r + 4))
    && !GATES.some((g) => Math.abs(g.x - x) < g.w / 2 + r + 1.5 && Math.abs(g.s - s) < 6 + r)
    && !KICKERS.some((k) => Math.abs(k.x - x) < k.w / 2 + r + 3 && s > k.s0 - 15 - r && s < k.s0 + k.L + 35 + r)
    && Math.abs(x - LIFT_X) > r + 5 && !inHit(x, s, r) && !inTheWay(HOMES, x, s, r + 0.6);
}

/** The lit firs: one every 110 m or so, left and right. */
function place(): { firs: Round[]; cabins: Home[] } {
  const lamps = lampSpots(), rnd = seeded(77), firs: Round[] = [];
  let side = -1;
  for (let at = 330; at < TOWN_S0 - 60; at += 108) {
    search: for (let k = 0; k < 40; k++) for (const sd of [side, -side]) for (const a of [17, 16.5, 17.5, 18, 18.5, 19]) {
      const s = at + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 2;
      if (!clear(sd * a, s, 1.1, lamps)) continue;
      firs.push({ x: sd * a, s, r: 1.1, h: rnd(3.6, 4.6) });
      side = -sd;
      break search;
    }
  }
  return { firs, cabins: HOMES.filter((h) => h.zone === 'forest') };
}
export const TRAIL = place();

/** What is solid along the way. */
export function trailColliders(): { blocks: Block[]; posts: Post[] } {
  return {
    blocks: [],
    posts: TRAIL.firs.map((t) => ({ x: t.x, z: -t.s, r: t.r * 0.8, top: ground(t.x, t.s) + t.h })),
  };
}

/** The light they throw on the snow. */
export function trailPools(): Pool[] {
  return TRAIL.firs.map((t) => ({ x: t.x, s: t.s, r: 3.4, amt: 0.6 }));
}

const BLOCK = 260; // metres of hill in one block
const AHEAD_S = TOWN_S0 + 105;

export class Trail {
  readonly group = new THREE.Group();
  /** The town's glow in the sky, for the far pass (it is seen from past the fog). */
  readonly ahead: THREE.Mesh;

  constructor(M: Mats) {
    const rnd = seeded(5150), kits = new Map<number, ReturnType<typeof newKit>>();
    const kit = (s: number) => {
      const k = Math.floor(s / BLOCK);
      if (!kits.has(k)) kits.set(k, newKit(rnd));
      return kits.get(k)!;
    };
    TRAIL.firs.forEach((t, i) => litTree(kit(t.s), t, i % 3 === 2 ? { colors: MULTI, kind: TWINKLE } : { colors: [WARM], kind: i % 3 ? CHASE : TWINKLE }));
    for (const c of TRAIL.cabins) buildHome(kit(c.s), c);
    archLights(kit(PIPE.s0 - 4), PIPE.s0 - 4, PIPE_HALF + 3);
    const tops = [...kits.values()].flatMap((k) => k.smoke.splice(0));
    for (const k of kits.values()) this.group.add(dress(k, M));
    const smoke = smokeOver(tops, M, rnd);
    if (smoke) this.group.add(smoke);

    // the glow ahead: a soft patch of warm light standing over the town, behind everything near
    this.ahead = new THREE.Mesh(new THREE.PlaneGeometry(260, 90), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { color: { value: new THREE.Color('#ff9a4a') }, amt: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }',
      fragmentShader: `uniform vec3 color; uniform float amt; varying vec2 vUv;
        void main(){
          float d = min(1.0, length(vUv)), a = pow(1.0 - d * d, 4.0); // (steep, as the screen's gamma lifts the faint edge)
          gl_FragColor = vec4(color * a * amt, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.ahead.position.set(0, baseHeight(0, -AHEAD_S) + 14, -AHEAD_S);
    this.ahead.renderOrder = -5; // over the sky and the mountains, behind all that is near (it lies at the far plane)
    this.ahead.frustumCulled = false;
    this.ahead.visible = false;
  }

  /** Each frame: where the camera is down the hill, how strongly the lights glow, and the fog. */
  update(s: number, lights: number, fog: THREE.Fog): void {
    const sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    // it comes up from 650 m away, and goes again once the town itself comes out of the fog
    const d = AHEAD_S - s, amt = lights * 0.3 * (1 - sm(450, 650, d)) * sm(180, 330, d) * sm(80, 300, fog.far);
    this.ahead.visible = amt > 0.004;
    (this.ahead.material as THREE.ShaderMaterial).uniforms.amt.value = amt;
  }
}
