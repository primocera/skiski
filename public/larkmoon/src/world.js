// The world: three lands in a row, one coordinate system. Each land is built in short slices while the hero is still far away, shown
// when it is complete, and given back when he is long gone. Everything the player does happens in world coordinates.
import * as THREE from 'three';
import { IN, TURN, LAYOUT, REGION, LANDS, BORDER, QUALITY, bakeLands, inLand, asLand, landAt, landDist, regionOf, setRegion, smooth } from './shared.js';
import './regions/toad.js'; import { HC, farCastle, HAZE } from './regions/hang.js';
import { canvas, Kit } from './world/util.js';
import { createGround, createWater, createLake, paintGround, sample } from './world/ground.js';
import { createGrass } from './world/grass.js';
import { placeTrees, createTrees } from './world/trees.js';
import { createProps, propMaterial, setRing } from './world/props.js';
import { createSky } from './world/sky.js';

const WANT = 190, KEEP = 262, HURRY = 48; // metres: start building, throw away, finish at once whatever it costs
function* paintMinimap(trees) { // 512 px over [-128, 128] metres round the middle of the land, north up
  const [c, g] = canvas(512), img = g.createImageData(512, 512), s = [0, 0, 0, 0], X = v => (v + 128) * 2;
  for (let j = 0; j < 512; j++) { for (let i = 0; i < 512; i++) { sample(i / 2 - 128, j / 2 - 128, s); const k = (j * 512 + i) * 4; img.data[k] = s[0] * 0.92 + 8; img.data[k + 1] = s[1] * 0.92 + 8; img.data[k + 2] = s[2] * 0.92 + 8; img.data[k + 3] = 255; } if (j % 48 === 47) yield; }
  g.putImageData(img, 0, 0); yield;
  const dot = (x, z, r, f, st) => { g.beginPath(); g.arc(X(x), X(z), r * 2, 0, 6.3); g.fillStyle = f; g.fill(); if (st) { g.strokeStyle = st; g.lineWidth = 2; g.stroke(); } };
  if (REGION.map) { yield* REGION.map(g, dot, X, trees); return c; }
  const L = LAYOUT; dot(L.pond.x, L.pond.z, L.pond.r - 1, '#4fb6d8', '#e8dcae');
  for (const t of trees) { const r = t.kind === 'bush' ? 0.9 : 2.7 * t.s; dot(t.x + 0.6, t.z + 0.6, r, 'rgba(20,50,30,.35)'); dot(t.x, t.z, r, t.day); dot(t.x - r * 0.25, t.z - r * 0.25, r * 0.5, 'rgba(255,255,200,.22)'); }
  for (const [i, h] of L.cottages.entries()) { g.save(); g.translate(X(h.x), X(h.z)); g.rotate(-h.ry); g.fillStyle = ['#c8553d', '#3f8f93', '#b8693f'][i]; g.fillRect(-6, -5, 12, 10); g.strokeStyle = '#5a3422'; g.lineWidth = 1.5; g.strokeRect(-6, -5, 12, 10); g.restore(); }
  dot(L.windmill.x, L.windmill.z, 3.6, '#c8553d', '#fff1d6');
  for (let i = 0; i < 11; i++) { const a = (i + 0.5) / 11 * 6.283 + Math.PI / 2; dot(L.arena.x + Math.cos(a) * 16.5, L.arena.z + Math.sin(a) * 16.5, 1.1, '#5f6468', '#dfe6e4'); }
  return c;
}

