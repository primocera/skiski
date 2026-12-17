// The drop map: the camera pulls out until you see the whole mountain in 3D. Drag to spin it, pinch to go
// nearer, tap a name or any spot on the snow and you dive down to it. It is a small model of the real
// mountain (mapshape.ts) with its own scene, so while it is open the game itself is not drawn at all.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DROPS, KICKERS, PIPE, PIPE_HALF, fallLine } from './terrain';
import { CHAPEL, CHURCH, FOREST, HOMES, LIFT_X, TOWN_TREE, VTREE } from './course';
import { liftTowers } from './liftline';
import { lampSpots } from './night';
import { CLOUDS, KX, Relief, Z_BACK, Z_FRONT, edgeAt, fromMap, offEdge, surface, toMap } from './mapshape';
import type { Atmosphere } from './atmosphere';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const S = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/** The same angle as a, the short way round from b. */
const near = (a: number, b: number) => b + Math.atan2(Math.sin(a - b), Math.cos(a - b));
const lin = (hex: string) => new THREE.Color(hex);
const xyz = (v: THREE.Vector3) => ({ x: v.x, y: v.y, z: v.z });

// ---- the look: one small shader for the snow, the trees and the houses ----
const CLOUD_GLSL = `
  uniform vec3 haze, horizon; uniform float time;
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float puffs(vec2 p) { p += vec2(time * 3.0, time); return n2(p * 0.008) * 0.6 + n2(p * 0.021 + 4.0) * 0.28 + n2(p * 0.05) * 0.12; }
  vec3 clouds(vec2 p) { return mix(haze * (0.8 + 0.34 * puffs(p)), horizon, smoothstep(900.0, 4500.0, length(p))); }`;

