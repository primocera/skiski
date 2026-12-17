// The building blocks of both villages: houses are put together from coloured pieces merged into one mesh,
// with windows, wreaths, small firs and Christmas lights. The bottom town (town.ts), the old village at the
// top (village.ts) and the lights through the forest (trail.ts) are all made with these, and share one set
// of materials.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { baseHeight } from './terrain';
import { patchSnowGlow } from './night';
import type { OldHouse } from './villagemap';

export const PLASTER = ['#efe4cc', '#e6cfa8', '#d8a878', '#c97b68', '#f4efe6'];
export const WOOD = ['#6e4529', '#5b3720', '#7d5233'];
export const SHUTTERS = ['#2f5d3f', '#8c2f2f', '#3c4f74', '#6e4529'];
export const DARK = '#3a2a2e', STEEL = '#2b2858', SNOW = '#f4f1ff', FRAME = '#f2ead8', STONE = '#857c8e', GREEN = '#1f4a3a', RED = '#b8322e';
export const WINDOW = '#ffc870';
export const MULTI = ['#ff3b4e', '#36f07e', '#ffcf3a', '#3d9bff', '#ff6fd0', '#ff8a2a'];
export const WARM = '#ffd08a', ICE = '#d8ecff';
// how a bulb shines: twinkles, runs along its string, glows steadily, or drips down an icicle
export const TWINKLE = 0, CHASE = 1, STEADY = 2, DRIP = 3;

export interface Rect { x: number; s: number; hx: number; hs: number; h: number }
export interface Round { x: number; s: number; r: number; h: number }

export const overlaps = (a: Rect, b: Rect, m = 0) => Math.abs(a.x - b.x) < a.hx + b.hx + m && Math.abs(a.s - b.s) < a.hs + b.hs + m;
export const asRect = (c: Round): Rect => ({ x: c.x, s: c.s, hx: c.r, hs: c.r, h: c.h });

/** Where something stands: the lowest snow under its corners, so no wall floats. */
export function floorOf(r: { x: number; s: number; hx: number; hs: number }): number {
  let y = Infinity;
  for (const sx of [-1, 1]) for (const ss of [-1, 1]) y = Math.min(y, baseHeight(r.x + sx * r.hx, -(r.s + ss * r.hs)));
  return y;
}
export const ground = (x: number, s: number) => baseHeight(x, -s);

const tmpC = new THREE.Color();

/** Pieces merged into one mesh, each with its own colour. */
export class Batch {
  private geos: THREE.BufferGeometry[] = [];
  /** lit: these pieces shine on their own (windows, lanterns). */
  constructor(private lit = false) {}

  /** Add a piece (a geometry of its own: it is changed): turned round y by rot, then moved to x, y, z. */
  put(ng: THREE.BufferGeometry, color: string, x: number, y: number, z: number, rot = 0): void {
    if (!ng.index) ng.setIndex(Array.from({ length: ng.getAttribute('position').count }, (_, i) => i));
    ng.deleteAttribute('uv');
    if (rot) ng.rotateY(rot);
    ng.translate(x, y, z);
    tmpC.set(color);
    const n = ng.getAttribute('position').count, c = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i += 3) { c[i] = tmpC.r; c[i + 1] = tmpC.g; c[i + 2] = tmpC.b; }
    ng.setAttribute('color', new THREE.BufferAttribute(c, 3));
    ng.setAttribute('lit', new THREE.BufferAttribute(new Float32Array(n).fill(this.lit ? 1 : 0), 1));
    this.geos.push(ng);
  }

  box(sx: number, sy: number, sz: number, color: string, x: number, y: number, z: number, rot = 0): void {
    this.put(new THREE.BoxGeometry(sx, sy, sz), color, x, y, z, rot);
  }

  /** A flat piece facing +z before it is turned (windows, shutters), pushed out by `out`. */
  plane(w: number, h: number, color: string, x: number, y: number, z: number, rot: number, out: number): void {
    const g = new THREE.PlaneGeometry(w, h);
    g.translate(0, 0, out);
    this.put(g, color, x, y, z, rot);
  }

  /** One mesh of all the pieces (and those of `more`). */
  mesh(mat: THREE.Material, shadow: boolean, more: Batch[] = []): THREE.Mesh | null {
    const geos = [this, ...more].flatMap((b) => b.geos);
    if (!geos.length) return null;
    const m = new THREE.Mesh(mergeGeometries(geos)!, mat);
    geos.forEach((g) => g.dispose());
    m.castShadow = shadow;
    m.receiveShadow = true;
    return m;
  }
}

