// Falling snow around the camera. A fixed set of flakes lives in a box that wraps around the camera
// (all in the vertex shader), so nothing is moved on the CPU: each frame only a few numbers change,
// the fall and the wind add up over time, and a flake that leaves the box comes back in on the other
// side. How many flakes show follows the weather (each flake has a rank, and only the low ranks show).
// Flakes that move fast across the screen (wind, or your own speed) are drawn as short streaks.
import * as THREE from 'three';

const COUNT = 3000;
const BOX = new THREE.Vector3(32, 20, 38);

export class Snowfall {
  readonly points: THREE.Points;
  private mat: THREE.ShaderMaterial;
  private drift = new THREE.Vector3();  // how far the air has moved the flakes so far
  private fwd = new THREE.Vector3();
  private lastCam = new THREE.Vector3();
  private camVel = new THREE.Vector3();
  private v = new THREE.Vector3();

  constructor(pixelRatio: number) {
    const pos = new Float32Array(COUNT * 3), seed = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3] = Math.random() * BOX.x;
      pos[i * 3 + 1] = Math.random() * BOX.y;
      pos[i * 3 + 2] = Math.random() * BOX.z;
      seed[i * 3] = i / COUNT;           // rank: which flakes show in light snow
      seed[i * 3 + 1] = Math.random();   // size and fall speed
      seed[i * 3 + 2] = Math.random() * 6.283; // sway phase
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('seed', new THREE.BufferAttribute(seed, 3));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        box: { value: BOX },
        center: { value: new THREE.Vector3() },
        drift: { value: this.drift },
        time: { value: 0 },
        density: { value: 0 },
        flake: { value: 1 },
        scale: { value: 420 * pixelRatio },
        color: { value: new THREE.Color('#ffffff') },
        opacity: { value: 0.9 },
        fogFar: { value: 200 },
        relVel: { value: new THREE.Vector3() },
        blur: { value: 0.015 },
        viewport: { value: new THREE.Vector2(1, 1) },
      },
      vertexShader: `attribute vec3 seed;
        uniform vec3 box; uniform vec3 center; uniform vec3 drift; uniform float time; uniform float density;
        uniform float flake; uniform float scale; uniform float fogFar;
        uniform vec3 relVel; uniform float blur; uniform vec2 viewport;
        varying float vA; varying vec2 vDir; varying float vHalf; varying float vR;
        void main(){
          // heavier flakes fall faster and move a little less with the wind
          float speed = 0.75 + seed.y * 0.6;
          vec3 p = position + drift * vec3(0.8 + 0.3 * seed.y, speed, 0.8 + 0.3 * seed.y);
          p.x += sin(time * (0.9 + seed.y) + seed.z) * 0.35;
          p.z += cos(time * 0.7 + seed.z * 1.3) * 0.25;
          // wrap into the box around the camera
          p = mod(p - center + box * 0.5, box) + center - box * 0.5;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float dist = -mv.z;
          float show = step(seed.x, density);
          float base = min(40.0, (0.04 + 0.055 * seed.y) * flake * scale / max(0.3, dist));
          // where the flake will be on screen a moment from now: the streak
          vec4 c2 = projectionMatrix * modelViewMatrix * vec4(p + relVel * blur, 1.0);
          vec2 px = c2.w > 0.1 ? (c2.xy / c2.w - gl_Position.xy / gl_Position.w) * 0.5 * viewport : vec2(0.0);
          float len = min(length(px), 56.0);
          float size = base + len;
          gl_PointSize = show * size;
          vDir = len > 0.01 ? normalize(px) * vec2(1.0, -1.0) : vec2(1.0, 0.0);
          vHalf = 0.5 * len / size;
          vR = 0.5 * base / size;
          // fade right in front of the lens, near the edges of the box and into the fog
          float far = min(box.z * 0.55, fogFar * 0.6);
          vA = show * smoothstep(0.4, 1.6, dist) * (1.0 - smoothstep(far * 0.5, far, dist)) * mix(1.0, 0.55, vHalf * 2.0);
        }`,
      fragmentShader: `uniform vec3 color; uniform float opacity; varying float vA; varying vec2 vDir; varying float vHalf; varying float vR;
        void main(){
          vec2 p = gl_PointCoord - 0.5;
          float d = length(p - vDir * clamp(dot(p, vDir), -vHalf, vHalf));
          if (d > vR) discard;
          gl_FragColor = vec4(color, smoothstep(vR, vR * 0.3, d) * vA * opacity);
          #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;
  }

  /** Move the air and the box; density 0..1 says how much of the snow is falling. */
  update(dt: number, camera: THREE.Camera, wind: { x: number; z: number }, density: number, flake: number, fogFar: number): void {
    const u = this.mat.uniforms;
    u.time.value += dt;
    u.density.value = density;
    u.flake.value = flake;
    u.fogFar.value = fogFar;
    this.points.visible = density > 0.005;
    // flakes fall about 1.4 m/s, faster in a storm; the wind blows them sideways
    const fall = 1.2 + density * 0.8;
    this.drift.x += wind.x * dt;
    this.drift.y -= fall * dt;
    this.drift.z += wind.z * dt;
    // streaks follow how the flakes move against the camera
    if (dt > 0) {
      this.v.subVectors(camera.position, this.lastCam).divideScalar(dt);
      if (this.v.lengthSq() < 2500) this.camVel.lerp(this.v, Math.min(1, dt * 6));
    }
    this.lastCam.copy(camera.position);
    (u.relVel.value as THREE.Vector3).set(wind.x * 0.95, -fall, wind.z * 0.95).sub(this.camVel);
    u.blur.value = 0.011 + 0.009 * density;
    const pr = u.scale.value / 420; // the pixel ratio, which can change (perf.ts)
    (u.viewport.value as THREE.Vector2).set(innerWidth * pr, innerHeight * pr);
    // most of the box sits in front of the camera
    camera.getWorldDirection(this.fwd);
    (u.center.value as THREE.Vector3).copy(camera.position).addScaledVector(this.fwd, BOX.z * 0.32);
  }

  setColor(c: THREE.Color, opacity: number): void {
    (this.mat.uniforms.color.value as THREE.Color).copy(c);
    this.mat.uniforms.opacity.value = opacity;
  }
}
