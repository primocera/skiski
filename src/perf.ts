// Keeping it smooth on phones.
// - The camera's far plane follows the fog, so anything past the fog is skipped, whatever it is. The sky,
//   the far mountains and a plain silhouette of the mountain past the fog are drawn first in a pass of
//   their own, with the far plane as it was.
// - Quality steps (pixel ratio 2, 1.5, 1.25, 1, then no shadows) go down when frames are slow and back
//   up when there is room. Phones start low and step up. ?q=low stays at the bottom, ?q=high at the top.
// - ?stats shows FPS, frame ms, draw calls and triangles in a corner.
import * as THREE from 'three';

const q = new URLSearchParams(location.search);
export const QUALITY = q.get('q') === 'low' ? 'low' : q.get('q') === 'high' ? 'high' : 'auto';
const PHONE = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 600;
const MAX_PR = Math.min(devicePixelRatio || 1, 2);
interface Step { pr: number; shadows: boolean }
const STEPS: Step[] = [{ pr: 1, shadows: false }, ...[1, 1.25, 1.5].filter((p) => p < MAX_PR - 0.01).map((pr) => ({ pr, shadows: true })), { pr: MAX_PR, shadows: true }];
const START = QUALITY === 'low' ? 0 : QUALITY === 'auto' && PHONE ? 1 : STEPS.length - 1;

/** The pixel ratio to start with. */
export const startPixelRatio = () => STEPS[START].pr;

/** Where the far silhouette starts (just past the fog); shared with its material. */
export const fogCut = { value: 330 };
const FAR_LAYER = 1;
const FAR_MAX = 700; // the far plane for the sky and the far mountains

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
  private farCam = new THREE.PerspectiveCamera();

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene) {
    if (q.has('stats')) {
      this.el = document.createElement('div');
      this.el.id = 'perf-stats';
      this.el.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:99;padding:3px 6px;border-radius:6px;background:rgba(0,0,0,.55);color:#fff;font:11px/1.3 ui-monospace,monospace;pointer-events:none;white-space:pre';
      document.body.appendChild(this.el);
    }
  }

  /**
   * The sun (its shadows go on the lowest step), what is drawn past the fog, and things that stay put
   * whose parts are never culled (sprites moved in the shader): they get a bounding sphere with some
   * room to spare, so they are skipped past the fog like everything else.
   */
  setup(sun: THREE.DirectionalLight, far: THREE.Object3D[], still: THREE.Object3D[] = []): void {
    this.sun = sun;
    for (const o of far) o.traverse((c) => c.layers.set(FAR_LAYER));
    for (const o of still) o.traverse((c) => {
      const g = (c as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
      if (c.frustumCulled || !g?.getAttribute('position') || (c as THREE.InstancedMesh).isInstancedMesh) return;
      g.computeBoundingSphere();
      g.boundingSphere!.radius += 12;
      c.frustumCulled = true;
    });
    this.scene.traverse((o) => { if ((o as THREE.Light).isLight) o.layers.enable(FAR_LAYER); });
    this.renderer.autoClear = false;
    this.renderer.info.autoReset = false;
    sun.castShadow = STEPS[this.step].shadows;
  }

  /** Draw the frame: the far pass, then everything near with the far plane at the fog. */
  render(camera: THREE.PerspectiveCamera): void {
    const r = this.renderer, fog = this.scene.fog as THREE.Fog;
    const far = Math.min(FAR_MAX, fog.far + 20);
    if (Math.abs(camera.far - far) > 0.5) { camera.far = far; camera.updateProjectionMatrix(); }
    fogCut.value = fog.far + 5;
    r.info.reset();
    r.clear();
    const fc = this.farCam;
    fc.copy(camera);
    fc.far = FAR_MAX;
    fc.layers.set(FAR_LAYER);
    fc.updateProjectionMatrix();
    r.shadowMap.autoUpdate = false; // the shadows are drawn once, in the near pass
    r.render(this.scene, fc);
    r.shadowMap.autoUpdate = true;
    r.clearDepth();
    r.render(this.scene, camera);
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
    if (ms > SLOW_MS && this.step > 0) {
      this.fails[this.step]++;
      this.failedAt[this.step] = this.clock;
      this.set(this.step - 1);
    } else if (ms < FAST_MS && this.step < STEPS.length - 1) {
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
