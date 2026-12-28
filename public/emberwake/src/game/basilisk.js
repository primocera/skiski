// The basilisk of the Bone Wood: which of its five moves it chooses, its rage below half its life, the stony gaze and the fire in the air. foes.js asks here when a creature has `moves`.
import * as THREE from 'three';
const rnd = (a, b) => a + Math.random() * (b - a), MAX = 320;
export const BASILISK = { name: 'Basilisk', hp: 950, speed: 2.5, dmg: 34, see: 12, reach: 6.2, r: 1.9, h: 6, poise: 240, tell: 1.15, act: .25, rec: 1.6, shape: 'cone', range: 7.4, arc: 76, heavy: true, turn: 1.5, glow: .65, drop: ['root', 'herb', 'mushroom'], embers: 90,
  // `back`: it strikes behind itself. `gaze`: whoever looks at it at the end turns to stone for a moment. from, to: how far off she stands, cool: seconds until it may come again
  moves: { stamp: { anim: 2, shape: 'circle', ahead: 3.4, range: 3.5, dmg: 32, tell: 1.3, act: .25, rec: 1.9 }, tail: { anim: 3, back: true, shape: 'cone', range: 8.4, arc: 130, dmg: 28, tell: .95, act: .33, rec: 1.3 },
    fire: { anim: 4, flames: true, shape: 'cone', range: 12, arc: 50, dmg: 34, tell: 1.35, act: .85, rec: 2, from: 5, to: 11, cool: 8 }, gaze: { anim: 5, gaze: true, range: 13, dmg: 0, tell: 1.5, act: .4, rec: 1.2, from: 3, to: 12, cool: 17, stone: 1.5 } },
  mad: { speed: 1.3, quick: .8, roar: 1.15 } };
export function makeBasilisk(G, { go, anim }) {
  const { fx, audio, scene } = G, V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color(), list = []; let mesh = null;
  const flames = () => { if (mesh) return mesh; mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending }), MAX); mesh.name = 'basilisk fire'; mesh.frustumCulled = false; mesh.count = 0; mesh.setColorAt(0, C.set('#ffffff')); scene.add(mesh); return mesh; };
  return {
    // its next move, or null: the bite. false: it only turns round first
    pick(f, dist, front) { if (f.next !== undefined) { const n = f.next; f.next = undefined; return n; } // told from outside (tests)
      const m = f.d.moves, w = f.wait ||= { fire: G.T + 2, gaze: G.T + 6 }, may = k => dist > m[k].from && dist < m[k].to && G.T > w[k];
      if (front < -.1 && dist < m.tail.range - 1) return m.tail; if (front < .55) return false;
      if (may('gaze') && Math.random() < .5) { w.gaze = G.T + m.gaze.cool; if (!G.once.gaze) { G.once.gaze = 1; G.ui.toast('Its eyes light up. Look away!'); } return m.gaze; }
      if (may('fire')) { w.fire = G.T + m.fire.cool; return m.fire; } if (dist > f.d.reach + .5) return false; return dist < 5.4 && Math.random() < .5 ? m.stamp : null; },
    // half its life is gone: it rears, roars and changes its colour. True as long as it is busy with that
    rage(f) {
      if (!f.mad && f.hp < f.max * .5 && ['chase', 'rec', 'stagger'].includes(f.st)) { f.mad = true; f.poise = f.d.poise; go(f, 'feat'); f.m = null; anim(f, 'tell4', false, 1); audio.sfx('roarrootback', { pan: G.pan(f.p) }); G.shake(.5); f.a.dye(f.kind + 'R'); f.a.flash('#ffd060', .7); fx.dust(f.p); return; }
      if (f.mad && f.st === 'idle' && f.hp >= f.max * .95) { f.mad = false; f.a.dye(f.kind); } },
    roar(f) { if (f.t > f.d.mad.roar) { f.cool = .2; go(f, 'chase'); } },
    look(f, m) { const h = G.H, x = f.p.x - h.p.x, z = f.p.z - h.p.z, l = Math.hypot(x, z) || 1; f.a.flash('#fff0b0', .35); V.set(f.p.x + f.dx * 4.6, f.p.y + 2.6, f.p.z + f.dz * 4.6); fx.pulse?.(V, '#ffd878', 4, 12); if (l > m.range || G.calm || h.inv > 0 || ['dead', 'dodge', 'stone'].includes(h.st) || (x * h.dx + z * h.dz) / l < .25) return; G.petrify(m.stone); },
    blow(f, m) { flames(); for (let i = 0; i < 8; i++) { if (list.length >= MAX) return; const a = Math.atan2(f.dx, f.dz) + rnd(-.5, .5) * m.arc * Math.PI / 200, r = m.range * rnd(.75, 1), x = f.p.x + f.dx * 5, z = f.p.z + f.dz * 5, X = f.p.x + Math.sin(a) * r, Zz = f.p.z + Math.cos(a) * r, life = rnd(.4, .62); list.push({ x, y: f.p.y + 1.6, z, vx: (X - x) / life, vz: (Zz - z) / life, vy: rnd(-2.2, .4), t: 0, life, s: rnd(.12, .42), a: rnd(0, 6) }); } },
    clear() { list.length = 0; if (mesh) mesh.visible = false; },
    update(dt) { if (!mesh) return; let n = 0; for (let i = list.length; i--;) { const s = list[i]; s.t += dt; if (s.t > s.life) { list.splice(i, 1); continue; } const u = s.t / s.life, k = s.s * (.5 + u * 1.1) * (1 - u * u * .85); s.x += s.vx * dt; s.z += s.vz * dt; s.y = Math.max(G.world.heightAt(s.x, s.z) + .2, s.y + (s.vy + u * 5) * dt); mesh.setMatrixAt(n, M.compose(P.set(s.x, s.y, s.z), Q.setFromAxisAngle(Z.set(.4, .8, .4).normalize(), s.a + s.t * 7), Z.set(k, k, k))); mesh.setColorAt(n++, u < .3 ? C.setRGB(1.5, 1, .35) : u < .7 ? C.setRGB(1.3, .42, .07) : C.setRGB(.6, .1, .03)); } mesh.count = n; mesh.visible = n > 0; if (n) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; } } };
}
