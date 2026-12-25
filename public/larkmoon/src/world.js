import * as THREE from 'three';
import { LAYOUT, REGION, setRegion } from './shared.js';
import './regions/mere.js'; import './regions/heights.js'; import './regions/toad.js'; import './regions/hang.js';
import { canvas } from './world/util.js';
import { createGround, createWater, createLake, paintGround, sample } from './world/ground.js';
import { createGrass } from './world/grass.js';
import { placeTrees, createTrees } from './world/trees.js';
import { createProps } from './world/props.js';
import { createSky } from './world/sky.js';

function paintMinimap(trees) { // 512 px over [-128, 128] metres, north up
  const [c, g] = canvas(512), img = g.createImageData(512, 512), s = [0, 0, 0, 0], X = v => (v + 128) * 2;
  for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) { sample(i / 2 - 128, j / 2 - 128, s); const k = (j * 512 + i) * 4; img.data[k] = s[0] * 0.92 + 8; img.data[k + 1] = s[1] * 0.92 + 8; img.data[k + 2] = s[2] * 0.92 + 8; img.data[k + 3] = 255; }
  g.putImageData(img, 0, 0);
  const dot = (x, z, r, f, st) => { g.beginPath(); g.arc(X(x), X(z), r * 2, 0, 6.3); g.fillStyle = f; g.fill(); if (st) { g.strokeStyle = st; g.lineWidth = 2; g.stroke(); } };
  if (REGION.map) { REGION.map(g, dot, X, trees); return c; }
  const L = LAYOUT; dot(L.pond.x, L.pond.z, L.pond.r - 1, '#4fb6d8', '#e8dcae');
  for (const t of trees) { const r = t.kind === 'bush' ? 0.9 : 2.7 * t.s; dot(t.x + 0.6, t.z + 0.6, r, 'rgba(20,50,30,.35)'); dot(t.x, t.z, r, t.day); dot(t.x - r * 0.25, t.z - r * 0.25, r * 0.5, 'rgba(255,255,200,.22)'); }
  dot(L.gate.x, L.gate.z, 2.4, '#8f93a0', '#bfefff');
  for (const [i, h] of L.cottages.entries()) { g.save(); g.translate(X(h.x), X(h.z)); g.rotate(-h.ry); g.fillStyle = ['#c8553d', '#3f8f93', '#b8693f'][i]; g.fillRect(-6, -5, 12, 10); g.strokeStyle = '#5a3422'; g.lineWidth = 1.5; g.strokeRect(-6, -5, 12, 10); g.restore(); }
  dot(L.windmill.x, L.windmill.z, 3.6, '#c8553d', '#fff1d6');
  for (let i = 0; i < 11; i++) { const a = (i + 0.5) / 11 * 6.283 + Math.PI / 2; dot(L.arena.x + Math.cos(a) * 16.5, L.arena.z + Math.sin(a) * 16.5, 1.1, '#5f6468', '#dfe6e4'); }
  return c;
}

const breathe = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
export function createWorld(scene, renderer, first) {
  setRegion(first); const sky = createSky(scene, renderer); let root = null, props = null, grass = null, tex = null;
  const world = {
    colliders: [], minimap: null, sun: sky.sun, root: null,
    setRingLit(k) { props.ring.value = k; },
    update(dt, player, camera) {
      if (camera.far < 900) { camera.far = 900; camera.updateProjectionMatrix(); }
      sky.update(player, camera); props.update(dt); grass(camera.position);
    },
    // Building takes a second or two on a phone, so it is cut into steps: `pause` lets the loading picture move in between.
    * steps() {
      const old = root; root = world.root = new THREE.Group(); scene.add(root); const colliders = world.colliders = [];
      if (old) { free(old); tex.dispose(); } sky.setRegion(); yield; paintGround(); yield;
      const trees = placeTrees(colliders); props = createProps(root, colliders); yield;
      tex = createGround(root); createTrees(root, trees); REGION.extra?.(root, sky); yield; if (REGION.water !== undefined) createLake(root, sky, REGION.water); else if (LAYOUT.pond) createWater(root, sky);
      grass = createGrass(root, colliders); yield; world.minimap = paintMinimap(trees);
    },
    async load(id) { setRegion(id); for (const _ of world.steps()) await breathe(); },
  };
  for (const _ of world.steps());
  return world;
}
// Geometry and instance buffers go back to the GPU at once; materials are shared by all regions and stay compiled.
function free(group) { group.removeFromParent(); group.traverse(o => { if (o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); }); }