export interface Scheme { colors: string[]; kind: number }

/** The Christmas lights: positions, colours, and how each one shines. */
export class Bulbs {
  pos: number[] = []; col: number[] = []; phase: number[] = []; kind: number[] = []; size: number[] = [];
  private c = new THREE.Color();
  constructor(private rnd: () => number) {}

  add(x: number, y: number, z: number, color: string, kind: number, phase: number, size = 1): void {
    this.c.set(color);
    this.pos.push(x, y, z); this.col.push(this.c.r, this.c.g, this.c.b);
    this.phase.push(phase); this.kind.push(kind); this.size.push(size);
  }

  /** A string from a to b, sagging in the middle, the scheme's colours in turn. */
  line(a: THREE.Vector3, b: THREE.Vector3, gap: number, sc: Scheme, sag = 0): void {
    const steps = Math.max(1, Math.round(a.distanceTo(b) / gap)), off = this.rnd() * 20;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const ph = sc.kind === CHASE ? off - i * 0.55 : this.rnd() * 6.28;
      this.add(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t, sc.colors[i % sc.colors.length], sc.kind, ph);
    }
  }

  /** Icicle lights along an eave: short drops of cool white with a sparkle running down each. */
  icicles(a: THREE.Vector3, b: THREE.Vector3, gap: number): void {
    const steps = Math.max(1, Math.round(a.distanceTo(b) / gap));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, n = 1 + ((i * 7) % 3), ph = this.rnd();
      for (let j = 0; j < n; j++) this.add(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - j * 0.2, a.z + (b.z - a.z) * t, ICE, DRIP, ph - j * 0.06, 0.8);
    }
  }

  /** A spiral round a cone-shaped tree. */
  spiral(x: number, y: number, z: number, r: number, h: number, n: number, turns: number, sc: Scheme): void {
    const off = this.rnd() * 20;
    for (let i = 0; i < n; i++) {
      const f = i / n, a = f * Math.PI * 2 * turns, rr = r * (1 - f * 0.92);
      const ph = sc.kind === CHASE ? off - i * 0.4 : this.rnd() * 6.28;
      this.add(x + Math.cos(a) * rr, y + f * h, z + Math.sin(a) * rr, sc.colors[i % sc.colors.length], sc.kind, ph);
    }
  }
}

/** Where the pieces of a village (or one block of it) are collected. */
export interface Kit {
  solid: Batch;    // casts shadows
  fine: Batch;     // small things: no shadow
  glow: Batch;     // lit from inside
  flat: Batch;     // lies on the snow and takes its glow
  bulbs: Bulbs;
  smoke: number[]; // chimney tops: x, y, z, ...
  rnd: () => number;
}
export const newKit = (rnd: () => number): Kit => ({ solid: new Batch(), fine: new Batch(), glow: new Batch(true), flat: new Batch(), bulbs: new Bulbs(rnd), smoke: [], rnd });
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A board along one slope of a roof (ridge along x, or along z): side picks the slope, lift raises it off the roof line. */
export function slope(b: Batch, color: string, x: number, top: number, z: number, w: number, rise: number, len: number, thick: number, side: number, lift: number, alongZ = false): void {
  const a = Math.atan2(rise, w), sl = Math.hypot(w, rise);
  const g = new THREE.BoxGeometry(len, thick, sl + 0.12);
  g.rotateX(side < 0 ? -a : a);
  g.translate(0, rise / 2 + Math.cos(a) * lift, side * (w / 2 + Math.sin(a) * lift));
  if (alongZ) g.rotateY(Math.PI / 2);
  b.put(g, color, x, top, z);
}

