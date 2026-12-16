// Rails and boxes on screen: steel rails on legs, boxes with a light top and pink edges, and the snow
// ramp or bump in front of each. The shapes come from rails.ts, so what you see is what you ride.
import * as THREE from 'three';
import { HILL_W, baseHeight } from './terrain';
import { LEAD_EDGE, LINES, leadHalfW, leadSpan, parkHeight, pointAt, type JibLine } from './rails';
import { tileOf, tileV } from './tracks';

const STEEL = new THREE.MeshLambertMaterial({ color: '#2b2858' });
const PINK = new THREE.MeshLambertMaterial({ color: '#ff8fb4' });
const TOP = new THREE.MeshLambertMaterial({ color: '#ece8ff' });
const R = 0.05; // rail tube radius

const up = new THREE.Vector3(0, 1, 0);
const fwd = new THREE.Vector3(0, 0, -1);

/** A mesh stretched from a to b: geometry built along +y (cylinders) or -z (boxes) of length 1. */
function along(geo: THREE.BufferGeometry, mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, axis: THREE.Vector3): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  const d = b.clone().sub(a);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(axis, d.clone().normalize());
  m.scale.set(1, 1, 1);
  if (axis === up) m.scale.y = d.length(); else m.scale.z = d.length();
  m.castShadow = true;
  return m;
}

/** Points along the top every metre or so, always including the kinks. */
function samples(l: JibLine): number[] {
  const ds: number[] = [];
  for (let i = 0; i < l.cum.length - 1; i++) {
    const n = Math.max(1, Math.round(l.cum[i + 1] - l.cum[i]));
    for (let k = 0; k < n; k++) ds.push(l.cum[i] + ((l.cum[i + 1] - l.cum[i]) * k) / n);
  }
  ds.push(l.length);
  return ds;
}

function buildRail(l: JibLine): THREE.Group {
  const g = new THREE.Group();
  const tube = new THREE.CylinderGeometry(R, R, 1, 8);
  const x = l.jib.x;
  const pts = l.s.map((s, i) => new THREE.Vector3(x, l.y[i] - R, -s));
  for (let i = 0; i < pts.length - 1; i++) g.add(along(tube, STEEL, pts[i], pts[i + 1], up));
  for (let i = 1; i < pts.length - 1; i++) {
    const knee = new THREE.Mesh(new THREE.SphereGeometry(R, 8, 6), STEEL);
    knee.position.copy(pts[i]);
    g.add(knee);
  }
  // pink caps on both ends
  const cap = new THREE.CylinderGeometry(R * 1.25, R * 1.25, 1, 8);
  const a = pts[0], b = pts[pts.length - 1];
  const da = pts[1].clone().sub(a).normalize(), db = b.clone().sub(pts[pts.length - 2]).normalize();
  g.add(along(cap, PINK, a, a.clone().addScaledVector(da, 0.25), up));
  g.add(along(cap, PINK, b.clone().addScaledVector(db, -0.25), b, up));
  // legs down to the snow every few metres, on a pink foot
  const n = Math.max(2, Math.round(l.length / 3.5) + 1);
  const leg = new THREE.BoxGeometry(0.06, 1, 0.06);
  const foot = new THREE.BoxGeometry(0.42, 0.06, 0.24);
  for (let k = 0; k < n; k++) {
    const p = pointAt(l, 0.35 + ((l.length - 0.7) * k) / (n - 1));
    const gy = baseHeight(x, p.z);
    g.add(along(leg, STEEL, new THREE.Vector3(x, gy - 0.1, p.z), new THREE.Vector3(x, p.y - R, p.z), up));
    const f = new THREE.Mesh(foot, PINK);
    f.position.set(x, gy + 0.02, p.z);
    f.castShadow = true;
    g.add(f);
  }
  return g;
}

