// While she runs down the hills he goes on getting up behind them. He is still drawn by his own land (waking.js, 'rising'), with a camera moved by `off`, before the hills are drawn over it.
// So nothing changes about him when she passes from his chest onto the hills: the same face in the same place of the picture, and it only grows from there.
import * as THREE from 'three';
import { riseAt } from './giant.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, FACE = [.6, -45.6];
export function createBehind(scene, camera, lands) {
  const off = new THREE.Vector3(), rel = new THREE.Vector3(), rel0 = new THREE.Vector3(), low = new THREE.Vector3(), Z = new THREE.Vector3(), P = new THREE.Vector3(), eye = new THREE.PerspectiveCamera(), F = new THREE.Vector3(), Y = new THREE.Vector3(); let n = 0, high = 0, y0 = 0, chest = null, t = 0, r0 = 0, south = null, gone = false;
  const melt = v => { lands.of('hills').uniforms.uMelt.value = v; };
  const cool = v => { lands.of('hills').uniforms.uCool.value = v; };
  const sheets = v => { for (const m of lands.of('hills')?.deep || []) m.visible = v; }; // the dark mist of the hills would lie on his bright cloud
  const api = { on: false, get t() { return t; }, off,
    // was: where the camera stood in his land a moment ago; now it stands at the same view of her in the hills
    start(was, p) { off.copy(camera.position).sub(was); rel0.copy(off).sub(p); low.copy(p); t = 0; high = rel0.y; y0 = null; api.on = true; sheets(false); melt(1); cool(1); gone = false; r0 = lands.of('fog').uniforms.uRise.value; if (!south) { south = []; chest = []; const g = lands.stageOf('fog'), c = new THREE.Vector3(); g.traverse(m => { const s = m.isMesh && m.frustumCulled && (m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere); if (s && c.copy(s.center).z > 9) south.push(m); else if (s && s.center.z > -19) chest.push(m); }); } },
    stop() { if (api.on) { sheets(true); melt(0); cool(0); } api.on = false; },
    update(dt, p) { if (!api.on || gone) return; t += dt; cool(1 - ease(t, .3, 3.2)); const f = 1 - Math.exp(-dt * 2.2); low.x += (p.x - low.x) * f; low.y += (p.y - low.y) * f; low.z = p.z;
      const k = ease(t, .4, 9), far = mix(rel0.z, FACE[1] * -1 - 40, k); rel.set(mix(rel0.x, -FACE[0] + 1.5, ease(t, 0, 5)), high, far); off.copy(low).add(rel);
      const lift = 9 * ease(t, .5, 7) + 9 * ease(t, 5, 11), rise = mix(r0, 1, ease(t, 0, 6)), [fx, fy, fz] = riseAt(FACE[0], 14, FACE[1], rise, lift);
      // he may tower, but his face stays in the picture: how high he has to stand for that, as this camera looks
      if (camera.getWorldDirection(Z).z < -.6) { F.set(fx, fy, fz).add(off).applyMatrix4(camera.matrixWorldInverse); Y.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); const h = Math.tan(camera.fov * Math.PI / 360); y0 ??= F.y / (-F.z * h); const v = mix(y0, .60, ease(t, 0, 5)) * h, need = (-F.z * v - F.y) / (Y.y + Y.z * v); high += clamp(need, -9, 9) * (1 - Math.exp(-dt * 2.4)); rel.y = high; off.y = low.y + high; }
      P.copy(p).sub(off); P.z = Math.min(P.z, 14);
      lands.of('fog').hunt(dt, P, rise, lift); },
    draw(renderer) { const g = lands.stageOf('fog'), keep = scene.children.map(c => c.visible), fog = scene.fog, bg = scene.background; for (const c of scene.children) c.visible = c === g; const hid = t > 7 ? [...south, ...chest] : []; /* until then his belly reaches right up to her */ for (const m of hid) m.visible = false; scene.fog = g.fog; scene.background = null; if (camera.getWorldDirection(Z).z > .3 && !gone) { gone = true; sheets(true); melt(0); cool(0); } // the camera has turned round on his leg: from here on only the sky is needed
      const rest = gone ? g.children.flatMap(o => o.visible ? o.children : []).filter(c => c.visible && !c.isLight && c.renderOrder !== -5) : []; for (const c of rest) c.visible = false;
      eye.copy(camera); eye.position.sub(off); eye.updateMatrixWorld(); const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = !gone && n++ % 4 === 0; /* his shadows move slowly */ renderer.render(scene, eye); renderer.shadowMap.autoUpdate = auto; for (const c of rest) c.visible = true; for (const m of hid) m.visible = true; scene.children.forEach((c, i) => { c.visible = keep[i]; }); scene.fog = fog; scene.background = bg; },
  }; return api;
}