/** The roof's shape filled in under the slopes (a gable at each end), ridge along x (or z). */
export function attic(b: Batch, color: string, x: number, top: number, z: number, half: number, eave: number, rise: number, len: number, alongZ = false): void {
  const shape = new THREE.Shape([[-half, 0], [half, 0], [half, eave], [0, rise], [-half, eave]].map(([u, v]) => new THREE.Vector2(u, v)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
  g.translate(0, 0, -len / 2);
  if (!alongZ) g.rotateY(Math.PI / 2);
  b.put(g, color, x, top, z);
}

/** A warm window with a frame, glazing bars, a snowy sill and (maybe) shutters, on a wall facing rot. */
export function windowAt(K: Kit, x: number, y: number, z: number, rot: number, w = 0.95, h = 0.9, shutter: string | null = null): void {
  K.fine.plane(w + 0.22, h + 0.22, FRAME, x, y, z, rot, 0.02);
  K.glow.plane(w, h, WINDOW, x, y, z, rot, 0.035);
  K.fine.plane(0.07, h, DARK, x, y, z, rot, 0.05);
  K.fine.plane(w, 0.07, DARK, x, y, z, rot, 0.05);
  const sill = new THREE.PlaneGeometry(w + 0.35, 0.22), lip = new THREE.PlaneGeometry(w + 0.35, 0.1);
  sill.rotateX(-Math.PI / 2);
  sill.translate(0, -h / 2 - 0.1, 0.13);
  lip.translate(0, -h / 2 - 0.15, 0.24);
  K.fine.put(sill, SNOW, x, y, z, rot);
  K.fine.put(lip, SNOW, x, y, z, rot);
  if (shutter) for (const sx of [-1, 1]) {
    const g = new THREE.PlaneGeometry(w * 0.48, h + 0.12);
    g.translate(sx * (w / 2 + 0.13 + w * 0.24), 0, 0.03);
    K.fine.put(g, shutter, x, y, z, rot);
  }
}

/** A wreath with a red bow and berry lights, on a wall facing rot. */
export function wreath(K: Kit, x: number, y: number, z: number, rot: number, r = 0.28): void {
  const g = new THREE.TorusGeometry(r, r * 0.27, 4, 10);
  g.translate(0, 0, 0.08);
  K.fine.put(g, GREEN, x, y, z, rot);
  const bow = new THREE.BoxGeometry(0.2, 0.12, 0.05);
  bow.translate(0, -r, 0.12);
  K.fine.put(bow, RED, x, y, z, rot);
  const nx = Math.sin(rot), nz = Math.cos(rot);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5, u = Math.cos(a) * r;
    K.bulbs.add(x + nx * 0.14 + nz * u, y + Math.sin(a) * r, z + nz * 0.14 - nx * u, i % 2 ? '#ff3b4e' : '#ffcf3a', STEADY, i, 0.6);
  }
}

/** A small fir: two cones on a stub of trunk, with lights wound round it. */
export function litTree(K: Kit, t: Round, sc: Scheme): void {
  const y = ground(t.x, t.s), z = -t.s;
  K.solid.put(new THREE.CylinderGeometry(t.r * 0.18, t.r * 0.22, 0.5, 5), DARK, t.x, y + 0.15, z);
  for (let i = 0; i < 2; i++) {
    const hh = t.h * (0.62 - i * 0.12);
    K.solid.put(new THREE.ConeGeometry(t.r * (1 - i * 0.28), hh, 7), GREEN, t.x, y + 0.35 + i * t.h * 0.3 + hh / 2, z);
  }
  K.bulbs.spiral(t.x, y + 0.45, z, t.r * 1.05, t.h - 0.45, Math.round(t.h * 13), 4.5, sc);
}

export function scheme(rnd: () => number): Scheme {
  const r = rnd();
  if (r < 0.42) return { colors: [WARM], kind: TWINKLE };
  if (r < 0.8) return { colors: MULTI, kind: rnd() < 0.5 ? CHASE : TWINKLE };
  return { colors: [MULTI[Math.floor(rnd() * 4)]], kind: STEADY };
}

/** A market stall: a wooden booth with a snowy roof, a striped valance, warm light inside. Its front faces away from `side`. */
export function stall(K: Kit, st: Rect & { side: number }, i: number): void {
  const { solid, fine, glow, bulbs } = K;
  const f = -st.side, y = floorOf(st), z = -st.s, hx = st.hx, hs = st.hs, wood = WOOD[i % WOOD.length];
  solid.box(0.12, 2.4, hs * 2, wood, st.x - f * (hx - 0.06), y + 1.1, z);
  for (const sz of [-1, 1]) solid.box(hx * 2, 2.4, 0.1, wood, st.x, y + 1.1, z + sz * (hs - 0.05));
  solid.box(0.55, 1.05, hs * 2 - 0.2, DARK, st.x + f * (hx - 0.3), y + 0.5, z);
  for (let k = 0; k < 3; k++) fine.box(0.3, 0.25, 0.4, MULTI[(i + k) % MULTI.length], st.x + f * (hx - 0.3), y + 1.17, z + (k - 1) * 0.75);
  for (const sd of [-1, 1]) slope(solid, SNOW, st.x, y + 2.3, z, hx + 0.4, 0.9, hs * 2 + 0.4, 0.22, sd, 0.1, true);
  solid.box(0.06, 0.35, hs * 2 + 0.3, i % 2 ? RED : '#2f7a4a', st.x + f * (hx + 0.4), y + 2.15, z);
  glow.plane(hs * 1.6, 1.0, '#ffb45a', st.x - f * (hx - 0.14), y + 1.75, z, f > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
  const front = st.x + f * (hx + 0.45);
  bulbs.line(V(front, y + 1.95, z - hs - 0.1), V(front, y + 1.95, z + hs + 0.1), 0.3, { colors: i % 3 ? [WARM] : MULTI, kind: TWINKLE }, 0.15);
}

/** Lights along an arch's banner and up its posts (the arches are built in world.ts: 7 m up, posts at +-half). */
export function archLights(K: Kit, s: number, half: number, gap = 0.36): void {
  const z = -s, top = Math.max(ground(-half, s), ground(half, s)) + 7;
  for (const sz of [-1, 1]) for (const dy of [-0.68, 0.68]) {
    K.bulbs.line(V(-half - 0.3, top + dy, z + sz * 0.17), V(half + 0.3, top + dy, z + sz * 0.17), gap, { colors: MULTI, kind: CHASE });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (half - 0.22), y = ground(x, s);
    K.bulbs.line(V(x, y + 0.4, z + sz * 0.2), V(x, top - 0.7, z + sz * 0.2), gap, { colors: [WARM], kind: TWINKLE });
  }
}

// weathered wood and fieldstone, for the old houses up the mountain
const OLD_WOOD = ['#4a3226', '#5a3d2a', '#3f2c27', '#6a4a30'];

/** An old mountain house: log walls on a stone foundation that fills in below, down the slope. `rich`: more lights. */
export function oldHouse(K: Kit, h: OldHouse, rich = true): void {
  const { solid, fine, glow, bulbs, rnd } = K;
  const z = -h.s, out = -h.side, y = h.y, top = y + h.wall, fx = h.x + out * h.hx, rotOut = out > 0 ? Math.PI / 2 : -Math.PI / 2;
  const wood = OLD_WOOD[Math.floor(h.look * 4) % 4], shut = h.look < 0.6 ? SHUTTERS[Math.floor(h.look * 10) % 2] : null;
  // stone up to knee height and down to the lowest snow, logs above
  const stoneTop = y + 0.75, stoneLow = h.low - 0.7;
  solid.box(h.hx * 2 + 0.24, stoneTop - stoneLow, h.hs * 2 + 0.24, STONE, h.x, (stoneTop + stoneLow) / 2, z);
  solid.box(h.hx * 2, top - stoneTop, h.hs * 2, wood, h.x, (top + stoneTop) / 2, z);
  fine.box(h.hx * 2 + 0.3, 0.2, h.hs * 2 + 0.3, DARK, h.x, stoneTop, z);
  // a deep roof: the ridge across, the gable end to the street
  const over = 0.75, w = h.hs + over, L = h.hx * 2 + over * 2, eave = (h.roof * over) / w;
  attic(solid, wood, h.x, top, z, h.hs, eave, h.roof, h.hx * 2);
  for (const sd of [-1, 1]) {
    slope(solid, SNOW, h.x, top, z, w, h.roof, L, 0.5, sd, 0.25);
    slope(fine, DARK, h.x, top, z, w, h.roof, L + 0.04, 0.14, sd, -0.06);
  }
  fine.box(L, 0.4, 0.7, SNOW, h.x, top + h.roof + 0.32, z);
  if (h.chimney) {
    const cx = h.x + h.side * h.hx * 0.4, cz = z + h.chimney * w * 0.45, low = top + h.roof * 0.4, ct = top + h.roof + 0.9;
    solid.box(0.85, ct - low, 0.85, STONE, cx, (ct + low) / 2, cz);
    fine.box(1.0, 0.2, 1.0, SNOW, cx, ct + 0.1, cz);
    K.smoke.push(cx, ct + 0.3, cz);
  }
  // small windows: the street end and the two long sides
  const dz = -h.door;
  windowAt(K, fx, y + 1.75, z - h.hs * 0.45, rotOut, 0.75, 0.75, shut);
  windowAt(K, fx, top + eave + (h.roof - eave) * 0.25, z, rotOut, 0.6, 0.6);
  for (const wx of [-0.45, 0.45]) windowAt(K, h.x + wx * h.hx, y + 1.8, z + h.hs, 0, 0.75, 0.75, shut);
  if (rich) windowAt(K, h.x, y + 1.8, z - h.hs, Math.PI, 0.75, 0.75, shut);
  // where the foundation stands tall, a cellar window in the stone
  if (y - h.low > 1.5) glow.plane(0.5, 0.35, '#ffa64a', h.x - h.hx * 0.4, y - 0.25, z - h.hs - 0.12, Math.PI, 0.03);
  fine.box(0.12, 2.0, 1.2, DARK, fx + out * 0.1, y + 0.95, dz);
  fine.box(0.14, 1.8, 0.95, '#6b2f25', fx + out * 0.13, y + 0.9, dz);
  solid.box(1.0, 0.7, 1.5, STONE, fx + out * 0.55, y - 0.33, dz);
  bulbs.add(fx + out * 0.35, y + 2.05, dz - 0.8, WARM, STEADY, h.look * 6, 1.8);
  if (h.look > 0.65) wreath(K, fx + out * 0.2, y + 1.35, dz, rotOut);
  // one warm string up the gable, most in plain gold; a few houses have icicles off the eave you ride towards
  const r = rnd(), sc: Scheme = r < 0.6 ? { colors: [WARM], kind: TWINKLE } : r < 0.8 ? { colors: ['#ff3b4e', WARM], kind: STEADY } : { colors: MULTI, kind: CHASE };
  const gx = h.x + out * (h.hx + over + 0.08), peak = V(gx, top + h.roof + 0.05, z), gap = rich ? 0.74 : 1;
  bulbs.line(V(gx, top, z - w), peak, gap, sc);
  bulbs.line(peak, V(gx, top, z + w), gap, sc);
  const a = V(h.x - L / 2, top - 0.08, z + w + 0.04), b = V(h.x + L / 2, top - 0.08, z + w + 0.04);
  if (rich && r < 0.35) bulbs.icicles(a, b, 0.65); else bulbs.line(a, b, gap, sc);
}

// ---- the materials, shared by everything with lights on it ----
const SMOKE_DAY = new THREE.Color('#e9e6f2'), SMOKE_NIGHT = new THREE.Color('#59546c');

export class Mats {
  private time = { value: 0 };
  private windows = { value: 1 };
  readonly solid = new THREE.MeshLambertMaterial({ vertexColors: true });
  // the paths and the ice light up like the snow round them
  readonly flat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  readonly lights: THREE.ShaderMaterial;
  readonly smoke: THREE.ShaderMaterial;

  constructor(pixelRatio: number) {
    this.flat.onBeforeCompile = patchSnowGlow;
    // lit pieces shine in their own colour and take no other light
    this.solid.onBeforeCompile = (sh) => {
      sh.uniforms.windows = this.windows;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float lit;\nvarying float vLit;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float windows;\nvarying float vLit;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vLit * windows;\ndiffuseColor.rgb *= 1.0 - vLit;');
    };
    this.solid.customProgramCacheKey = () => 'chalet';
    this.lights = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { time: this.time, night: { value: 0 }, scale: { value: 420 * pixelRatio } },
      vertexShader: `attribute vec3 color; attribute float phase; attribute float kind; attribute float size;
        uniform float time; uniform float scale; uniform float night;
        varying vec3 vCol; varying float vB;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          // (no wider than a fixed part of the screen, whatever the resolution: near ones would cover the screen)
          gl_PointSize = clamp(size * mix(0.4, 0.95, night) * scale / max(1.0, -mv.z), 1.5, scale * mix(0.05, 0.085, night));
          vCol = color;
          if (kind < 0.5) vB = 0.6 + 0.4 * sin(time * (1.3 + fract(phase) * 1.7) + phase); // twinkle
          else if (kind < 1.5) vB = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(time * 4.0 + phase), 4.0); // chase
          else if (kind < 2.5) vB = 0.88 + 0.12 * sin(time * 0.9 + phase); // steady
          else vB = 0.45 + 0.55 * exp(-fract(time * 0.45 + phase) * 7.0); // drip
        }`,
      fragmentShader: `uniform float night; varying vec3 vCol; varying float vB;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float core = smoothstep(mix(0.85, 0.32, night), mix(0.6, 0.16, night), d);
          float halo = exp(-d * d * 3.5) * night * 0.75 * smoothstep(1.0, 0.8, d);
          float a = max(core, halo * vB) * mix(0.75 + 0.25 * vB, vB, night);
          gl_FragColor = vec4(vCol * (1.2 + night * 0.8), a);
          #include <colorspace_fragment>
        }`,
    });
    this.smoke = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { time: this.time, scale: { value: 420 * pixelRatio }, color: { value: SMOKE_DAY.clone() } },
      vertexShader: `attribute float seed; uniform float time; uniform float scale; varying float vA;
        void main(){
          float t = fract(time * 0.09 + seed);
          vec3 p = position + vec3(t * 3.2 + sin(seed * 40.0 + time * 0.7) * 0.35 * t, t * 6.5, t * 1.1 + cos(seed * 23.0 + time * 0.5) * 0.3 * t);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((0.7 + t * 2.6) * scale / max(1.0, -mv.z), 1.0, 90.0);
          vA = smoothstep(0.0, 0.08, t) * (1.0 - t) * 0.4;
        }`,
      fragmentShader: `uniform vec3 color; varying float vA;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          gl_FragColor = vec4(color, vA * (1.0 - d * d));
          #include <colorspace_fragment>
        }`,
    });
  }

  /** Each frame: the clock, how strongly the lights glow (1 at night, part of it at sunset), and night or not. */
  update(t: number, glow: number, night: boolean): void {
    this.time.value = t;
    this.lights.uniforms.night.value = glow;
    this.windows.value = 0.8 + 0.2 * glow;
    (this.smoke.uniforms.color.value as THREE.Color).copy(night ? SMOKE_NIGHT : SMOKE_DAY);
  }
}