type Uniforms = Record<string, THREE.IUniform>;
function material(U: Uniforms, snow: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: U, defines: snow ? { SNOW: 1 } : {},
    vertexShader: `
      attribute vec3 tint; varying vec3 vT, vN, vP;
      #ifdef SNOW
      attribute vec4 info; varying vec4 vI;  // flank, open to the sun, lamp light, groomed
      #else
      attribute float shine; varying float vG;
      #endif
      void main() {
        vec4 p = vec4(position, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
        p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        #ifdef SNOW
        vI = info;
        #else
        vG = shine;
        #endif
        vT = tint; vP = p.xyz; vN = n;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 vT, vN, vP;
      uniform vec3 L, sunC, skyC, groundC, warm; uniform float lights, base;
      #ifdef SNOW
      varying vec4 vI;
      #else
      varying float vG;
      #endif
      ${CLOUD_GLSL}
      void main() {
        vec3 n = normalize(vN), a = vT; float sun = 1.0;
        #ifdef SNOW
        // the flanks in hard facets, with bare rock where they are steep
        vec3 f = normalize(cross(dFdx(vP), dFdy(vP)));
        float steep = mix(n.y, f.y, 0.55) + (n2(vP.xz * 0.05 + vP.y * 0.04) - 0.5) * 0.22 + (n2(vP.xz * 0.17) - 0.5) * 0.1;
        n = normalize(mix(n, f, vI.x * 0.7));
        a = mix(a, vec3(0.2, 0.18, 0.36), (1.0 - smoothstep(0.6, 0.7, steep)) * vI.x);
        a *= 1.0 + 0.05 * vI.w;
        sun = vI.y;
        #endif
        vec3 c = a * (mix(groundC, skyC, n.y * 0.5 + 0.5) + sunC * max(dot(n, L), 0.0) * sun);
        #ifdef SNOW
        c += warm * a * vI.z * lights * lights * 0.6;
        #else
        c = mix(c, a, vG * max(lights, 0.25));
        #endif
        c = mix(c, clouds(vP.xz), 1.0 - smoothstep(base + 2.0, base + 50.0, vP.y + (puffs(vP.xz * 1.6) - 0.5) * 44.0));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Grid lines from a to b whose spacing depends on where they are. */
function lines(a: number, b: number, step: (v: number) => number): number[] {
  const out = [a];
  while (out[out.length - 1] < b) out.push(Math.min(b, out[out.length - 1] + step(out[out.length - 1])));
  return out;
}

/** Collects small coloured shapes into one mesh. */
class Builder {
  geos: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, color: string, shine = 0): this {
    const geo = g.index ? g.toNonIndexed() : g, n = geo.getAttribute('position').count, c = lin(color);
    geo.deleteAttribute('uv');
    const t = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(t, i * 3);
    geo.setAttribute('tint', new THREE.BufferAttribute(t, 3));
    geo.setAttribute('shine', new THREE.BufferAttribute(new Float32Array(n).fill(shine), 1));
    geo.computeVertexNormals(); // (not indexed, so this is flat)
    this.geos.push(geo);
    return this;
  }
  box(w: number, h: number, d: number, p: readonly number[], yaw: number, color: string, shine = 0, up = 0): this {
    return this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2 + up, 0).rotateY(yaw).translate(p[0], p[1], p[2]), color, shine);
  }
  /** A roof: two slopes with the ridge along z, and its two ends. */
  roof(w: number, h: number, d: number, p: readonly number[], yaw: number, color: string, up: number): this {
    const a = w / 2, b = d / 2, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      -a, 0, b, 0, h, b, -a, 0, -b, 0, h, b, 0, h, -b, -a, 0, -b, // left slope
      a, 0, b, a, 0, -b, 0, h, b, 0, h, b, a, 0, -b, 0, h, -b,   // right slope
      -a, 0, b, a, 0, b, 0, h, b, a, 0, -b, -a, 0, -b, 0, h, -b, // the ends
    ], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(54), 3));
    return this.add(g.translate(0, up, 0).rotateY(yaw).translate(p[0], p[1], p[2]), color);
  }
}

const VIEWS: { name: string; az: number }[] = [
  { name: 'Front', az: 0.42 }, { name: 'Left', az: 1.45 }, { name: 'Right', az: -1.45 }, { name: 'Back', az: Math.PI },
];
const FOV = 46, PITCH = 0.29;
const CENTRE = new THREE.Vector3(0, CLOUDS * 0.42, (Z_BACK + Z_FRONT) / 2 + 20);

interface View { x: number; y: number; z: number; az: number; pitch: number; dist: number }
interface Fly { a: View; b: View; t: number; T: number; dive: boolean; done?: () => void }
export interface Place { x: number; s: number; yaw: number }
interface Parts {
  sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; fog: THREE.Fog; atmos: Atmosphere;
  sky: THREE.Mesh; mountains: THREE.Object3D;            // lent to the map while it is open
  free: (x: number, s: number) => { x: number; s: number }; // an open spot near the one tapped
  onDrop: (d: Place) => void;
  onClose: () => void;
}

export class MountainMap {
  active = false;
  private camera = new THREE.PerspectiveCamera(FOV, 1, 6, 15000);
  private scene = new THREE.Scene();
  private relief!: Relief;
  private built = false;
  private U: Uniforms = {
    L: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color() }, skyC: { value: new THREE.Color() }, groundC: { value: new THREE.Color() },
    haze: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, warm: { value: lin('#ffac52') }, lights: { value: 0 }, time: { value: 0 }, base: { value: CLOUDS },
  };
  private sun = new THREE.DirectionalLight(); // for the far mountains, which are the game's own
  private hemi = new THREE.HemisphereLight();
  private bulbs!: THREE.ShaderMaterial;
  private snowGeo!: THREE.BufferGeometry;
  private lit = new THREE.Vector3(); // where the light came from when the shadows were last worked out
  private v: View = { ...xyz(CENTRE), az: 0.42, pitch: PITCH, dist: 1500 };
  private spin = 0;                  // left over from a flick
  private fly: Fly | null = null;
  private pins: { el: HTMLElement; at: [number, number, number]; on: boolean; wide: number }[] = [];
  private touches = new Map<number, { x: number; y: number }>();
  private moved = 0; private downAt = 0; private many = false;
  private chips: HTMLButtonElement[] = [];

  constructor(private root: HTMLElement, private renderer: THREE.WebGLRenderer, private game: THREE.Scene, private o: Parts) {
    const pins = root.querySelector('.map-pins')!, chips = root.querySelector('.map-sides')!;
    const pin = (tag: string, cls: string, text: string, at: [number, number, number]) => {
      const el = document.createElement(tag);
      el.className = cls; el.textContent = text;
      pins.appendChild(el);
      this.pins.push({ el, at, on: true, wide: 0 });
      return el;
    };
    for (const d of DROPS) pin('button', 'pin', d.name, toMap(d.x, d.s, 3)).addEventListener('click', () => this.drop(d));
    pin('div', 'pin me', 'You', [0, 0, 0]);
    for (const w of VIEWS) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = w.name;
      b.addEventListener('click', () => this.turnTo(w.az));
      chips.appendChild(b); this.chips.push(b);
    }
    root.querySelector('.map-close')!.addEventListener('click', () => this.close());
    addEventListener('keydown', (e) => { if (this.active && e.code === 'Escape') this.close(); });
    this.listen(root.querySelector('.map-touch') as HTMLElement);
  }

  // ---- fingers ----
  private listen(el: HTMLElement): void {
    el.addEventListener('pointerdown', (e) => {
      try { el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.touches.size === 1) { this.moved = 0; this.downAt = e.timeStamp; this.many = false; } else this.many = true;
      this.spin = 0;
      if (this.fly && !this.fly.dive) this.fly = null; // a touch takes over from a turn
    });
    el.addEventListener('pointermove', (e) => {
      const t = this.touches.get(e.pointerId);
      if (!t) return;
      const dx = e.clientX - t.x, dy = e.clientY - t.y;
      if (this.touches.size > 1) {
        const o = [...this.touches].find(([id]) => id !== e.pointerId)![1];
        if (!this.fly) this.zoom(Math.hypot(t.x - o.x, t.y - o.y) / Math.max(1, Math.hypot(e.clientX - o.x, e.clientY - o.y)));
      } else if (!this.fly && this.moved > 8) { // (a shaky tap doesn't move it)
        this.v.az += dx * 0.0075; // the side you touch follows your finger
        this.spin = dx * 0.0075 * 30;
        this.v.pitch = clamp(this.v.pitch + dy * 0.005, 0.16, 1.25);
      }
      this.moved += Math.hypot(dx, dy);
      t.x = e.clientX; t.y = e.clientY;
    });
    const up = (e: PointerEvent, tap: boolean) => {
      if (!this.touches.delete(e.pointerId)) return;
      if (tap && !this.many && this.moved < 10 && e.timeStamp - this.downAt < 500) this.tap(e.clientX, e.clientY);
    };
    el.addEventListener('pointerup', (e) => up(e, true));
    el.addEventListener('pointercancel', (e) => up(e, false));
    el.addEventListener('wheel', (e) => { e.preventDefault(); if (!this.fly) this.zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  }
  private zoom(k: number): void { this.v.dist = clamp(this.v.dist * k, this.fit() * 0.45, this.fit() * 1.25); }

  private tap(px: number, py: number): void {
    if (this.fly) return;
    const c = this.camera, d = new THREE.Vector3((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2, 0.5).unproject(c).sub(c.position).normalize();
    const p = this.relief.hit(c.position.toArray(), d.toArray());
    if (!p) return;
    const q = fromMap(p[0], p[2]), at = this.o.free(q.x, q.s);
    this.drop({ ...at, yaw: facing(at.x, at.s) });
  }

  // ---- opening, turning, diving ----
  /** Far enough back for the whole mountain to fit on the screen. */
  private fit(): number {
    const half = Math.tan((FOV * Math.PI) / 360);
    return Math.max(365 / (half * this.camera.aspect), 520 / half);
  }

  open(me: { x: number; s: number }): void {
    if (this.active) return;
    if (!this.built) this.build();
    this.active = true;
    this.scene.add(this.o.sky, this.o.mountains);
    this.shadows();
    const at = toMap(me.x, me.s, 3);
    this.pins[this.pins.length - 1].at = at;
    this.camera.aspect = innerWidth / innerHeight;
    // come out on the side of the mountain you are on
    const side = me.s < -75 ? 3 : me.x > 66 ? 1 : me.x < -66 ? 2 : 0, az = VIEWS[side].az;
    this.spin = 0; this.touches.clear();
    this.go({ x: at[0], y: at[1] + 8, z: at[2], az: az + (side === 2 ? -1.1 : 1.1), pitch: 0.75, dist: 70 }, { ...xyz(CENTRE), az, pitch: PITCH, dist: this.fit() }, 1.5, false);
    this.root.hidden = false;
    this.root.classList.remove('diving');
    this.flash();
  }

  private turnTo(az: number): void {
    if (this.fly) return;
    this.spin = 0;
    this.go(this.v, { ...xyz(CENTRE), az: near(az, this.v.az), pitch: PITCH, dist: this.fit() }, 0.8, false);
  }

  private drop(d: Place): void {
    if (this.fly?.dive) return;
    const p = toMap(d.x, d.s, 4);
    this.root.classList.add('diving');
    // down behind you, looking the way you will face
    this.go(this.v, { x: p[0], y: p[1], z: p[2], az: near(d.yaw + Math.PI, this.v.az), pitch: 0.55, dist: 55 }, 0.95, true, () => { this.leave(); this.o.onDrop(d); });
  }

  close(): void {
    if (this.fly?.dive) return;
    this.leave(); this.o.onClose();
  }
  private leave(): void {
    this.active = false; this.fly = null;
    this.flash();
    this.root.hidden = true;
    this.game.add(this.o.sky, this.o.mountains);
  }

  private go(a: View, b: View, T: number, dive: boolean, done?: () => void): void {
    this.fly = { a: { ...a }, b, t: 0, T, dive, done };
    this.v = { ...a };
  }
  /** A quick puff of white between the game and the map. */
  private flash(): void {
    const f = document.getElementById('map-flash')!;
    f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  }

  /** Each frame while it is open (instead of the game). */
  update(dt: number): void {
    const v = this.v, c = this.camera, f = this.fly, o = this.o;
    if (f) {
      f.t = Math.min(1, f.t + dt / f.T);
      const k = f.dive ? f.t * f.t * (2.2 - 1.2 * f.t) : 1 - (1 - f.t) ** 3, m = (a: number, b: number) => a + (b - a) * k;
      v.x = m(f.a.x, f.b.x); v.y = m(f.a.y, f.b.y); v.z = m(f.a.z, f.b.z);
      v.az = m(f.a.az, f.b.az); v.pitch = m(f.a.pitch, f.b.pitch);
      v.dist = Math.exp(m(Math.log(f.a.dist), Math.log(f.b.dist))); // an even zoom
      if (f.t >= 1) { this.fly = null; f.done?.(); if (!this.active) return; }
    } else if (!this.touches.size) {
      v.az += this.spin * dt; this.spin *= Math.exp(-3.2 * dt);
    } else this.spin *= Math.exp(-12 * dt); // holding still before letting go: no spin
    const aspect = innerWidth / innerHeight;
    if (Math.abs(c.projectionMatrix.elements[5] / c.projectionMatrix.elements[0] - aspect) > 1e-4) { c.aspect = aspect; c.updateProjectionMatrix(); }
    c.position.set(v.x + v.dist * Math.cos(v.pitch) * Math.sin(v.az), v.y + v.dist * Math.sin(v.pitch), v.z - v.dist * Math.cos(v.pitch) * Math.cos(v.az));
    c.position.y = Math.max(c.position.y, this.relief.at(c.position.x, c.position.z) + 14, CLOUDS + 60);
    c.lookAt(v.x, v.y, v.z);
    c.updateMatrixWorld();
    o.sky.position.copy(c.position);
    o.mountains.position.copy(c.position);

    this.sun.color.copy(o.sun.color); this.sun.intensity = o.sun.intensity; this.sun.position.copy(o.atmos.lightDir);
    this.hemi.color.copy(o.hemi.color); this.hemi.groundColor.copy(o.hemi.groundColor); this.hemi.intensity = o.hemi.intensity;
    const U = this.U;
    U.L.value.copy(o.atmos.lightDir);
    U.sunC.value.copy(o.sun.color).multiplyScalar((o.sun.intensity / Math.PI) * 0.95);
    U.skyC.value.copy(o.hemi.color).multiplyScalar((o.hemi.intensity / Math.PI) * 0.82);
    U.groundC.value.copy(o.hemi.groundColor).multiplyScalar((o.hemi.intensity / Math.PI) * 0.6);
    U.haze.value.copy(o.fog.color);
    U.horizon.value.copy((o.sky.material as THREE.ShaderMaterial).uniforms.horizon.value);
    U.lights.value = o.atmos.lights;
    U.time.value = (U.time.value + dt) % 3600;
    this.bulbs.uniforms.size.value = this.renderer.getPixelRatio() * innerHeight * 1.2;
    this.renderer.render(this.scene, c);
    this.placePins();
  }

  private p = new THREE.Vector3();
  private placePins(): void {
    const c = this.camera, o = c.position, calm = !this.fly || (!this.fly.dive && this.fly.t > 0.55), w = innerWidth, h = innerHeight;
    const put: [number, number, number][] = []; // the names placed so far: middle, bottom, half width
    const byDepth = this.pins.map((pin) => ({ pin, d: o.distanceToSquared(this.p.set(...pin.at)) })).sort((a, b) => a.d - b.d);
    for (const { pin } of byDepth) {
      const [x, y, z] = pin.at;
      let on = calm;
      // behind the mountain?
      const dx = o.x - x, dy = o.y - y, dz = o.z - z, l = Math.hypot(dx, dy, dz);
      for (let t = 14; on && t < 500 && t < l; t += 13) if (y + (dy / l) * t < this.relief.at(x + (dx / l) * t, z + (dz / l) * t) - 3) on = false;
      const p = this.p.set(x, y, z).project(c);
      if (p.z > 1) on = false;
      if (on) {
        const half = (pin.wide ||= pin.el.offsetWidth / 2), sx = clamp((p.x * 0.5 + 0.5) * w, half + 8, w - half - 8), sy = (0.5 - p.y * 0.5) * h;
        let up = 22;
        for (let k = 0; k < 6; k++) { const hit = put.find((q) => Math.abs(q[0] - sx) < q[2] + half + 3 && Math.abs(q[1] - (sy - up)) < 36); if (!hit) break; up = sy - hit[1] + 36.5; }
        put.push([sx, sy - up, half]);
        pin.el.style.zIndex = String(20 - put.length); // (a long stem runs behind the names below it)
        pin.el.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        pin.el.style.setProperty('--stem', `${up.toFixed(1)}px`);
      }
      if (on !== pin.on) { pin.on = on; pin.el.classList.toggle('off', !on); }
    }
    const turned = VIEWS.map((q) => Math.cos(q.az - this.v.az)), top = turned.indexOf(Math.max(...turned));
    this.chips.forEach((b, i) => { const on = String(i === top); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); });
  }

  // ---- building it, the first time it is opened ----
  private build(): void {
    this.built = true;
    const R = (this.relief = new Relief()), U = this.U;
    const xs = lines(0, 620, (a) => (a < 24 ? 3 : a < 200 ? 6 : 14)), X = [...xs.slice(1).reverse().map((a) => -a), ...xs];
    const Z = lines(Z_FRONT - 240, Z_BACK + 400, (z) => (z < Z_FRONT || z > Z_BACK ? 14 : 6));
    const nx = X.length, nz = Z.length, n = nx * nz;
    const jit = (i: number, j: number, k: number) => { const q = Math.sin(i * 91.7 + j * 47.3 + k * 13.1) * 43758.5453; return (q - Math.floor(q) - 0.5) * 11; };
    const px = new Float32Array(n), pz = new Float32Array(n);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), tint = new Float32Array(n * 3), info = new Float32Array(n * 4), H = new Float32Array(n);
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
      const f = S((offEdge(X[i], Z[j]) - 4) / 20);
      px[k] = X[i] + f * jit(i, j, 1); pz[k] = Z[j] + f * jit(i, j, 2);
      H[k] = surface(px[k], pz[k]);
    }
    const glows = [
      ...HOMES.map((h) => ({ p: toMap(h.x, h.s), r: 13 })), ...lampSpots().map((l) => ({ p: toMap(l.x, l.s), r: 7 })),
      { p: toMap(TOWN_TREE.x, TOWN_TREE.s), r: 30 }, { p: toMap(VTREE.x, VTREE.s), r: 18 },
    ];
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
      const x = px[k], z = pz[k], i0 = Math.max(0, i - 1), i1 = Math.min(nx - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(nz - 1, j + 1);
      const gx = (H[j * nx + i1] - H[j * nx + i0]) / (px[j * nx + i1] - px[j * nx + i0]), gz = (H[j1 * nx + i] - H[j0 * nx + i]) / (pz[j1 * nx + i] - pz[j0 * nx + i]), l = Math.hypot(gx, 1, gz);
      pos.set([x, H[k], z], k * 3); nor.set([-gx / l, 1 / l, -gz / l], k * 3); tint.set([0.9, 0.89, 0.98], k * 3);
      let warm = 0;
      if (Math.abs(x) < 110) for (const g of glows) { const q = ((g.p[0] - x) ** 2 + (g.p[2] - z) ** 2) / (g.r * g.r); if (q < 4) warm += Math.exp(-q * 1.6) * 0.6; }
      info.set([S(offEdge(x, z) / 26), 1, Math.min(1.1, warm), S((34 - Math.abs(x)) / 10)], k * 4);
    }
    const idx: number[] = [];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      if (Math.max(H[a], H[b], H[c], H[d]) < CLOUDS - 40) continue; // under the clouds
      idx.push(a, c, b, b, c, d);
    }
    const g = (this.snowGeo = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('tint', new THREE.BufferAttribute(tint, 3)); g.setAttribute('info', new THREE.BufferAttribute(info, 4));
    g.setIndex(idx);
    const things = material(U, false);
    this.scene.add(new THREE.Mesh(g, material(U, true)), this.trees(R, things), this.places(things), this.cable(), this.lightDots(), this.sea(), this.sun, this.hemi);
  }

  /** The forest, most trees where they are in the game (a bit bigger), and more down the flanks. */
  private trees(R: Relief, mat: THREE.Material): THREE.Object3D {
    const at: [number, number, number, number][] = [];
    FOREST.forEach((t, i) => { if (i % 5 < 3 && Math.abs(t.x) < edgeAt(t.s)) { const p = toMap(t.x, t.s, -1); at.push([...p, t.h * 1.5]); } });
    for (let i = 0; i < 5200; i++) {
      const r = (k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
      const x = (r(1) - 0.5) * 1000, z = Z_FRONT - 170 + r(2) * (Z_BACK - Z_FRONT + 460), y = R.at(x, z), off = offEdge(x, z);
      if (off < 8 || y < CLOUDS || Math.hypot(R.at(x + 8, z) - y, R.at(x, z + 8) - y) > 8.2 || r(3) > 1.15 - (y - CLOUDS) / 330) continue;
      at.push([x, y - 1, z, 6 + r(4) * 6]);
    }
    const geo = new Builder().add(new THREE.ConeGeometry(0.34, 1, 5, 1, true).translate(0, 0.5, 0), '#3c4272').geos[0];
    const m = new THREE.InstancedMesh(geo, mat, at.length), d = new THREE.Object3D();
    at.forEach(([x, y, z, h], i) => { d.position.set(x, y, z); d.scale.setScalar(h); d.rotation.y = i * 2.39; d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.frustumCulled = false;
    return m;
  }

  /** The houses, the church and chapel, the two big Christmas trees, the lift, the kickers and the halfpipe's edges. */
  private places(mat: THREE.Material): THREE.Object3D {
    const B = new Builder(), WOOD = ['#7a4a2c', '#8c5a38', '#a8674a', '#d9b98c'];
    for (const h of HOMES) {
      const p = toMap(h.x, h.s, -0.6), w = h.hu * 2 * 1.45, d = h.hv * 2 * 1.3, e = 5.2;
      B.box(w * 0.86, e, d * 0.88, p, -h.yaw, WOOD[Math.floor(h.look * 4) % 4]).roof(w * 1.12, 4.2, d * 1.04, p, -h.yaw, '#f4f1ff', e - 0.4);
      B.box(w * 0.89, 1.5, d * 0.5, p, -h.yaw, '#ffc870', 1, 2.2); // a row of lit windows
    }
    const church = toMap(CHURCH.x, CHURCH.s, -0.5), chapel = toMap(CHAPEL.x, CHAPEL.s, -0.5);
    const spire = (r: number, h: number, x: number, y: number, z: number) => new THREE.ConeGeometry(r, h, 4, 1).rotateY(Math.PI / 4).translate(x, y + h / 2, z);
    B.box(13, 10, 20, church, 0, '#efe4cc').roof(16, 8, 22, church, 0, '#f4f1ff', 9.6);
    B.box(6.5, 24, 6.5, [church[0], church[1], church[2] + 12], 0, '#efe4cc').add(spire(5.6, 13, church[0], church[1] + 23.8, church[2] + 12), '#3c4f74');
    B.box(8, 6, 9, chapel, 0, '#efe4cc').roof(10, 5, 10, chapel, 0, '#f4f1ff', 5.7);
    B.box(4, 15, 4, [chapel[0] - 6, chapel[1], chapel[2]], 0, '#efe4cc').add(spire(3.4, 8, chapel[0] - 6, chapel[1] + 14.9, chapel[2]), '#8c2f2f');
    for (const [t, h] of [[TOWN_TREE, 30], [VTREE, 18]] as const) {
      const p = toMap(t.x, t.s, 0);
      B.add(new THREE.ConeGeometry(h * 0.27, h, 8, 1, true).translate(p[0], p[1] + h / 2, p[2]), '#1f5a3c', 0.15).add(new THREE.OctahedronGeometry(h * 0.08).translate(p[0], p[1] + h * 1.04, p[2]), '#ffd66b', 1);
    }
    for (const s of liftTowers()) B.box(1.1, 13, 1.1, toMap(LIFT_X, s), 0, '#2b2858');
    for (const k of KICKERS) B.box(k.w * KX, 1.4, 1.6, toMap(k.x, k.s0 + k.L), 0, '#ff8fb4', 0.8);
    for (const sd of [-1, 1]) for (let s = PIPE.s0 + 10; s < PIPE.s1 - 8; s += 10) B.box(1.1, 1, 3.4, toMap(PIPE.x + sd * PIPE_HALF, s + 5), 0, '#8f86ff', 0.8);
    return new THREE.Mesh(mergeGeometries(B.geos)!, mat);
  }

  private cable(): THREE.Object3D {
    const pts = liftTowers().sort((a, b) => a - b).map((s) => new THREE.Vector3(...toMap(LIFT_X, s, 12.6)));
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#2b2858' }));
  }

  /** Windows, lamps and Christmas lights as soft dots. */
  private lightDots(): THREE.Object3D {
    const pos: number[] = [], col: number[] = [], MULTI = ['#ff3b4e', '#36f07e', '#ffcf3a', '#3d9bff', '#ff6fd0', '#ff8a2a'];
    const put = (p: readonly number[], c: string, size: number) => { pos.push(p[0], p[1], p[2]); const q = lin(c); col.push(q.r, q.g, q.b, size); };
    for (const h of HOMES) put(toMap(h.x, h.s, 4), '#ffb45c', 13);
    for (const l of lampSpots()) put(toMap(l.x, l.s, 6), '#ffc070', 9);
    for (const [t, h, n] of [[TOWN_TREE, 30, 70], [VTREE, 18, 34]] as const) {
      const p = toMap(t.x, t.s);
      for (let i = 0; i < n; i++) {
        const q = (i + 0.5) / n, a = i * 2.4, r = h * 0.27 * (1 - q) + 0.5;
        put([p[0] + Math.cos(a) * r, p[1] + q * h, p[2] + Math.sin(a) * r], MULTI[i % 6], 5);
      }
    }
    // strings over the street down through the town
    for (let i = 0; i < 90; i++) put(toMap(((i % 9) - 4) * 4.5, 1890 + Math.floor(i / 9) * 17, 9 + ((i % 9) - 4) ** 2 * 0.2), MULTI[(i * 5) % 6], 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('dot', new THREE.Float32BufferAttribute(col, 4));
    this.bulbs = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { size: { value: 1000 }, lights: this.U.lights },
      vertexShader: `attribute vec4 dot; uniform float size; varying vec3 c;
        void main() { c = dot.rgb; vec4 p = viewMatrix * vec4(position, 1.0); p.z += 5.0; gl_Position = projectionMatrix * p; gl_PointSize = min(90.0, dot.a * size * 0.72 / -p.z + 1.5); }`,
      fragmentShader: `uniform float lights; varying vec3 c;
        void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(c * (pow(1.0 - d, 2.5) * 0.8 + smoothstep(0.32, 0.1, d)) * (0.1 + lights), 1.0);
        #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Points(g, this.bulbs);
    m.frustumCulled = false;
    return m;
  }

  /** The sea of clouds round the foot. */
  private sea(): THREE.Object3D {
    const m = new THREE.Mesh(new THREE.CircleGeometry(13000, 48).rotateX(-Math.PI / 2).translate(0, CLOUDS, 0), new THREE.ShaderMaterial({
      uniforms: this.U,
      vertexShader: 'varying vec2 q; void main() { q = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 q; ${CLOUD_GLSL}
        void main() { gl_FragColor = vec4(clouds(q), 1.0);
        #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false;
    return m;
  }

  /** Where the sun or the moon reaches, worked out when it has moved. */
  private shadows(): void {
    const L = this.o.atmos.lightDir;
    if (this.lit.distanceTo(L) < 0.02) return;
    this.lit.copy(L);
    const P = this.snowGeo.getAttribute('position').array, I = this.snowGeo.getAttribute('info') as THREE.BufferAttribute, d = L.toArray();
    for (let i = 0; i < I.count; i++) I.setY(i, P[i * 3 + 1] < CLOUDS - 30 ? 1 : 0.12 + 0.88 * this.relief.light(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], d));
    I.needsUpdate = true;
  }
}

/** The way to face when you drop in at (x, s): down the hill, judged over a wide stretch so a bump doesn't turn you. */
export function facing(x: number, s: number): number {
  if (s > -60 && Math.abs(x) < 50) return 0;
  let a = 0, b = 0;
  for (const [i, j] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) { const y = fallLine(x + i, -(s + j)); a += Math.sin(y); b += Math.cos(y); }
  return Math.atan2(a, b);
}
