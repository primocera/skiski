// Keeping it smooth on phones.
// - The camera's far plane follows the fog, so anything past the fog is skipped, whatever it is. The sky,
//   the far mountains and a plain silhouette of the mountain past the fog lie at the far plane and are
//   drawn last, only where nothing nearer is (world.ts).
// - It starts sharp. Quality steps (pixel ratio and shadows) go down when frames are slow and back up when
//   there is room. If going down doesn't make frames any faster, the picture was never the problem (a phone
//   saving power stops at 30 frames a second whatever we draw): it goes back to sharp and stays there.
// - ?q=low stays at the bottom, ?q=high at the top. ?stats shows FPS, frame ms, draw calls and triangles.
import * as THREE from 'three';

const q = new URLSearchParams(location.search);
export const QUALITY = q.get('q') === 'low' ? 'low' : q.get('q') === 'high' ? 'high' : 'auto';
const MAX_PR = Math.min(devicePixelRatio || 1, 2);
interface Step { pr: number; shadows: boolean }
const STEPS: Step[] = [{ pr: Math.min(1.25, MAX_PR), shadows: false }, { pr: Math.min(1.5, MAX_PR), shadows: true }, ...(MAX_PR > 1.8 ? [{ pr: 1.75, shadows: true }] : []), { pr: MAX_PR, shadows: true }];
const START = QUALITY === 'low' ? 0 : STEPS.length - 1;

/** The pixel ratio to start with. */
export const startPixelRatio = () => STEPS[START].pr;

// Soft shadows for four reads a pixel instead of seventeen: the plain shadow test, blended between dots.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  /#else \/\/ no percentage-closer filtering:[\s\S]*?#endif/,
  `#else
      vec2 sp = shadowCoord.xy * shadowMapSize - 0.5, sf = fract(sp), st = 1.0 / shadowMapSize;
      vec2 sb = (floor(sp) + 0.5) * st;
      shadow = mix(
        mix(texture2DCompare(shadowMap, sb, shadowCoord.z), texture2DCompare(shadowMap, sb + vec2(st.x, 0.0), shadowCoord.z), sf.x),
        mix(texture2DCompare(shadowMap, sb + vec2(0.0, st.y), shadowCoord.z), texture2DCompare(shadowMap, sb + st, shadowCoord.z), sf.x), sf.y);
    #endif`);

/** Where the far silhouette starts (just past the fog); shared with its material. */
export const fogCut = { value: 330 };

const WINDOW = 2; // seconds of frames per look
const SLOW_MS = 22, FAST_MS = 17.6;

