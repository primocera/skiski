// What the wild looks like besides its snow: grey rock faces under the cliff bands, snow curls on the
// cornices, boulders, black diamond signs at the top of the big hits, a log cabin and the frozen lake.
import * as THREE from 'three';
import { baseHeight } from './terrain';
import { HITS, LAKE, type Hit } from './wild';
import { BOULDERS, CABIN } from './course';

const S = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** A fixed bumpiness, -1..1, so the rock looks the same every time. */
const bump = (i: number, j: number) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

/** A point of a hit's line: v along it, u across it (down the hill). */
const at = (f: Hit, v: number, u: number): [number, number] => [f.x + f.dx * v + f.nx * u, f.s + f.ds * v + f.ns * u];
const fade = (f: Hit, v: number) => S(v / f.taper) * S((f.len - v) / f.taper);

/** Things sorted into blocks about 100 m square, so each block is its own mesh (culled on its own). */
function blocks<T extends { x: number; s: number }>(list: T[]): T[][] {
  const m = new Map<number, T[]>();
  for (const p of list) {
    const k = Math.floor(p.s / 100) * 64 + Math.floor(p.x / 100) + 32;
    let b = m.get(k);
    if (!b) m.set(k, (b = []));
    b.push(p);
  }
  return [...m.values()];
}

/** Rows of points across each hit, joined into one mesh. */
function strips(hits: Hit[], us: number[], point: (f: Hit, v: number, k: number, x: number, s: number) => number | null, step: number): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  for (const f of hits) {
    const v0 = f.taper * 0.5, v1 = f.len - f.taper * 0.5, n = Math.max(2, Math.round((v1 - v0) / step));
    const base = pos.length / 3;
    for (let j = 0; j <= n; j++) {
      const v = v0 + ((v1 - v0) * j) / n;
      us.forEach((u, k) => {
        const [x, s] = at(f, v, u);
        const y = point(f, v, k, x, s) ?? baseHeight(x, -s) - 0.3;
        pos.push(x, y, -s);
      });
    }
    const m = us.length;
    for (let j = 0; j < n; j++) for (let k = 0; k < m - 1; k++) {
      const a = base + j * m + k, b = a + 1, c = a + m, d = c + 1;
      // the front faces up, whichever side of the line is downhill
      if (f.nx * f.ds - f.dx * f.ns < 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** The rock face of each cliff band: just proud of the steep snow, knobbly, fading out at the ends. One mesh a band. */
function rockFaces(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: '#6e6990', flatShading: true });
  const us = [-0.6, 0, 0.6, 1.2, 1.8, 2.4, 3.1];
  for (const cliff of HITS.filter((f) => f.kind === 'cliff')) {
    const geo = strips([cliff], us, (f, v, k, x, s) => {
      const w = fade(f, v);
      const edge = k === 0 || k === us.length - 1;
      const out = edge ? -0.25 : (0.25 + 0.45 * Math.abs(bump(Math.round(v * 2), k))) * Math.min(1, w * 1.6);
      return baseHeight(x, -s) + out - (w < 0.35 ? 0.4 : 0);
    }, 1.4);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}

/** The curl of wind-blown snow along each cornice's lip. One mesh a cornice. */
function cornices(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: '#f4f1ff', flatShading: true, side: THREE.DoubleSide });
  // over the lip and a little out past it, then tucked back under
  const us = [-1.5, -0.4, 0.4, 1.1, 0.6];
  const lift = [0, 0.3, 0.35, 0.05, -0.55];
  for (const cornice of HITS.filter((f) => f.kind === 'cornice')) {
    const geo = strips([cornice], us, (f, v, k, x, s) => {
      const w = fade(f, v);
      if (w < 0.3) return null;
      if (k === 0) return baseHeight(x, -s) - 0.05;
      const [lx, ls] = at(f, v, 0);
      return baseHeight(lx, -ls) + lift[k] * w;
    }, 1.5);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    g.add(mesh);
  }
  return g;
}

/** The boulders, a pair of instanced meshes (rock and snow cap) for each block. */
function boulders(): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = new THREE.MeshLambertMaterial({ color: '#77719f', flatShading: true });
  const capMat = new THREE.MeshLambertMaterial({ color: '#f6f3ff', flatShading: true });
  const d = new THREE.Object3D();
  for (const list of blocks(BOULDERS)) {
    const rock = new THREE.InstancedMesh(geo, rockMat, list.length);
    const cap = new THREE.InstancedMesh(geo, capMat, list.length);
    list.forEach((b, i) => {
      const y = baseHeight(b.x, -b.s);
      d.position.set(b.x, y + b.h * 0.35, -b.s);
      d.scale.set(b.r * 1.05, b.h * 0.72, b.r * 0.95);
      d.rotation.set(0.3 * (i % 3), i * 1.7, 0.2);
      d.updateMatrix();
      rock.setMatrixAt(i, d.matrix);
      d.position.y = y + b.h * 0.64;
      d.scale.set(b.r * 0.85, b.h * 0.28, b.r * 0.75);
      d.updateMatrix();
      cap.setMatrixAt(i, d.matrix);
    });
    rock.computeBoundingSphere(); cap.computeBoundingSphere();
    rock.castShadow = cap.castShadow = rock.receiveShadow = true;
    g.add(rock, cap);
  }
  return g;
}