const breathe = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
export function createWorld(scene, renderer, camera, first) {
  bakeLands(); setRegion(first); const sky = createSky(scene, renderer), target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });
  const lands = LANDS.map((d, i) => ({ d, i, id: d.id, state: 0, root: null, live: null, colliders: [] })); // state: 0 not there, 1 being built, 2 there
  let job = null, tick = 0, live = false, rush = false; const warmed = [];

  // ---------- building ----------
  function* scenery(l) { // runs in the land's own coordinates
    const d = l.d, root = l.root, colliders = l.colliders; l.at = 'paint'; yield* paintGround(); l.at = 'place trees'; const trees = placeTrees(colliders); yield;
    l.at = 'props'; l.props = yield* createProps(root, colliders); yield; l.at = 'ground'; l.tex = yield* createGround(root); l.at = 'ground texture'; renderer.initTexture(l.tex); yield; l.at = 'trees'; yield* createTrees(root, trees);
    l.at = 'extra'; d.extra?.(root, sky); yield; if (d.water !== undefined) createLake(root, sky, d.water); else if (LAYOUT.pond) createWater(root, sky); yield;
    l.at = 'grass'; l.grass = yield* createGrass(root, colliders); l.at = 'flies'; yield* sky.flies(root); l.at = 'map'; l.map = yield* paintMinimap(trees);
    for (const c of colliders) { c.x += d.ox; c.z += d.oz; }
  }
  function* build(l) {
    l.state = 1; l.colliders = []; l.root = new THREE.Group(); l.root.position.set(l.d.ox, 0, l.d.oz); l.root.updateMatrixWorld(); l.live = new THREE.Group(); l.at = 'start';
    const s = scenery(l); while (!inLand(l.d, () => s.next()).done) yield;
    join(l); if (world.content) yield* open(l);
    if (live && !rush) yield* warm(l); show(l);
  }
  function* open(l) { l.at = 'people'; const c = world.content.open(l); while (!asLand(l.d, () => c.next()).done) yield; }
  /** programs, buffers and textures go to the graphics chip bit by bit, before anything is seen */
  function* warm(l) {
    const list = []; for (const g of [l.root, l.live]) g.traverse(o => { if ((o.isMesh || o.isPoints) && !o.isSkinnedMesh) list.push(o); });
    l.at = 'compile'; const old = renderer.getRenderTarget(), wait = [], known = new Set(); let left = 0;
    for (const g of [l.root, ...l.bodies || []]) { const parts = []; g.traverse(o => { if (o.isMesh || o.isPoints) parts.push(o); }); for (const o of parts) { // one kind of material at a time
      const key = o.material.uuid + !!o.isInstancedMesh + !!o.isSkinnedMesh + !!o.instanceColor + o.receiveShadow; if (known.has(key)) continue; known.add(key); l.at = 'compile ' + (o.name || o.material.name || o.material.type) + (o.isSkinnedMesh ? ' rig' : o.isInstancedMesh ? ' inst' : ''); if (rush) return;
      renderer.setRenderTarget(target); const p = renderer.compileAsync(o, camera, scene); renderer.setRenderTarget(old); left++; wait.push(p.then(() => { left--; }, () => { left--; })); yield; } }
    while (left && !rush) yield 1;
    l.list = list.map(m => [m, m.visible]); for (const m of list) m.visible = false; scene.add(l.root, l.live); let bytes = 0, many = 0; const sent = new Set(); l.at = 'upload';
    for (const m of list) {
      if (rush) return; const g = m.geometry, r = g.drawRange; if (sent.has(g)) continue; sent.add(g); const s = [m, m.frustumCulled, r.start, r.count]; m.visible = true; m.frustumCulled = false; g.setDrawRange(0, 3); warmed.push(s); m.userData.lim ??= 330;
      for (const k in g.attributes) bytes += g.attributes[k].array.byteLength; if (bytes > 5e5 || ++many > 8) { bytes = many = 0; yield 1; }
    }
    yield 1; yield 1;
  }
  function cool() { for (const [m, f, a, n] of warmed) { m.frustumCulled = f; m.geometry.setDrawRange(a, n); m.visible = false; } warmed.length = 0; }
  function show(l) {
    cool(); for (const [m, v] of l.list || []) m.visible = v; l.list = null; const v = new THREE.Vector3(); l.cull = []; scene.add(l.root, l.live); l.root.updateMatrixWorld(true);
    l.root.traverse(o => { if (!o.isMesh && !o.isPoints) return; if (o.userData.grass || o.userData.lim === 0) { o.visible = false; return; } if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); } else if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere; v.copy(s.center).applyMatrix4(o.matrixWorld); l.cull.push({ m: o, x: v.x, z: v.z, r: s.radius, lim: o.userData.lim || 330, haze: !(o.userData.lim >= 330) }); });
    l.state = 2; tick = 0; join();
  }
  /** all things one can bump into, of every land that is there (`plus` one that is about to be) */
  function join(plus) { world.colliders = lands.filter(l => l.state === 2 || l === plus).flatMap(l => l.colliders); }
  function drop(l) {
    if (job && job.l === l) job = null; cool(); if (l.state && world.content) asLand(l.d, () => world.content.close(l)); l.root.removeFromParent(); l.live.removeFromParent(); l.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); });
    l.root.traverse(o => { if (o.isMesh && o.material.userData.own) o.material.dispose(); }); l.tex?.dispose(); Object.assign(l, { state: 0, root: null, live: null, tex: null, props: null, grass: null, map: null, cull: null, bodies: null, colliders: [] }); join();
  }
  function finish(l) { if (!job || job.l !== l) { if (job) { const o = job; rush = true; while (!o.it.next().done); job = null; } job = { l, it: build(l) }; } rush = true; while (!job.it.next().done); rush = false; job = null; }

  // ---------- the castle, seen from far away ----------
  const far = up => { const k = new Kit(); farCastle(k, up); return k.build(); }; let stands = TURN.k > .5; const ghost = new THREE.Mesh(far(stands), propMaterial(null, HAZE)), at = new THREE.Vector3(HC.x, HC.y, HC.z + regionOf('hang').oz), to = new THREE.Vector3(); ghost.frustumCulled = false; scene.add(ghost);
  function mirage(cam) { // drawn nearer and smaller than it is, which looks the same and keeps it in front of the painted hills; from very far it hangs a little higher, over the trees
    const l = lands[2], d = Math.hypot(at.x - cam.x, at.z - cam.z), near = l.state === 2 && d < 250; ghost.visible = !near; l.near = near; if (near) return; if (TURN.k > .5 !== stands) { stands = !stands; ghost.geometry.dispose(); ghost.geometry = far(stands); } ghost.rotation.z = stands ? Math.PI : 0; at.y = stands ? 44 : HC.y;
    to.copy(at); to.y += 24 * smooth(250, 420, d); to.sub(cam); const s = Math.min(1, 235 / to.length()); ghost.position.copy(cam).addScaledVector(to, s); ghost.scale.setScalar(s);
  }

  const world = {
    colliders: [], lands, sun: sky.sun, content: null, stats: { slow: {}, slices: 0, built: 0 }, get busy() { return job ? job.l.id : null; },
    setRingLit: setRing, land: id => lands.find(l => l.id === id),
    /** one more thing to bump into, in world coordinates */
    solid(id, o) { const l = world.land(id); l.colliders.push(o); join(l); },
    /** the painted maps of the lands that are there, each with its middle and the strip that is its own */
    maps() { return lands.filter(l => l.map && l.state === 2).map(l => ({ canvas: l.map, x: l.d.ox, z: l.d.oz, z0: l.i < BORDER.length ? Math.max(BORDER[l.i], l.d.oz - 128) : l.d.oz - 128, z1: l.i ? Math.min(BORDER[l.i - 1], l.d.oz + 128) : l.d.oz + 128 })); },
    /** the first land and what can be seen from it, behind the loading picture */
    async boot(z) { let t = performance.now(); for (const l of [...lands].sort((a, b) => landDist(a.i, z) - landDist(b.i, z))) if (landDist(l.i, z) < WANT) { for (const _ of build(l)) if (performance.now() - t > 40) { await breathe(); t = performance.now(); } } live = true; },
    /** people, creatures and quests move into the lands that were built before the game was there */
    settle(content) { world.content = content; for (const l of lands) if (l.state === 2) for (const _ of open(l)); },
    exposure(v) { if (v !== undefined) renderer.toneMappingExposure = v; return renderer.toneMappingExposure; },
    compile(o) { const old = renderer.getRenderTarget(); renderer.setRenderTarget(target); const p = renderer.compileAsync(o, camera, scene); renderer.setRenderTarget(old); return p; },
    update(dt, player, camera, budget = 4) {
      if (IN.on) return; // nobody can see the lands from the hall
      if (camera.far < 900) { camera.far = 900; camera.updateProjectionMatrix(); }
      cool(); let next = null; for (const l of lands) { const d = landDist(l.i, player.z); if (d > KEEP && l.state) drop(l); else if (l.state < 2 && d < HURRY) { finish(l); } else if (!l.state && d < WANT && (!next || d < landDist(next.i, player.z))) next = l; }
      if (!job && next) job = { l: next, it: build(next) };
      if (job) { // a few milliseconds a picture
        const t0 = performance.now(); let t = t0, r; do { r = job.it.next(); const n = performance.now(); { job.n = job.at === job.l.at ? job.n + 1 : 0; job.at = job.l.at; const k = job.l.id + ' ' + job.at + ' ' + job.n, s = world.stats.slow; if (n - t > (s[k] || 0)) s[k] = +(n - t).toFixed(1); } t = n; } while (!r.done && !r.value && t - t0 < budget); world.stats.slices++; if (r.done) { job = null; world.stats.built++; }
      }
      sky.update(player, camera); const c = camera.position, far = scene.fog.far; mirage(c); const look = tick-- <= 0; if (look) tick = 5;
      for (const l of lands) { if (l.state !== 2) continue; const near = landDist(l.i, c.z) < 70, close = landDist(l.i, c.z) < 45; l.props.update(dt, near); l.root?.userData.sort?.(camera); if (near || l.close) l.grass(c); l.close = near;
        if (look) for (const o of l.cull) o.m.visible = Math.hypot(o.x - c.x, o.z - c.z) - o.r < (o.haze ? Math.min(o.lim, far) : o.lim) && (l.i !== 2 || o.m.name !== 'castle' || l.near) && !(o.m.name === (close ? 'plain' : 'tile')); }
    },
  };
  return world;
}