/** Puffs of smoke over chimneys (x, y, z, ...): one draw call. */
export function smokeOver(tops: number[], M: Mats, rnd: () => number): THREE.Points | null {
  if (!tops.length) return null;
  const pos: number[] = [], seed: number[] = [];
  for (let i = 0; i < tops.length; i += 3) for (let k = 0; k < 9; k++) {
    pos.push(tops[i], tops[i + 1], tops[i + 2]);
    seed.push(k / 9 + rnd() * 0.05);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
  const p = new THREE.Points(g, M.smoke);
  p.frustumCulled = false; // perf.setup gives the points a sphere with room for the drift
  return p;
}

/** The collected pieces as meshes: solid, fine with the lit ones, flat, lights, smoke (those there are). */
export function dress(K: Kit, M: Mats): THREE.Group {
  const out = new THREE.Group();
  const add = (o: THREE.Object3D | null) => { if (o) out.add(o); };
  add(K.solid.mesh(M.solid, true));
  add(K.fine.mesh(M.solid, false, [K.glow]));
  add(K.flat.mesh(M.flat, false));
  const B = K.bulbs;
  if (B.pos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3));
    g.setAttribute('phase', new THREE.Float32BufferAttribute(B.phase, 1));
    g.setAttribute('kind', new THREE.Float32BufferAttribute(B.kind, 1));
    g.setAttribute('size', new THREE.Float32BufferAttribute(B.size, 1));
    const p = new THREE.Points(g, M.lights);
    p.frustumCulled = false;
    add(p);
  }
  add(smokeOver(K.smoke, M, K.rnd));
  return out;
}
