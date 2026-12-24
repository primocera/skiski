// Pictures for the menus, taken from the real 3D models on one sheet at start-up.
import * as THREE from 'three';
import { kitMat, toGeo } from './kit.js';
import { ITEMS, itemArrays } from './items.js';
import { RECIPES, dishGeo, carryGeo } from './food.js';

const T = 128, COLS = 10, where = {}; let url = '';
export function makeThumbs(renderer) {
  const list = [...Object.keys(RECIPES).map(r => ['d_' + r, dishGeo(r)]), ...Object.keys(RECIPES).map(r => ['b_' + r, carryGeo(r, 0)]), ...Object.keys(ITEMS).map(i => ['i_' + i, toGeo(itemArrays(i))])], rows = Math.ceil(list.length / COLS);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 0.01, 50), mat = kitMat({ side: THREE.DoubleSide }), sun = new THREE.DirectionalLight('#fff3da', 3.1), hemi = new THREE.HemisphereLight('#dcebff', '#c49a72', 1.9); sun.position.set(-1.4, 2.4, 1.8); sc.add(sun, hemi); sc.environment = renderer.userData.env; sc.environmentIntensity = 0.55;
  const old = renderer.getClearAlpha(), pr = renderer.getPixelRatio(), exp = renderer.toneMappingExposure; renderer.toneMappingExposure = 1.05; renderer.setPixelRatio(1); renderer.setSize(COLS * T, rows * T, false); renderer.setClearAlpha(0); renderer.setScissorTest(false); renderer.clear(); renderer.setScissorTest(true); renderer.autoClear = false; const m = new THREE.Mesh(undefined, mat); sc.add(m);
  list.forEach(([id, g], i) => {
    const cx = i % COLS, cy = Math.floor(i / COLS); where[id] = [cx, cy]; g.computeBoundingSphere(); m.geometry = g; const s = g.boundingSphere, wall = id.startsWith('i_') && ITEMS[id.slice(2)].layer === 'wall', food = id[1] === '_' && id[0] !== 'i', d = s.radius / Math.sin(11 * Math.PI / 180) * (food ? 0.93 : 0.9), e = wall ? 0.12 : food ? 0.72 : ITEMS[id.slice(2)]?.layer === 'rug' ? 0.9 : 0.42, a = wall ? 0.35 : 0.5;
    cam.position.set(s.center.x + Math.sin(a) * Math.cos(e) * d, s.center.y + Math.sin(e) * d, s.center.z + Math.cos(a) * Math.cos(e) * d); cam.lookAt(s.center); const y = (rows - 1 - cy) * T; renderer.setViewport(cx * T, y, T, T); renderer.setScissor(cx * T, y, T, T); renderer.render(sc, cam); if (id[0] === 'i') g.dispose();
  });
  const c = document.createElement('canvas'); c.width = COLS * T; c.height = rows * T; c.getContext('2d').drawImage(renderer.domElement, 0, 0); url = c.toDataURL('image/png');
  renderer.setScissorTest(false); renderer.autoClear = true; renderer.setClearAlpha(old); renderer.setPixelRatio(pr); renderer.toneMappingExposure = exp; mat.dispose();
  const st = document.createElement('style'); st.textContent = `.pic{background-image:url(${url});background-size:${COLS * 100}% ${rows * 100}%;aspect-ratio:1;display:block}`; document.head.append(st); makeThumbs.rows = rows;
}
export const pic = (id, cls = '') => { const [x, y] = where[id] || [0, 0]; return `<i class="pic ${cls}" style="background-position:${x / (COLS - 1) * 100}% ${y / (makeThumbs.rows - 1) * 100}%"></i>`; };
