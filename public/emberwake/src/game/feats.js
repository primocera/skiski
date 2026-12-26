// One great move for each of the three of chapter 2: the griffin's sky dive, the orcs' war cry, the ogre's frost breath. foes.js asks `start` when one is ready, runs `step` while f.st is 'feat', and `update` for what they leave in the air.
import * as THREE from 'three';
const clamp = v => Math.max(0, Math.min(1, v)), rnd = (a, b) => a + Math.random() * (b - a);
export function makeFeats(G, { go, anim, stagger, list }) {
  const { world, fx, tells, audio, scene } = G, V = new THREE.Vector3();
  // ---- the shadow on the ground, all that is seen of a griffin high up: one soft disc each, laid on the slope
  let disc = null; const shades = new Map();
  const look = () => { if (disc) return disc; const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d'); for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const wing = Math.abs(y - 11.5) < 4.5 - Math.abs(x - 11.5) * .22 && Math.abs(x - 11.5) < 11.5, body = Math.hypot((x - 11.5) / 3.4, (y - 11.5) / 8) < 1; if (wing || body) g.fillRect(x, y, 1, 1); } const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return disc = { t, geo: new THREE.PlaneGeometry(1, 1, 5, 5).rotateX(-Math.PI / 2) }; };
  function shade(f, k) { let m = shades.get(f); if (!m) { const d = look(); m = new THREE.Mesh(d.geo.clone(), new THREE.MeshBasicMaterial({ map: d.t, color: '#000000', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.name = 'shade'; m.renderOrder = 2; m.frustumCulled = false; scene.add(m); shades.set(f, m); }
    const s = 3 + k * 1.6, a = Math.atan2(f.dx, f.dz), c = Math.cos(a), q = Math.sin(a), y0 = world.heightAt(f.p.x, f.p.z), b = disc.geo.attributes.position, p = m.geometry.attributes.position; m.material.opacity = .3 + k * .35; m.position.set(f.p.x, y0, f.p.z); m.rotation.y = a; for (let i = 0; i < p.count; i++) { const x = b.getX(i) * s, z = b.getZ(i) * s; p.setXYZ(i, x, Math.max(-.8, Math.min(.8, world.heightAt(f.p.x + x * c + z * q, f.p.z - x * q + z * c) - y0)) + .06, z); } p.needsUpdate = true; }
  const unshade = f => { const m = shades.get(f); if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); shades.delete(f); } };
  // ---- ice wind: streaks in one draw call
  const MAX = 90, wind = []; let gale = null; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(), FWD = new THREE.Vector3(0, 0, 1);
  function blow(f, m) { if (!gale) { gale = new THREE.InstancedMesh(new THREE.BoxGeometry(.06, .06, 1), new THREE.MeshBasicMaterial({ color: '#c4eaff', transparent: true, opacity: .75, depthWrite: false }), MAX); gale.name = 'gale'; gale.frustumCulled = false; scene.add(gale); }
    for (let i = 0; i < 2; i++) { const a = Math.atan2(f.dx, f.dz) + rnd(-.45, .45) * m.arc * Math.PI / 180, r = m.range * rnd(.25, .95); fx.freezing({ x: f.p.x + Math.sin(a) * r, y: f.p.y, z: f.p.z + Math.cos(a) * r }, 1.6, .4); }
    for (let i = 0; i < 3; i++) { if (wind.length >= MAX) return; const a = Math.atan2(f.dx, f.dz) + rnd(-.5, .5) * m.arc * Math.PI / 180, x = f.p.x + f.dx * 1.3, y = f.p.y + 3.5, z = f.p.z + f.dz * 1.3, r = m.range * rnd(.7, 1), g = { x: f.p.x + Math.sin(a) * r, z: f.p.z + Math.cos(a) * r }, d = new THREE.Vector3(g.x - x, f.p.y + rnd(.1, 1.3) - y, g.z - z), life = rnd(.28, .42); wind.push({ p: new THREE.Vector3(x, y, z), v: d.clone().multiplyScalar(1 / life), q: new THREE.Quaternion().setFromUnitVectors(FWD, d.normalize()), t: 0, life, s: rnd(.35, .95), w: rnd(.6, 1.5) }); } }
  let watch = null, tick = 0; // a blow that may still be parried or dodged in its grace moment: frost only when it really landed

  const feats = {
    sky: {
      ok: (f, dist) => dist < 9,
      begin(f) { anim(f, 'leap'); audio.sfx('bosstell', { pitch: 1.5, vol: .7, pan: G.pan(f.p) }); f.sky = 0; },
      step(f, dt, h, m) {
        const t = f.t, up = .55, lock = up + m.aloft, land = lock + m.tell, to = (x, z, v) => { const X = x - f.p.x, Z = z - f.p.z, d = Math.hypot(X, Z); if (d > .05) { const s = Math.min(d, v * dt); f.p.x += X / d * s; f.p.z += Z / d * s; f.dx = X / d; f.dz = Z / d; } };
        if (t < up) { f.dx = h.p.x - f.p.x; f.dz = h.p.z - f.p.z; const l = Math.hypot(f.dx, f.dz) || 1; f.dx /= l; f.dz /= l; return; }
        if (!f.sky) { f.sky = 1; fx.dust(f.p); fx.dust(f.p); audio.sfx('bossswing', { pitch: 1.1, pan: G.pan(f.p) }); }
        if (t < lock) { f.air = 18 * Math.pow(clamp((t - up) / .42), 1.5); if (t > up + .42) f.a.alpha = 0; to(h.p.x, h.p.z, m.follow); shade(f, clamp((t - up) / (lock - up)) * .6); return; }
        if (f.sky === 1) { f.sky = 2; world.collide(f.p, f.r); f.gx = f.p.x; f.gz = f.p.z; f.tell = tells.circle(f.gx, f.gz, m.range, m.tell); audio.sfx('tell', { vol: .8, pan: G.pan(f.p) }); }
        const left = land - t; if (left > 0) { shade(f, .6 + .4 * (1 - left / m.tell)); if (left < .26) { f.a.alpha = 1; anim(f, 'dive', true); f.air = 18 * left / .26; } return; }
        f.air = 0; f.a.alpha = 1; f.tell = null; unshade(f); for (let i = 0; i < 3; i++) fx.dust(f.p); audio.sfx('slam', { pan: G.pan(f.p) }); G.shake(.55); f.rest = m.rest; go(f, 'rec'); anim(f, 'stagger', true); // winded: this is her chance
        if (Math.hypot(h.p.x - f.p.x, h.p.z - f.p.z) < m.range + h.r) G.lure ? G.lure.hit(f) : G.strike(m.dmg, f);
      } },
    cry: {
      mate: f => list.find(o => o !== f && o.kind === f.kind && !['die', 'idle', 'back'].includes(o.st) && !(o.st === 'feat') && !(o.rage > 0) && Math.hypot(o.p.x - f.p.x, o.p.z - f.p.z) < f.d.feat.near),
      ok: f => !(f.rage > 0) && !!feats.cry.mate(f),
      begin(f, m) { anim(f, 'cry', false, .75 / (m.tell * .7)); audio.sfx('roar', { pitch: 1.5, vol: .55, pan: G.pan(f.p) }); for (const o of list) if (o !== f && o.kind === f.kind) o.ab = Math.max(o.ab || 0, m.cool); },
      step(f, dt, h, m) { f.a.aura('#ff2010', .1 * clamp(f.t / m.tell)); if (f.t < m.tell) return; const o = feats.cry.mate(f); for (const q of [f, o]) if (q) { q.rage = m.time; fx.dust(q.p); } G.shake(.25); f.cool = .3; go(f, 'chase'); } },
    breath: {
      ok: (f, dist, m) => dist < m.range * .85,
      begin(f, m, h) { anim(f, 'breath_w', false, 1 / (m.tell * .8)); audio.sfx('charge', { pitch: .6, pan: G.pan(f.p) }); f.tell = tells.cone(f.p.x, f.p.z, f.dx, f.dz, m.range, m.arc, m.tell, { red: true }); f.sky = 0; f.hitDone = false; },
      step(f, dt, h, m) {
        const x = h.p.x - f.p.x, z = h.p.z - f.p.z, l = Math.hypot(x, z) || .01; if (f.t < m.tell) { if (f.t < m.tell * .55) { f.dx = x / l; f.dz = z / l; } f.tell?.place(f.p.x, f.p.z, f.dx, f.dz); return; }
        const t = f.t - m.tell; if (!f.sky) { f.sky = 1; f.tell = null; anim(f, 'breath', true); audio.sfx('wave', { pitch: .6, pan: G.pan(f.p) }); audio.sfx('dodge', { pitch: .5, pan: G.pan(f.p) }); }
        if (t < m.blow) blow(f, m); if (!f.hitDone && t < m.hits && l < m.range * clamp(.35 + t / .2) + h.r * .5 && (x * f.dx + z * f.dz) / l > Math.cos(m.arc * Math.PI / 360 + .05)) { f.hitDone = true; if (G.lure) G.lure.hit(f); else if (G.strike(m.dmg, f, null, true) === 'hit' && h.pend?.src === f) watch = { p: h.pend, time: m.chill }; }
        if (t > m.blow + .15) go(f, 'rec');
      } },
  };
  return { shades, wind, get gale() { return gale; },
    start(f, dist) { const m = f.d.feat, F = feats[m.kind]; if (!F.ok(f, dist, m)) return false; f.ab = m.cool * rnd(.9, 1.25); f.m = null; f.on = true; go(f, 'feat'); F.begin(f, m, G.lure || G.H); return true; },
    step(f, dt) { feats[f.d.feat.kind].step(f, dt, G.lure || G.H, f.d.feat); },
    calm(f) { f.air = f.rage = f.rest = 0; f.a.alpha = 1; f.a.aura('', 0); unshade(f); }, // whatever ends it early
    clear() { for (const f of [...shades.keys()]) unshade(f); wind.length = 0; if (gale) gale.visible = false; watch = null; G.H.chill = 0; G.hero?.aura('', 0); },
    update(dt) {
      const h = G.H; for (const f of [...shades.keys()]) if (f.gone || f.st !== 'feat' || !list.includes(f)) unshade(f);
      if (watch && h.pend !== watch.p) { if (h.st === 'hurt') { h.chill = watch.time; audio.sfx('clang', { pitch: 1.7, vol: .5 }); } watch = null; }
      // H.chill: seconds the cold still sits in her legs. game.js only reads it for her walking speed
      if (h.chill > 0) { h.chill = h.st === 'dead' ? 0 : Math.max(0, h.chill - dt); if ((tick -= dt) < 0) { tick = .07; fx.freezing(h.p, 1.7, .5); } G.hero?.aura('#3c90e8', .14 * Math.min(1, h.chill * 2)); }
      if (gale) { let n = 0; for (let i = wind.length; i--;) { const s = wind[i]; s.t += dt; if (s.t >= s.life) { wind.splice(i, 1); continue; } s.p.addScaledVector(s.v, dt); const k = Math.sin(s.t / s.life * Math.PI); gale.setMatrixAt(n++, M.compose(P.copy(s.p), s.q, Z.set(s.w * k, s.w * k, s.s))); } gale.count = n; gale.visible = n > 0; if (n) gale.instanceMatrix.needsUpdate = true; }
    } };
}