function buildBox(l: JibLine): THREE.Group {
  const g = new THREE.Group();
  const hw = l.jib.w / 2, x = l.jib.x;
  const top: number[] = [], side: number[] = [];
  const quad = (out: number[], a: number[], b: number[], c: number[], d: number[]) => out.push(...a, ...b, ...c, ...a, ...c, ...d);
  const ds = samples(l);
  const at = ds.map((d) => pointAt(l, d));
  for (let i = 0; i < at.length - 1; i++) {
    const p = at[i], q = at[i + 1];
    const lp = [x - hw, p.y, p.z], rp = [x + hw, p.y, p.z], lq = [x - hw, q.y, q.z], rq = [x + hw, q.y, q.z];
    quad(top, lp, rp, rq, lq);
    const bl = (z: number) => [x - hw, baseHeight(x - hw, z) - 0.1, z], br = (z: number) => [x + hw, baseHeight(x + hw, z) - 0.1, z];
    quad(side, bl(p.z), lp, lq, bl(q.z));
    quad(side, rp, br(p.z), br(q.z), rq);
  }
  // the two ends
  const e0 = at[0], e1 = at[at.length - 1];
  quad(side, [x - hw, baseHeight(x - hw, e0.z) - 0.1, e0.z], [x + hw, baseHeight(x + hw, e0.z) - 0.1, e0.z], [x + hw, e0.y, e0.z], [x - hw, e0.y, e0.z]);
  quad(side, [x + hw, baseHeight(x + hw, e1.z) - 0.1, e1.z], [x - hw, baseHeight(x - hw, e1.z) - 0.1, e1.z], [x - hw, e1.y, e1.z], [x + hw, e1.y, e1.z]);
  const mesh = (v: number[], mat: THREE.Material) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  };
  g.add(mesh(top, TOP), mesh(side, STEEL));
  // pink edges along the top
  const edge = new THREE.BoxGeometry(0.05, 0.05, 1);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < l.s.length - 1; i++) {
      const a = new THREE.Vector3(x + sx * hw, l.y[i] - 0.02, -l.s[i]), b = new THREE.Vector3(x + sx * hw, l.y[i + 1] - 0.02, -l.s[i + 1]);
      g.add(along(edge, PINK, a, b, fwd));
    }
  }
  return g;
}

/** The snow ramp or bump in front, in the snow's material (so tracks show on it too). */
function buildLead(l: JibLine, snow: THREE.Material[]): THREE.Mesh {
  const j = l.jib, [a, b] = leadSpan(j);
  const hw = leadHalfW(j) + LEAD_EDGE, nx = 10, ns = 16;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const tile = tileOf((a + b) / 2);
  for (let k = 0; k <= ns; k++) {
    const s = a + ((b - a - 1e-3) * k) / ns;
    for (let i = 0; i <= nx; i++) {
      const x = j.x - hw + (2 * hw * i) / nx;
      pos.push(x, parkHeight(x, -s) + 0.015, -s);
      uv.push((x + HILL_W / 2) / HILL_W, tileV(tile, s));
    }
  }
  for (let k = 0; k < ns; k++) for (let i = 0; i < nx; i++) {
    const p = k * (nx + 1) + i, q = p + 1, r = p + nx + 1, t = r + 1;
    idx.push(p, q, r, q, t, r);
  }
  // a ramp ends in a wall at the start of the box or rail; a bump goes back down to the snow
  if (j.lead === 'ramp') {
    const base = pos.length / 3, top = ns * (nx + 1);
    for (let i = 0; i <= nx; i++) {
      const x = pos[(top + i) * 3], z = pos[(top + i) * 3 + 2];
      pos.push(x, baseHeight(x, z) - 0.1, z);
      uv.push(uv[(top + i) * 2], uv[(top + i) * 2 + 1]);
    }
    for (let i = 0; i < nx; i++) idx.push(top + i, base + i, top + i + 1, top + i + 1, base + i, base + i + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, snow[tile]);
  m.receiveShadow = true;
  return m;
}

export function buildJibs(snow: THREE.Material[]): THREE.Group {
  const g = new THREE.Group();
  for (const l of LINES) {
    g.add(l.jib.type === 'box' ? buildBox(l) : buildRail(l));
    g.add(buildLead(l, snow));
  }
  return g;
}
