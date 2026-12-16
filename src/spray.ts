// Snow spray and powder puffs: one pool of soft round sprites. Spray grains are small and fast and
// fall; puffs are big, slow and grow as they fade. Grains that hit the snow settle and fade out.
import * as THREE from 'three';
import type { Ground } from './terrain';

const MAX = 1400;

export class Spray {
  readonly points: THREE.Points;
  private pos = new Float32Array(MAX * 3);
  private size = new Float32Array(MAX);
  private alpha = new Float32Array(MAX);
  private vel = new Float32Array(MAX * 3);
  private life = new Float32Array(MAX);
  private age = new Float32Array(MAX);
  private grow = new Float32Array(MAX);
  private size0 = new Float32Array(MAX);
  private drag = new Float32Array(MAX);
  private next = 0;
  private geo = new THREE.BufferGeometry();

  constructor(pixelRatio: number) {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    this.geo.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        scale: { value: 420 * pixelRatio },
        lit: { value: new THREE.Color('#fff3df') },
        shade: { value: new THREE.Color('#c9c3ec') },
      },
      vertexShader: `attribute float size; attribute float alpha; uniform float scale; varying float vA;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = size * scale / max(0.5, -mv.z);
          vA = alpha;
        }`,
      fragmentShader: `uniform vec3 lit; uniform vec3 shade; varying float vA;
        void main(){
          vec2 p = gl_PointCoord - 0.5;
          float d = length(p);
          if (d > 0.5) discard;
          float soft = smoothstep(0.5, 0.0, d);
          // lit from the upper left, like the low sun
          float l = clamp(0.65 - (p.x + p.y) * 0.9, 0.0, 1.0);
          gl_FragColor = vec4(mix(shade, lit, l), soft * vA);
          #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(this.geo, mat);
    this.points.frustumCulled = false;
    this.alpha.fill(0);
  }

  /** One grain or puff. */
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, grow = 0, drag = 1.2): void {
    const i = this.next;
    this.next = (this.next + 1) % MAX;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.size0[i] = size; this.size[i] = size; this.life[i] = life; this.age[i] = 0; this.grow[i] = grow; this.drag[i] = drag;
    this.alpha[i] = 1;
  }

  /** `wind` (m/s) pushes the grains a little and the puffs a lot. */
  update(dt: number, ground: Ground, wind: { x: number; z: number } = { x: 0, z: 0 }): void {
    for (let i = 0; i < MAX; i++) {
      if (this.alpha[i] <= 0) continue;
      this.age[i] += dt;
      const t = this.age[i] / this.life[i];
      if (t >= 1) { this.alpha[i] = 0; this.size[i] = 0; continue; }
      const puff = this.grow[i] > 0;
      const d = Math.exp(-this.drag[i] * dt);
      // drag pulls towards the wind, not towards still air
      const wk = puff ? 1 : 0.45;
      this.vel[i * 3] = wind.x * wk + (this.vel[i * 3] - wind.x * wk) * d;
      this.vel[i * 3 + 2] = wind.z * wk + (this.vel[i * 3 + 2] - wind.z * wk) * d;
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * d - (puff ? 0.6 : 9) * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const gy = ground.height(this.pos[i * 3], this.pos[i * 3 + 2]) + 0.03;
      if (this.pos[i * 3 + 1] < gy) {
        // settled on the snow: stop and fade a bit faster
        this.pos[i * 3 + 1] = gy;
        this.vel[i * 3] *= 0.3; this.vel[i * 3 + 1] = 0; this.vel[i * 3 + 2] *= 0.3;
        this.age[i] += dt * 2;
      }
      this.size[i] = this.size0[i] * (1 + this.grow[i] * t);
      this.alpha[i] = puff ? (1 - t) * (1 - t) * 0.55 : 1 - t * t;
    }
    (this.geo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.getAttribute('size') as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.getAttribute('alpha') as THREE.BufferAttribute).needsUpdate = true;
  }

  clear(): void { this.alpha.fill(0); this.size.fill(0); }
}
