// The ice harpoon. Wreckback has it in its boat: beaten the first time it lets go of it, then it is hers for good. Every third blow is a throw on a rope: small ones come flying to her, great ones only lose their stand.
import * as THREE from 'three';
import { wareIcon } from '../sprites/wares.js';
const HAND = 1.05, FAST = 27, UP = new THREE.Vector3(0, 1, 0);
export function createHarpoon(G) {
  const { S, H, fx, audio, sprites, foes, scene, ui } = G, A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion(); let kit = null, fly = null, pull = null, thing = null, T = 0;
  // what flies: shaft, point and barbs in one mesh, and the rope behind it
  function make() { if (kit) return kit; const P = [], C = [], put = (g, hex, m) => { g = g.toNonIndexed(); g.applyMatrix4(m); const c = new THREE.Color(hex), q = g.attributes.position; for (let i = 0; i < q.count; i++) { P.push(q.getX(i), q.getY(i), q.getZ(i)); const k = .8 + .3 * ((i / 3 | 0) % 2); C.push(c.r * k, c.g * k, c.b * k); } }, at = (x, y, z, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(1, 1, 1));
    put(new THREE.CylinderGeometry(.035, .035, 1.2, 5), '#5c6078', at(0, -.75, 0)); put(new THREE.ConeGeometry(.12, .8, 5), '#a8e4ff', at(0, .2, 0)); for (const s of [-1, 1]) put(new THREE.ConeGeometry(.055, .36, 4), '#5cb4ec', at(s * .15, .0, 0, Math.PI - s * .6));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const spear = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })), rope = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1, 4).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: '#a08a5e' })); spear.scale.setScalar(1.35); for (const m of [spear, rope]) { m.frustumCulled = false; m.visible = false; scene.add(m); } return kit = { spear, rope }; }
  const hand = v => v.set(H.p.x + H.dx * .35, H.p.y + HAND, H.p.z + H.dz * .35), hide = () => { if (kit) kit.spear.visible = kit.rope.visible = false; };
  function draw() { hand(A); B.copy(fly.pos); D.set(fly.dir.x, 0, fly.dir.z); if (fly.back) D.subVectors(B, A).normalize(); kit.spear.position.copy(B); kit.spear.quaternion.setFromUnitVectors(UP, D); B.addScaledVector(D, -1.8); D.subVectors(B, A); const l = D.length(); kit.rope.position.copy(A); kit.rope.scale.set(1, Math.max(.01, l), 1); kit.rope.quaternion.copy(Q.setFromUnitVectors(UP, D.divideScalar(l || 1))); kit.spear.visible = true; kit.rope.visible = l > .2; }
  const small = f => !f.d?.heavy && f.r <= .7 && !(f.status?.freeze > 0) && f.st !== 'die' && !f.gone;
  const api = {
    get flying() { return !!fly; }, get pulling() { return pull?.f || null; },
    swing(s, k) { make(); const t = H.near?.f, dir = new THREE.Vector3(H.dx, 0, H.dz), pos = hand(new THREE.Vector3()).addScaledVector(dir, .6), me = fly = { pos, dir, back: false, remove() { me.back = true; } };
      const sh = { pr: me, dir, sp: FAST, t: 0, life: (s.reach - .9) / FAST, mine: true, dmg: s.dmg * k, y: t ? t.p.y + Math.min(1.5, t.h * .45) : H.p.y + .95, r: .4, o: { knock: s.knock, poise: s.poise, crit: H.riposte > 0 } };
      sh.hit = new Set(); const add = sh.hit.add; sh.hit.add = f => { add.call(sh.hit, f); fx.land('frost', f.p, f.h * .6); G.stop(s.stop); G.shake(.2); H.riposte = 0; H.en = Math.min(100, H.en + (H.buffs.focus ? 7 : 3.5)); if (small(f)) pull = { f, t: 0 }; setTimeout0(() => { if (f.st !== 'die') G.shop.onHit(f, sh.dmg, dir.x, dir.z); }); return sh.hit; };
      foes.shot(sh); audio.sfx('harpoonshot'); },
    // the wreck gives it up
    fell(f) { if (f.kind !== 'wreck' || S.own.harpoon) return; S.harpoonAt = [+f.p.x.toFixed(2), +f.p.z.toFixed(2)]; sprites.want?.('harpoon'); G.save?.(); },
    spots(add) { const p = S.harpoonAt; if (p && !S.own.harpoon && G.region === 'lake') add({ x: p[0], z: p[1] }, 2.4, 'Take the harpoon', api.take, .5); },
    take() { S.own.harpoon = 1; S.harpoon = true; delete S.harpoonAt; if (thing) { thing.removeFromParent(); thing = null; } G.on.weapon('harpoon'); ui.banner('Ice harpoon', 'The third blow is a throw'); audio.sfx('treasure'); fx.land('frost', H.p, 1.6); G.save?.(); },
    update(dt) { T += dt; while (soon.length) soon.shift()();
      const p = S.harpoonAt, here = p && !S.own.harpoon && G.region === 'lake'; if (here && !thing) { const t = new THREE.CanvasTexture(wareIcon('harpoon')); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; thing = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, alphaTest: .4 })); thing.scale.setScalar(1.5); scene.add(thing); } if (thing) { thing.visible = !!here; if (here) thing.position.set(p[0], G.world.heightAt(p[0], p[1]) + 1 + Math.sin(T * 2.4) * .08, p[1]); }
      if (pull) { const f = pull.f, x = H.p.x - f.p.x, z = H.p.z - f.p.z, l = Math.hypot(x, z) || 1; pull.t += dt; if (!small(f) || !foes.list.includes(f) || l < H.r + f.r + .75 || pull.t > .6) pull = null; else { if (f.st !== 'stagger') foes.stagger(f, .7); const v = Math.min(15 * dt, l); f.p.x += x / l * v; f.p.z += z / l * v; f.kx = f.kz = 0; G.world.collide(f.p, f.r); if (fly) { fly.back = true; fly.pos.set(f.p.x, f.p.y + Math.min(1.2, f.h * .5), f.p.z); } } }
      if (!fly) return; if (fly.back && !pull) { hand(A); D.subVectors(A, fly.pos); const l = D.length(), v = 24 * dt; if (l < v + .7) { fly = null; hide(); return; } fly.pos.addScaledVector(D, v / l); } if (H.st === 'dead' || H.p.distanceTo(fly.pos) > 14) { fly = null; pull = null; hide(); return; } draw(); } };
  const soon = [], setTimeout0 = f => soon.push(f); return api;
}
