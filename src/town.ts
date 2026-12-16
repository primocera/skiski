// The town at the bottom of the mountain: chalets along a street down to a square with a big
// Christmas tree, warm windows, and strings of Christmas lights across the street, along the roofs
// and round the tree. The lights are one cloud of points that twinkle; at night they glow.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { baseHeight } from './terrain';
import { HOUSES, STREET, SQUARE, TOWN_TREE, type House } from './course';
import type { Block, Post } from './rider';

const WALLS = ['#b4643c', '#8e4a33', '#e8d6b4', '#3f6f78', '#a33a3a'];
const BULBS = ['#ff4a5a', '#3dff8a', '#ffd34a', '#4ab0ff', '#ff7ad9', '#fff1cf'];

/** Where a house stands: the lowest snow under its corners, so no wall floats. */
function floorOf(h: House): number {
  let y = Infinity;
  for (const sx of [-1, 1]) for (const ss of [-1, 1]) y = Math.min(y, baseHeight(h.x + sx * h.hx, -(h.s + ss * h.hs)));
  return y;
}

/** The houses and the big tree as things you bump into. */
export function townColliders(): { blocks: Block[]; posts: Post[] } {
  const blocks = HOUSES.map((h) => ({ x: h.x, z: -h.s, hx: h.hx, hz: h.hs, top: floorOf(h) + h.wall + h.roof }));
  const t = TOWN_TREE;
  return { blocks, posts: [{ x: t.x, z: -t.s, r: t.r, top: baseHeight(t.x, -t.s) + t.h }] };
}

export class Town {
  readonly group = new THREE.Group();
  private lights: THREE.ShaderMaterial;

  constructor(pixelRatio: number) {
    const walls: THREE.BufferGeometry[][] = WALLS.map(() => []);
    const roofs: THREE.BufferGeometry[] = [], trim: THREE.BufferGeometry[] = [], windows: THREE.BufferGeometry[] = [];
    const bulbPos: number[] = [], bulbCol: number[] = [], bulbPhase: number[] = [];
    const col = new THREE.Color();
    let n = 0;
    const bulb = (x: number, y: number, z: number, k = n) => {
      col.set(BULBS[k % BULBS.length]);
      bulbPos.push(x, y, z); bulbCol.push(col.r, col.g, col.b); bulbPhase.push(Math.random() * 6.28);
      n++;
    };
    const line = (a: THREE.Vector3, b: THREE.Vector3, gap: number, sag = 0) => {
      const steps = Math.max(1, Math.round(a.distanceTo(b) / gap));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        bulb(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t);
      }
    };