/** A black diamond on a post at the top of each big hit: experts only. */
function signs(): THREE.Group {
  const spots: { x: number; s: number; yaw: number }[] = [];
  for (const f of HITS) {
    let p: [number, number] | null = null;
    if (f.kind === 'cliff' || f.kind === 'cornice') p = at(f, -2, -f.up - 3);
    else if (f.kind === 'spine') p = at(f, -4, -f.up - 2);
    else if (f.kind === 'pillows') p = [f.domes[0].x - f.dx * 9 - f.ds * 5, f.domes[0].s - f.ds * 9 + f.dx * 5];
    // facing the way you come in from (up the hill from the hit)
    if (p) spots.push({ x: p[0], s: p[1], yaw: Math.atan2(-f.nx, -f.ns) });
  }
  const g = new THREE.Group();
  const postGeo = new THREE.BoxGeometry(0.12, 2.4, 0.12), boardGeo = new THREE.BoxGeometry(0.95, 0.95, 0.05), diamondGeo = new THREE.BoxGeometry(0.5, 0.5, 0.07);
  const postMat = new THREE.MeshLambertMaterial({ color: '#3b3355' }), boardMat = new THREE.MeshLambertMaterial({ color: '#f2c94c' }), diamondMat = new THREE.MeshLambertMaterial({ color: '#15131f' });
  const d = new THREE.Object3D();
  for (const list of blocks(spots)) {
    const n = list.length;
    const post = new THREE.InstancedMesh(postGeo, postMat, n), board = new THREE.InstancedMesh(boardGeo, boardMat, n), diamond = new THREE.InstancedMesh(diamondGeo, diamondMat, n);
    list.forEach((p, i) => {
      const y = baseHeight(p.x, -p.s);
      d.rotation.set(0, p.yaw, 0);
      d.position.set(p.x, y + 1.2, -p.s); d.updateMatrix(); post.setMatrixAt(i, d.matrix);
      d.position.y = y + 2.2; d.updateMatrix(); board.setMatrixAt(i, d.matrix);
      d.rotation.set(0, p.yaw, Math.PI / 4); d.updateMatrix(); diamond.setMatrixAt(i, d.matrix);
    });
    for (const m of [post, board, diamond]) m.computeBoundingSphere();
    post.castShadow = board.castShadow = true;
    g.add(post, board, diamond);
  }
  return g;
}

/** A log cabin with a snowy roof and a warm window, by the frozen lake. */
function cabin(): THREE.Group {
  const g = new THREE.Group();
  const c = CABIN, y = baseHeight(c.x, -c.s);
  const wood = new THREE.MeshLambertMaterial({ color: '#6b4636' });
  const walls = new THREE.Mesh(new THREE.BoxGeometry(c.hx * 2, c.wall + 1.2, c.hs * 2), wood);
  walls.position.y = (c.wall - 1.2) / 2; // sunk a little into the slope
  // a three-sided prism, ridge along the cabin, apex up
  const roofGeo = new THREE.CylinderGeometry(1, 1, c.hs * 2 + 0.8, 3, 1);
  roofGeo.rotateX(-Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, new THREE.MeshLambertMaterial({ color: '#f4f1ff', flatShading: true }));
  roof.scale.set((c.hx + 0.5) / 0.866, c.roof / 1.5, 1);
  roof.position.y = c.wall + c.roof / 3;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.6, 0.6), new THREE.MeshLambertMaterial({ color: '#4a3a44' }));
  chimney.position.set(c.hx * 0.45, c.wall + c.roof * 0.9, c.hs * 0.3);
  const glow = new THREE.MeshLambertMaterial({ color: '#ffcf7a', emissive: '#ffb347', emissiveIntensity: 0.9 });
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.05), glow);
  win.position.set(-c.hx * 0.4, c.wall * 0.55, -c.hs - 0.03);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.05), new THREE.MeshLambertMaterial({ color: '#3d2a24' }));
  door.position.set(c.hx * 0.35, 0.9, -c.hs - 0.03);
  walls.castShadow = roof.castShadow = chimney.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls, roof, chimney, win, door);
  // facing the lake
  g.rotation.y = Math.atan2(LAKE.x - c.x, -(LAKE.s - c.s)) + Math.PI;
  g.position.set(c.x, y, -c.s);
  return g;
}

function lake(): THREE.Mesh {
  const geo = new THREE.CircleGeometry(LAKE.R - 0.4, 48);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#a9d6ec', emissive: '#4a7d99', emissiveIntensity: 0.15 }));
  m.position.set(LAKE.x, baseHeight(LAKE.x, -LAKE.s) + 0.05, -LAKE.s);
  m.receiveShadow = true;
  return m;
}

export function buildWild(): THREE.Group {
  const g = new THREE.Group();
  g.add(rockFaces(), cornices(), boulders(), signs(), cabin(), lake());
  return g;
}
