// The four spells of Tallow, and the two she learns at the beacons (BASE, cast in game.js). Bought ones are kept in S.spells.own. At most two are ready ALTOGETHER, in S.spells.on; each has a button.
import * as THREE from 'three'; import { SKILLS } from '../data.js'; import { createKings } from './kings.js';
export const BASE = Object.keys(SKILLS);
export const SLOTS = 2;
// cool in seconds. Over a long fight each of them is worth 3 to 4 damage a second, about a tenth of a weapon
export const SPELLS = {
  wisps: { name: 'Wisp lights', cool: 13, dmg: 16 }, roots: { name: 'Grasping roots', cool: 16, dmg: 14, r: 2.8, hold: 2.2 },
  veil: { name: 'Moon veil', cool: 22, time: 7 }, star: { name: 'Falling star', cool: 15, dmg: 52, r: 2.6 }, mana: { name: 'Mana shield', cool: 18, time: 9, cost: 24 },
  king: { name: "King's Law", cool: 14, held: true } }; // held: works while the button is down, see kings.js
// the mana shield: plates with runes that go round her on an egg, clear at the edge and faint in front of her
function createRim(G) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d'), RUNES = [[[-.3, .5], [.3, .2], [-.3, -.1], [.3, -.5]], [[0, .6], [0, -.6]], [[-.4, -.4], [0, .5], [.4, -.4]], [[-.35, .4], [.35, .4], [-.35, -.4], [.35, -.4]]]; x.lineCap = x.lineJoin = 'round';
  RUNES.forEach((r, i) => { const o = i * 32 + 16, P = Array.from({ length: 6 }, (_, k) => [o + Math.sin(k / 6 * 6.2832) * 13.4, 16 - Math.cos(k / 6 * 6.2832) * 13.4]), hex = () => { x.beginPath(); P.forEach(q => x.lineTo(...q)); x.closePath(); }; hex(); x.fillStyle = 'rgba(40,110,220,.35)'; x.fill(); hex(); x.lineWidth = 4; x.strokeStyle = '#2f86f0'; x.stroke(); hex(); x.lineWidth = 1.6; x.strokeStyle = '#a8e0ff'; x.stroke(); x.beginPath(); r.forEach(([u, v]) => x.lineTo(o + u * 14, 16 - v * 14)); x.lineWidth = 2.6; x.strokeStyle = '#d8f4ff'; x.stroke(); });
  const tex = new THREE.CanvasTexture(c); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; const L = []; let n = 0; for (const [y, m, o] of [[.84, 5, 0], [.46, 8, .3], [.0, 10, 0], [-.46, 8, .3], [-.84, 5, .1]]) for (let i = 0; i < m; i++) L.push([(i + o) / m * 6.2832, y, n++ % 4]);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(L.flat()), 3)); g.instanceCount = L.length;
  const U = { uK: { value: 0 }, uHit: { value: 0 }, uT: { value: 0 }, uD: { value: new THREE.Vector3(0, 0, 1) }, uTex: { value: tex } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 aP; uniform float uT, uHit, uK; uniform vec3 uD; varying vec2 vU; varying float vF, vH; void main() { float a = aP.x + uT * (mod(aP.y * 50., 2.) < 1. ? .5 : -.4), q = sqrt(1. - aP.y * aP.y); vec3 N = vec3(sin(a) * q, aP.y, cos(a) * q), X = vec3(cos(a), 0., -sin(a)), Y = cross(N, X); vH = uHit * smoothstep(.1, .9, dot(N, uD)); float r = 1.12 + (1. - uK) * .5 - vH * .1; vec3 c = N * vec3(r, r * 1.16, r) + (X * position.x + Y * position.y) * .36; vU = vec2((position.x * .5 + .5 + aP.z) / 4., position.y * .5 + .5); vec3 n = normalize(normalMatrix * N); vF = n.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(c, 1.); }',
    fragmentShader: 'uniform sampler2D uTex; uniform float uK; varying vec2 vU; varying float vF, vH; void main() { vec4 t = texture2D(uTex, vU); if (t.a < .1) discard; float e = vF < -.1 ? .16 : mix(1., .2, smoothstep(.45, .8, vF)); gl_FragColor = vec4(t.rgb * (1.15 + vH * 2.2), t.a * min(1., e + vH) * uK); }' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; G.scene.add(m); let want = 0;
  return { on() { want = 1; m.visible = true; }, off(broken) { want = 0; if (broken) G.fx.shell(G.H.p, 2); }, hit(src) { U.uHit.value = 1; if (src?.p) U.uD.value.set(src.p.x - G.H.p.x, .3, src.p.z - G.H.p.z).normalize(); }, update(dt, left) { if (!m.visible) return; U.uT.value += dt; U.uK.value += (want * (left < 1.6 && left % .3 < .12 ? .45 : 1) - U.uK.value) * Math.min(1, dt * 10); U.uHit.value = Math.max(0, U.uHit.value - dt * 3); const r = G.H.mount ? 1.55 : 1; m.position.set(G.H.p.x, G.H.p.y + (G.H.mount ? 1.9 : 1.12), G.H.p.z); m.scale.setScalar(r); if (!want && U.uK.value < .02) m.visible = false; } };
}
export function createSpells(G) {
  const { S, H, fx, audio, foes, world } = G, hero = G.sprites.hero; const s0 = S.spells && typeof S.spells === 'object' ? S.spells : {}; S.spells = { own: (s0.own || []).filter(k => SPELLS[k]), on: (s0.on || []).filter(k => SPELLS[k] ? (s0.own || []).includes(k) : BASE.includes(k)).slice(0, SLOTS), base: s0.base || {} };
  const cd = {}, wisps = [], stars = [], V = new THREE.Vector3(), Q = S.spells, mine = () => Q.on.filter(k => SPELLS[k]); let want = null, soon = null, veil = 0, tick = 0, struck = null, mana = 0; const rim = createRim(G); let law = null;
  const might = () => (H.buffs.might ? 1.3 : 1) * (S.hardWon ? 1.2 : 1), can = () => !G.calm && !G.cine && !G.paused && (H.st === 'free' || H.st === 'atk' && H.stage === 1 && H.t > .25);
  function aim(reach) { let b = null, bs = 1e9; for (const f of G.targets()) { const x = f.p.x - H.p.x, z = f.p.z - H.p.z, l = Math.hypot(x, z) || 1; if (l - f.r > reach) continue; const s = l + (1 - (x * H.dx + z * H.dz) / l) * 2; if (s < bs) { bs = s; b = f; } } if (b) { const x = b.p.x - H.p.x, z = b.p.z - H.p.z, l = Math.hypot(x, z) || 1; H.dx = x / l; H.dz = z / l; } return b; }
  const spot = (t, d) => t ? { x: t.p.x, z: t.p.z } : { x: H.p.x + H.dx * d, z: H.p.z + H.dz * d }, ground = p => new THREE.Vector3(p.x, world.heightAt(p.x, p.z), p.z);
  const within = (p, r, fn) => { for (const f of G.targets()) { const x = f.p.x - p.x, z = f.p.z - p.z, l = Math.hypot(x, z) || .01; if (l - f.r < r && Math.abs(f.p.y - p.y) < 2.6 && !(f.air > .5)) fn(f, x / l, z / l); } };
  const DO = {
    wisps() { const n = 3; for (let i = 0; i < n; i++) wisps.push({ pr: fx.projectile('lantern', V.set(H.p.x, H.p.y + 1.2, H.p.z), { x: 0, z: 1 }), a: i / n * 6.283, wait: .45 + i * .22, t: 0, v: new THREE.Vector3(), dmg: SPELLS.wisps.dmg * might() }); audio.sfx('wisps'); },
    roots() { const D = SPELLS.roots, p = ground(spot(aim(8), 3.4)); fx.grasp(p, D.r); audio.sfx('roots'); G.shake(.3); within(p, D.r, (f, x, z) => { f.hurt(D.dmg * might(), x, z, { knock: 0, poise: 18, skill: true }); const s = f.status; if (!s || f.st === 'die') return; if (f === G.boss) s.add('slow', { time: 3 }); else { s.freeze = Math.max(s.freeze, D.hold); s.held = 1; f.frozen?.(); } }); },
    veil() { veil = SPELLS.veil.time; fx.shell(H.p, 1); audio.sfx('veil'); },
    mana() { mana = SPELLS.mana.time; rim.on(); audio.sfx('mana'); },
    star() { const p = ground(spot(aim(9), 4)); stars.push({ p, t: 0 }); audio.sfx('charge', { pitch: 1.6, vol: .7 }); } };
  function cast(id) { want = null; cd[id] = SPELLS[id].cool; if (H.mount) G.on.mount(); if (id === 'wisps' || id === 'star') aim(9); H.st = 'cast'; H.t = 0; H.sk = id; H.stage = 1; H.an = 'cast'; hero.setAnim('cast', { loop: false, speed: 1 }); soon = { id, t: .24 }; audio.sfx('spell'); }
  law = createKings(G, might);
  const api = { SPELLS, SLOTS, law, own: id => SPELLS[id] ? Q.own.includes(id) : !!S.beacons[SKILLS[id]?.beacon], name: id => (SPELLS[id] || SKILLS[id]).name, icon: id => SPELLS[id] ? 'w:' + id : id, on: id => Q.on.includes(id), get list() { return [...BASE.filter(k => api.own(k)), ...Q.own]; }, get veil() { return veil; },
    learn(id) { if (!SPELLS[id] || api.own(id)) return; Q.own.push(id); if (Q.on.length < SLOTS) Q.on.push(id); },
    // a new lamp taught her one: it goes in while there is room
    basic() { for (const k of BASE) if (api.own(k) && !Q.base[k]) { Q.base[k] = 1; if (Q.on.length < SLOTS && !Q.on.includes(k)) Q.on.push(k); } },
    // with two ready, the third takes the place of the one that has been there longest
    toggle(id) { const i = Q.on.indexOf(id); if (i >= 0) Q.on.splice(i, 1); else if (!api.own(id)) { audio.sfx('deny'); return false; } else { if (Q.on.length >= SLOTS) Q.on.shift(); Q.on.push(id); } audio.sfx('ui'); return true; },
    press(i) { const id = mine()[i]; if (!id || G.paused || !G.started || H.st === 'dead') return; if (cd[id] > 0) { audio.sfx('deny', { vol: .6 }); audio.sfx('hermana'); return; } if (SPELLS[id].held) { if (!law.hold()) audio.sfx('deny', { vol: .6 }); return; } want = { id, t: .35 }; },
    release(i) { if (SPELLS[mine()[i]]?.held && law.let_go()) cd.king = SPELLS.king.cool; },
    hud: () => mine().map(id => ({ id, left: Math.max(0, cd[id] || 0), k: Math.max(0, (cd[id] || 0) / SPELLS[id].cool) })),
    clear() { law.clear(); for (const w of wisps) w.pr.remove(); wisps.length = stars.length = 0; soon = want = null; },
    onRest() { for (const k in cd) cd[k] = 0; },
    update(dt) {
      api.basic(); if (law.update(dt)) cd.king = SPELLS.king.cool; if (law.on && !Q.on.includes('king')) law.clear();
      if (G.strike && G.strike !== struck) { const f = G.strike; struck = G.strike = (...a) => { const had = H.pend, r = f(...a); if (r === 'hit' && veil > 0 && !had && H.pend) { H.pend = null; veil = 0; H.inv = Math.max(H.inv, .4); fx.shell(H.p, 2); audio.sfx('perfect', { vol: .7 }); G.shake(.25); return 'guard'; } if (r === 'hit' && mana > 0 && !had && H.pend) { const c = SPELLS.mana.cost; H.pend = null; H.inv = Math.max(H.inv, .35); H.en = Math.max(0, H.en - c); rim.hit(a[1]); audio.sfx('shield'); G.shake(.2); if (H.en < c) { mana = 0; rim.off(true); audio.sfx('perfect', { pitch: .7, vol: .6 }); audio.sfx('hermana'); } return 'guard'; } return r; }; } // the veil takes one blow, also a red one
      for (const k in cd) if (cd[k] > 0) cd[k] -= dt; if (H.st === 'dead') { api.clear(); veil = mana = 0; rim.off(); return; } if (mana > 0 && (mana -= dt) <= 0) rim.off(); rim.update(dt, mana);
      if (want) { if (can()) cast(want.id); else if ((want.t -= dt) <= 0) want = null; } if (soon && (soon.t -= dt) <= 0) { const id = soon.id; soon = null; DO[id](); }
      if (veil > 0) { veil -= dt; if ((tick -= dt) <= 0) { tick = .045; fx.shell(H.p, 0, G.T, veil < 1.5 ? .5 : 1); } }
      for (let i = wisps.length; i--;) { const w = wisps[i], p = w.pr.pos; w.t += dt; let t = null, b = 9; if (w.t > w.wait) for (const f of G.targets()) { if (f.air > .5) continue; const l = Math.hypot(f.p.x - p.x, f.p.z - p.z) - f.r; if (l < b) { b = l; t = f; } }
        if (!t) { const a = w.a + w.t * 4.4, x = H.p.x + Math.sin(a) * 1.15, z = H.p.z + Math.cos(a) * 1.15, k = Math.min(1, dt * 9); p.x += (x - p.x) * k; p.y += (H.p.y + 1.25 + Math.sin(a * 2) * .2 - p.y) * k; p.z += (z - p.z) * k; w.v.set(Math.cos(a) * 5, 1, -Math.sin(a) * 5); if (w.t > 7) { w.pr.remove(); wisps.splice(i, 1); } continue; }
        V.set(t.p.x - p.x, t.p.y + t.h * .5 - p.y, t.p.z - p.z); const l = V.length() || 1; w.v.lerp(V.multiplyScalar(15 / l), Math.min(1, dt * 7)); p.addScaledVector(w.v, dt); if (b < .35 || l < .5) { const q = Math.hypot(w.v.x, w.v.z) || 1; fx.magic(p, 'lantern'); t.hurt(w.dmg, w.v.x / q, w.v.z / q, { knock: 1, poise: 8, skill: true }); w.pr.remove(); wisps.splice(i, 1); } }
      for (let i = stars.length; i--;) { const s = stars[i], D = SPELLS.star, was = s.t; s.t += dt; if (s.t >= .2 && was < .2) audio.sfx('star'); /* its boom comes .4 s in, when the star lands */ if (s.t < .6) { fx.starfall(s.p, s.t / .6, was / .6); continue; } stars.splice(i, 1); fx.starhit(s.p, D.r); G.shake(.6); G.stop(.05); within(s.p, D.r, (f, x, z) => f.hurt(D.dmg * might(), x, z, { knock: 5, poise: 55, skill: true })); }
    } };
  return api;
}