    for (const h of HOUSES) {
      const y0 = floorOf(h), z = -h.s;
      // the walls, sunk a little into the snow
      const body = new THREE.BoxGeometry(h.hx * 2, h.wall + 1, h.hs * 2);
      body.translate(h.x, y0 + (h.wall - 1) / 2, z);
      walls[h.color].push(body);
      // a gable roof, its ridge running across (the gable end faces the street), deep in snow
      const over = 0.6, w = h.hs + over, L = h.hx * 2 + over * 2;
      const shape = new THREE.Shape([new THREE.Vector2(-w, 0), new THREE.Vector2(w, 0), new THREE.Vector2(0, h.roof)]);
      const roof = new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false });
      roof.rotateY(Math.PI / 2);
      roof.translate(h.x - L / 2, y0 + h.wall, z);
      roofs.push(roof);
      const eave = new THREE.BoxGeometry(L, 0.22, w * 2);
      eave.translate(h.x, y0 + h.wall - 0.05, z);
      trim.push(eave);
      // warm windows on the wall facing the street, and a door
      const fx = h.x - h.side * (h.hx + 0.03);
      for (const ws of [-0.5, 0.5]) for (const fl of h.wall > 4.6 ? [1.3, 3.2] : [1.6]) {
        if (fl === 1.3 && ws > 0) continue; // the door goes there
        const win = new THREE.PlaneGeometry(1.0, 0.9);
        win.rotateY(h.side > 0 ? -Math.PI / 2 : Math.PI / 2);
        win.translate(fx, y0 + fl + 0.2, z + ws * h.hs * 1.1);
        windows.push(win);
      }
      const door = new THREE.BoxGeometry(0.08, 2.0, 1.1);
      door.translate(fx, y0 + 1.0, z + 0.55 * h.hs);
      trim.push(door);
      // Christmas lights along the gable end that faces the street and along its eaves
      const gx = h.x - h.side * (h.hx + over + 0.05);
      const top = new THREE.Vector3(gx, y0 + h.wall + h.roof, z);
      line(new THREE.Vector3(gx, y0 + h.wall, z - w), top, 0.45);
      line(top, new THREE.Vector3(gx, y0 + h.wall, z + w), 0.45);
      line(new THREE.Vector3(gx, y0 + h.wall - 0.1, z - w), new THREE.Vector3(h.x + h.side * (h.hx + over), y0 + h.wall - 0.1, z - w), 0.6);
    }

    // strings across the street between the house fronts, every so often
    const fronts = HOUSES.filter((h) => Math.abs(h.x) - h.hx < SQUARE.half + 3);
    for (let s = fronts.length ? Math.min(...fronts.map((h) => h.s)) : 1880; s < 2070; s += 11) {
      if (s > SQUARE.s0 - 2 && s < SQUARE.s1 + 2) continue;
      const z = -s, xl = -STREET - 0.5, xr = STREET + 0.5;
      const yl = baseHeight(xl, z) + 5.2, yr = baseHeight(xr, z) + 5.2;
      line(new THREE.Vector3(xl, yl, z), new THREE.Vector3(xr, yr, z), 0.55, 1.1);
      for (const x of [xl, xr]) {
        const pole = new THREE.CylinderGeometry(0.06, 0.08, 5.4, 5);
        pole.translate(x, baseHeight(x, z) + 2.6, z);
        trim.push(pole);
      }
    }

    // the big tree in the square: stacked cones, lights spiralling round, a star on top
    const t = TOWN_TREE, ty = baseHeight(t.x, -t.s);
    const tree: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 4; i++) {
      const r = t.r * 1.5 * (1 - i * 0.2), hh = t.h * 0.42;
      const cone = new THREE.ConeGeometry(r, hh, 9);
      cone.translate(t.x, ty + 1 + i * t.h * 0.2 + hh / 2, -t.s);
      tree.push(cone);
    }
    const trunk = new THREE.CylinderGeometry(0.35, 0.45, 1.6, 7);
    trunk.translate(t.x, ty + 0.8, -t.s);
    trim.push(trunk);
    for (let i = 0; i < 260; i++) {
      const f = i / 260, a = f * Math.PI * 2 * 9;
      const yy = 1.4 + f * (t.h - 1.6), rr = t.r * 1.55 * (1 - f * 0.92) + 0.08;
      bulb(t.x + Math.cos(a) * rr, ty + yy, -t.s + Math.sin(a) * rr, i);
    }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), new THREE.MeshBasicMaterial({ color: '#ffd34a' }));
    star.position.set(t.x, ty + t.h + 0.9, -t.s);
    star.scale.set(1, 1.3, 0.4);
    this.group.add(star);
    // lights strung round the square on low posts
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2, R = 11;
      const p0 = new THREE.Vector3(t.x + Math.cos(a0) * R, 0, -t.s + Math.sin(a0) * R), p1 = new THREE.Vector3(t.x + Math.cos(a1) * R, 0, -t.s + Math.sin(a1) * R);
      p0.y = baseHeight(p0.x, p0.z) + 2.4; p1.y = baseHeight(p1.x, p1.z) + 2.4;
      line(p0, p1, 0.5, 0.35);
      const pole = new THREE.CylinderGeometry(0.05, 0.06, 2.5, 5);
      pole.translate(p0.x, p0.y - 1.2, p0.z);
      trim.push(pole);
    }

    const M = (c: string) => new THREE.MeshLambertMaterial({ color: c });
    const add = (geos: THREE.BufferGeometry[], mat: THREE.Material, shadow = true) => {
      if (!geos.length) return;
      const m = new THREE.Mesh(mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)))!, mat);
      m.castShadow = shadow; m.receiveShadow = true;
      this.group.add(m);
    };
    walls.forEach((g, i) => add(g, M(WALLS[i])));
    add(roofs, M('#f4f1ff'));
    add(trim, M('#3a2a3e'));
    add(tree, new THREE.MeshLambertMaterial({ color: '#1f4a3a', flatShading: true }));
    add(windows, new THREE.MeshBasicMaterial({ color: '#ffc870' }), false);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(bulbPos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(bulbCol, 3));
    g.setAttribute('phase', new THREE.Float32BufferAttribute(bulbPhase, 1));
    this.lights = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { time: { value: 0 }, night: { value: 0 }, scale: { value: 420 * pixelRatio } },
      vertexShader: `attribute vec3 color; attribute float phase; uniform float time; uniform float scale; uniform float night;
        varying vec3 vCol; varying float vB;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float size = mix(0.38, 0.9, night);
          gl_PointSize = clamp(size * scale / max(1.0, -mv.z), 1.5, 90.0);
          vCol = color;
          vB = 0.6 + 0.4 * sin(time * (1.3 + fract(phase) * 1.7) + phase);
        }`,
      fragmentShader: `uniform float night; varying vec3 vCol; varying float vB;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float core = smoothstep(mix(0.85, 0.36, night), mix(0.6, 0.2, night), d);
          float halo = exp(-d * d * 4.0) * night * 0.8;
          float a = max(core, halo) * mix(0.75 + 0.25 * vB, vB, night);
          gl_FragColor = vec4(vCol * (1.2 + night * 0.8), a);
          #include <colorspace_fragment>
        }`,
    });
    const pts = new THREE.Points(g, this.lights);
    pts.frustumCulled = false;
    this.group.add(pts);
  }

  update(t: number, night: number): void {
    this.lights.uniforms.time.value = t;
    this.lights.uniforms.night.value = night;
  }
}
