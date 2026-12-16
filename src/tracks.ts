// Ski tracks: a height map of the whole hill kept on the GPU. Each frame the new bits of track are
// drawn into it as short strips (a groove with a small ridge of pushed-up snow on each side), and the
// snow's material reads it as a bump map and a slight tint. Nothing is uploaded from the CPU.
import * as THREE from 'three';
import { HILL_L, HILL_W } from './terrain';

const MAX_STRIPS = 96;
const PX_PER_M = 9; // 64 m x 380 m -> 576 x 3420 texels, about 11 cm each

export class Tracks {
  readonly target: THREE.WebGLRenderTarget;
  private scene = new THREE.Scene();
  private camera: THREE.OrthographicCamera;
  private geo = new THREE.BufferGeometry();
  private pos = new Float32Array(MAX_STRIPS * 6 * 3);
  private uv = new Float32Array(MAX_STRIPS * 6 * 2);
  private shape = new Float32Array(MAX_STRIPS * 6 * 2); // depth, ridge
  private count = 0;
  private cleared = false;

  constructor() {
    const w = Math.round(HILL_W * PX_PER_M), h = Math.min(4096, Math.round(HILL_L * PX_PER_M));
    this.target = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    // Track space: X = world x, Y = distance down the hill (s = -z). It matches the snow mesh's uv.
    this.camera = new THREE.OrthographicCamera(-HILL_W / 2, HILL_W / 2, HILL_L, 0, -1, 1);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2));
    this.geo.setAttribute('shape', new THREE.BufferAttribute(this.shape, 2));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      vertexShader: `attribute vec2 shape; varying vec2 vUv; varying vec2 vShape;
        void main(){ vUv = uv; vShape = shape; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      // Height 0.5 is untouched snow. Across the strip (vUv.x from -1 to 1): a groove in the middle,
      // ridges at the sides. Alpha fades at the edges so strips blend into what is already there.
      fragmentShader: `varying vec2 vUv; varying vec2 vShape;
        void main(){
          float a = abs(vUv.x);
          float groove = exp(-pow(a / 0.5, 2.0));
          float ridge = exp(-pow((a - 0.86) / 0.16, 2.0));
          float h = 0.5 - vShape.x * groove + vShape.y * ridge;
          float alpha = smoothstep(1.0, 0.6, a);
          gl_FragColor = vec4(h, h, h, alpha);
        }`,
    });
    const mesh = new THREE.Mesh(this.geo, mat);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  /**
   * One strip of track from (x0, s0) to (x1, s1), in metres; width in metres,
   * depth and ridge as height changes (0..0.4).
   */
  strip(x0: number, s0: number, x1: number, s1: number, width: number, depth: number, ridge: number): void {
    if (this.count >= MAX_STRIPS) return;
    let dx = x1 - x0, ds = s1 - s0;
    const len = Math.hypot(dx, ds);
    if (len < 1e-4) { dx = 0; ds = 1; } else { dx /= len; ds /= len; }
    // stretch a little past both ends so strips overlap at the joints
    const ex = dx * width * 0.25, es = ds * width * 0.25;
    const px = -ds * width / 2, ps = dx * width / 2;
    const a = [x0 - ex + px, s0 - es + ps], b = [x0 - ex - px, s0 - es - ps];
    const c = [x1 + ex - px, s1 + es - ps], d = [x1 + ex + px, s1 + es + ps];
    const quad = [a, b, c, a, c, d];
    const across = [1, -1, -1, 1, -1, 1];
    const base = this.count * 6;
    for (let i = 0; i < 6; i++) {
      const j = base + i;
      this.pos[j * 3] = quad[i][0]; this.pos[j * 3 + 1] = quad[i][1]; this.pos[j * 3 + 2] = 0;
      this.uv[j * 2] = across[i]; this.uv[j * 2 + 1] = 0;
      this.shape[j * 2] = depth; this.shape[j * 2 + 1] = ridge;
    }
    this.count++;
  }

  /** A round dent, for landings and crashes. */
  dent(x: number, s: number, radius: number, depth: number): void {
    this.strip(x, s - radius * 0.3, x, s + radius * 0.3, radius * 2, depth, depth * 0.5);
  }

  /** Draw this frame's strips into the map. */
  flush(renderer: THREE.WebGLRenderer): void {
    if (this.cleared && this.count === 0) return;
    const prevTarget = renderer.getRenderTarget();
    const prevAuto = renderer.autoClear;
    renderer.setRenderTarget(this.target);
    if (!this.cleared) {
      const prevColor = renderer.getClearColor(new THREE.Color());
      const prevAlpha = renderer.getClearAlpha();
      renderer.setClearColor(new THREE.Color().setRGB(0.5, 0.5, 0.5, THREE.LinearSRGBColorSpace), 1);
      renderer.clear(true, false, false);
      renderer.setClearColor(prevColor, prevAlpha);
      this.cleared = true;
    }
    if (this.count) {
      this.geo.setDrawRange(0, this.count * 6);
      for (const name of ['position', 'uv', 'shape']) (this.geo.getAttribute(name) as THREE.BufferAttribute).needsUpdate = true;
      renderer.autoClear = false;
      renderer.render(this.scene, this.camera);
      this.count = 0;
    }
    renderer.setRenderTarget(prevTarget);
    renderer.autoClear = prevAuto;
  }

  /** Smooth the snow again (a new run). */
  reset(): void { this.cleared = false; this.count = 0; }
}