export class Perf {
  private step = START;
  private el: HTMLElement | null = null;
  private shown = { t: 0, n: 0, ms: 0, cpu: 0 }; // for the overlay, every half second
  private seen = { t: 0, n: 0, ms: 0 };           // for the quality, every few seconds
  private settle = 3; // skip the first seconds (shaders compile)
  private goodRuns = 0;
  private fails = STEPS.map(() => 0);
  private failedAt = STEPS.map(() => -1e9);
  private clock = 0;
  private sun: THREE.DirectionalLight | null = null;
  private from: { step: number; ms: number } | null = null; // where we stepped down from, and how slow it was
  private locked = 0; // seconds left of leaving it alone
  private lock = 60;

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene) {
    if (q.has('stats')) {
      this.el = document.createElement('div');
      this.el.id = 'perf-stats';
      this.el.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:99;padding:3px 6px;border-radius:6px;background:rgba(0,0,0,.55);color:#fff;font:11px/1.3 ui-monospace,monospace;pointer-events:none;white-space:pre';
      document.body.appendChild(this.el);
    }
  }

  /**
   * The sun (its shadows go on the lowest step), and things that stay put
   * whose parts are never culled (sprites moved in the shader): they get a bounding sphere with some
   * room to spare, so they are skipped past the fog like everything else.
   */
  setup(sun: THREE.DirectionalLight, still: THREE.Object3D[] = []): void {
    this.sun = sun;
    for (const o of still) o.traverse((c) => {
      const g = (c as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
      if (c.frustumCulled || !g?.getAttribute('position') || (c as THREE.InstancedMesh).isInstancedMesh) return;
      g.computeBoundingSphere();
      g.boundingSphere!.radius += 12;
      c.frustumCulled = true;
    });
    sun.castShadow = STEPS[this.step].shadows;
  }

  /** Draw the frame, with the far plane just past the fog. */
  render(camera: THREE.PerspectiveCamera): void {
    const fog = this.scene.fog as THREE.Fog, far = fog.far + 20;
    if (Math.abs(camera.far - far) > 0.5) { camera.far = far; camera.updateProjectionMatrix(); }
    fogCut.value = fog.far + 5;
    this.renderer.render(this.scene, camera);
  }

  /** After each frame: the time since the last one and what the frame itself cost on the CPU (ms). */
  frame(dtMs: number, cpuMs: number): void {
    const dt = Math.min(dtMs, 250) / 1000, ms = Math.min(dtMs, 100);
    this.clock += dt;
    if (this.settle > 0) { this.settle -= dt; return; }
    const v = this.seen;
    v.t += dt; v.n++; v.ms += ms;
    if (v.t >= WINDOW) { this.adapt(v.ms / v.n); v.t = v.n = v.ms = 0; }
    if (!this.el) return;
    const w = this.shown;
    w.t += dt; w.n++; w.ms += ms; w.cpu += cpuMs;
    if (w.t < 0.5) return;
    const info = this.renderer.info.render, avg = w.ms / w.n, st = STEPS[this.step];
    this.el.textContent = `${Math.round(1000 / avg)} fps  ${avg.toFixed(1)} ms  cpu ${(w.cpu / w.n).toFixed(1)}\n${info.calls} calls  ${(info.triangles / 1000).toFixed(1)}k tris  pr ${st.pr}${st.shadows ? '' : ' no shadows'}`;
    w.t = w.n = w.ms = w.cpu = 0;
  }

  private adapt(ms: number): void {
    if (QUALITY !== 'auto' || document.hidden) return;
    if (this.locked > 0) { this.locked -= WINDOW; return; }
    if (ms > SLOW_MS) {
      this.goodRuns = 0;
      if (this.step > 0) {
        this.from ??= { step: this.step, ms };
        this.fails[this.step]++;
        this.failedAt[this.step] = this.clock;
        this.set(this.step - 1);
      } else if (this.from && ms > this.from.ms * 0.88) {
        // all the way down and no faster: something else sets the pace, so be sharp
        this.set(this.from.step);
        this.from = null;
        this.locked = this.lock;
        this.lock *= 4;
      }
      return;
    }
    this.from = null;
    if (ms < FAST_MS && this.step < STEPS.length - 1) {
      // a step up after a while of smooth frames; a step that was too slow before waits longer each time
      this.goodRuns++;
      const up = this.step + 1;
      if (this.goodRuns >= 3 && this.clock - this.failedAt[up] > 30 * 2 ** this.fails[up]) this.set(up);
    } else this.goodRuns = 0;
  }

  private set(step: number): void {
    const before = STEPS[this.step], now = STEPS[step];
    this.step = step;
    this.goodRuns = 0;
    this.settle = 1;
    if (this.sun && this.sun.castShadow !== now.shadows) this.sun.castShadow = now.shadows;
    if (now.pr === before.pr) return;
    this.renderer.setPixelRatio(now.pr);
    this.renderer.setSize(innerWidth, innerHeight, false);
    // sprites are sized in pixels: keep them the same size on screen
    const done = new Set<THREE.Material>();
    this.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (!m || Array.isArray(m) || done.has(m)) return;
      done.add(m);
      if (typeof m.uniforms?.scale?.value === 'number') m.uniforms.scale.value *= now.pr / before.pr;
    });
  }
}
