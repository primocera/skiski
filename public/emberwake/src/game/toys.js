// What sits in the pocket beside the flask: pumpkin bombs and the scarecrow. S.toys counts them; a rest fills them up.
import * as THREE from 'three'; import { wareIcon } from '../sprites/wares.js';
export const TOYS = { bomb: { n: 3, dmg: 62, r: 3, reach: 10, fly: .55 }, scare: { n: 1, time: 10, hp: 6, far: 18 } };
export function createToys(G, ghost) {
  const { S, H, fx, audio, sprites, world, scene, ui } = G, V = new THREE.Vector3(), flying = []; let man = null, tex = null; S.toys ||= {}; const own = Object.keys(TOYS).filter(k => S.own[k]); for (const k of own) S.toys[k] ??= TOYS[k].n;
  const down = () => { if (!man) return; fx.straw(man.p, 22); man.a.remove(); if (G.lure === man.lure) G.lure = null; man = null; };
  const DO = {
    bomb() { const D = TOYS.bomb; let t = null, b = D.reach; for (const f of G.targets()) { const l = Math.hypot(f.p.x - H.p.x, f.p.z - H.p.z); if (l < b) { b = l; t = f; } } const to = t ? { x: t.p.x, z: t.p.z } : { x: H.p.x + H.dx * 5, z: H.p.z + H.dz * 5 }; if (t && b > .1) { H.dx = (t.p.x - H.p.x) / b; H.dz = (t.p.z - H.p.z) / b; }
      if (!tex) { tex = new THREE.CanvasTexture(wareIcon('bomb')); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace; } const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, alphaTest: .4 })); m.scale.setScalar(.8); scene.add(m); flying.push({ m, t: 0, a: H.p.clone().setY(H.p.y + 1.3), b: new THREE.Vector3(to.x, world.heightAt(to.x, to.z) + .3, to.z) }); audio.sfx('wave', { pitch: .8, vol: .5 }); return true; },
    scare() { if (man || H.mount) return false; const p = new THREE.Vector3(H.p.x + H.dx * 1.4, 0, H.p.z + H.dz * 1.4); world.collide(p, .5); if (world.waterAt?.(p.x, p.z)) return false; p.y = world.heightAt(p.x, p.z); const a = sprites.make('scare'); a.group.position.copy(p); fx.straw(p, 10); fx.dust(p); audio.sfx('slam', { pitch: 1.6, vol: .5 }); man = { a, p, t: TOYS.scare.time, hp: TOYS.scare.hp, shake: 0 };
      man.lure = { p, r: .45, st: 'free', hit() { if (!man) return; man.shake = .25; fx.straw(p, 6); audio.sfx('guard', { pitch: .7, vol: .6 }); if (--man.hp <= 0) down(); } }; if (!ghost()) G.lure = man.lure; return true; } };
  const boom = o => { const D = TOYS.bomb, p = o.b; fx.pumpkin(p, D.r); audio.sfx('burst', { pitch: 1.2, vol: .8 }); G.shake(.5); G.stop(.04); for (const f of G.targets()) { const x = f.p.x - p.x, z = f.p.z - p.z, l = Math.hypot(x, z) || .01; if (l - f.r < D.r && Math.abs(f.p.y - p.y) < 2.8 && !(f.air > .5)) f.hurt(D.dmg * (H.buffs.might ? 1.3 : 1) * (S.hardWon ? 1.2 : 1), x / l, z / l, { knock: 4, poise: 50, skill: true }); } };
  const api = { get any() { return Object.keys(TOYS).some(k => S.own[k]); }, get lure() { return man?.lure || null; }, list: () => Object.keys(TOYS).filter(k => S.own[k] && S.toys[k] > 0), has: id => !!(TOYS[id] && S.own[id]), left: id => S.toys[id] || 0,
    fill() { for (const k in TOYS) if (S.own[k]) S.toys[k] = TOYS[k].n; },
    use(id) { if (!(S.toys[id] > 0)) { audio.sfx('deny'); ui.toast('A rest at a fire brings it back', 'w:' + id); return; } if (DO[id]()) S.toys[id]--; else audio.sfx('deny'); },
    clear() { for (const o of flying) { o.m.removeFromParent(); o.m.material.dispose(); } flying.length = 0; if (man) { man.a.remove(); if (G.lure === man.lure) G.lure = null; man = null; } },
    update(dt) {
      for (let i = flying.length; i--;) { const o = flying[i], u = Math.min(1, (o.t += dt) / TOYS.bomb.fly); o.m.position.lerpVectors(o.a, o.b, u); o.m.position.y += Math.sin(u * Math.PI) * 2; o.m.material.rotation = -u * 7; fx.fuse(o.m.position); if (u >= 1) { flying.splice(i, 1); o.m.removeFromParent(); o.m.material.dispose(); boom(o); } }
      if (man) { man.t -= dt; man.shake = Math.max(0, man.shake - dt); man.a.group.position.x = man.p.x + Math.sin(man.shake * 60) * man.shake * .4; if (man.t <= 0 || Math.hypot(man.p.x - H.p.x, man.p.z - H.p.z) > TOYS.scare.far || H.st === 'dead') down(); }
    } };
  return api;
}
