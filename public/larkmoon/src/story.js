// Runs chapters 2 and 3: people, things you can touch, quest rules, goals. game.js owns fighting and movement; this file owns the rest.
import * as THREE from 'three';
import { LAYOUT, REGION, U, env, heightAt, clamp, damp, lerp, dist2d, angleDelta, MORE_LANDS } from './shared.js';
import { QUESTS, ITEMS, MATS, CHARMS, FOES, SKILLS } from './data.js';
import { Q, PEOPLE, REGION_INFO, LANTERN_ORDER, CLUES, SIDE, TABLETS, MEADOW_CHESTS, CHESTS, CHATTER, FIND } from './quests.js';
import { createWonders } from './wonders.js';
import { createNPC, createEnemy } from './creatures.js';
import { Kit } from './world/util.js';
import { propMaterial, campfire } from './world/props.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), T = Math.PI * 2, ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
// one program each for: portal (round), curtain of light, flame, straight beam
const GLOW = {
  portal: 'vec2 p=vUv*2.-1.; float r=length(p),a=atan(p.y,p.x); float n=vn(vec2(a*1.6+r*5.-uT*.9,r*6.-uT*1.4)); v=smoothstep(1.,.8,r)*(.18+n*n*1.3*smoothstep(.0,.7,r)+smoothstep(.75,.95,r)*.8);',
  curtain: 'float n=vn(vec2(vUv.x*9.+sin(uT*.6),vUv.y*2.2-uT*.7))*.7+vn(vec2(vUv.x*22.,vUv.y*4.-uT*1.6))*.4; v=pow(max(1.-vUv.y,0.),1.5)*smoothstep(0.,.05,vUv.y+.02)*(.25+n*n*1.5)*smoothstep(0.,.07,vUv.x)*smoothstep(1.,.93,vUv.x)*.75;',
  flame: 'vec2 p=vec2(vUv.x*2.-1.,vUv.y); float n=vn(vec2(p.x*2.6,p.y*3.-uT*3.2))*.6+vn(vec2(p.x*6.,p.y*6.-uT*5.))*.4; float w=(1.-p.y)*(.35+.65*smoothstep(0.,.22,p.y)); float d=abs(p.x+(n-.5)*.55*p.y)-w*(.72+n*.3); v=smoothstep(.12,-.45,d)*2.*smoothstep(1.,.75,p.y); c=mix(uC,vec3(1.,.95,.7),smoothstep(-.15,-.6,d));',
  beam: 'float x=abs(vUv.x*2.-1.); v=(smoothstep(1.,.0,x)*.5+smoothstep(.35,.0,x)*.9)*(.75+.25*vn(vec2(vUv.x*3.,vUv.y*30.-uT*4.)))*smoothstep(0.,.02,vUv.y)*smoothstep(1.,.98,vUv.y);',
};
const glowMat = (kind, color, k = 1) => new THREE.ShaderMaterial({ ...ADD, uniforms: { uT: U.uTime, uC: { value: new THREE.Color(color) }, uK: { value: k } }, vertexShader: VERT, fragmentShader: `uniform float uT,uK; uniform vec3 uC; varying vec2 vUv; ${NOISE} void main(){ float v=0.; vec3 c=uC; ${GLOW[kind]} if(v*uK<.004) discard; gl_FragColor=vec4(c*v*uK*1.6,1.); }` });
const crossGeo = () => { const a = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), b = a.clone().rotateY(Math.PI / 2), g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) g.setAttribute(n, new THREE.Float32BufferAttribute([...a.attributes[n].array, ...b.attributes[n].array], n === 'uv' ? 2 : 3)); g.setIndex([...a.index.array, ...[...b.index.array].map(i => i + 4)]); return g; };
const NOTE = [['blue', '#5fb8ff', 1], ['rose', '#ff8ab8', 1.26], ['gold', '#ffd05a', 1.5], ['green', '#7df2a0', 1.89]];

export function createStory(G) {
  const { pos, H, fx, ui, audio, after, foes, scene, pan } = G, R = fx.R; const S = () => G.S;
  let grp = null, L = null, id = 'meadow', time = 0; const npcs = [], spots = [], mats = [], ticks = [], open = {}; let live = {};
  const q = () => QUESTS[S().stage], qd = () => S().qd || (S().qd = {}), night = () => env.night > 0.6;

  // ---------- building blocks ----------
  const keep = m => (mats.push(m), m);
  /** a separate prop: build(kit) draws it round the origin. lit = own glow value, so it can light up alone */
  function piece(x, z, build, { y = heightAt(x, z), ry = 0, lit, s = 1 } = {}) { const k = new Kit(); build(k); const u = lit === undefined ? null : { value: lit }, m = new THREE.Mesh(k.build(), u ? keep(propMaterial(u)) : propMaterial()); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = true; m.receiveShadow = true; m.lit = u; grp.add(m); return m; }
  function glow(kind, geo, x, y, z, color, k = 1) { const m = new THREE.Mesh(geo, keep(glowMat(kind, color, k))); m.position.set(x, y, z); m.renderOrder = 5; m.k = m.material.uniforms.uK; grp.add(m); return m; }
  const flame = (x, y, z, s, color, k = 1) => { const m = glow('flame', crossGeo(), x, y, z, color, k); m.scale.set(s, s * 1.5, s); return m; };
  const crossBeam = () => { const g = crossGeo(); g.translate(0, -0.5, 0); return g.rotateX(-Math.PI / 2).translate(0, 0, 0.5); };
  function beam(color, w) { const m = glow('beam', crossBeam(), 0, 0, 0, color, 0); m.scale.set(w, w, 1); m.visible = false; return m; }
  function aimBeam(m, a, b, k = 1) { m.visible = k > 0.01; if (!m.visible) return; m.position.copy(a); m.lookAt(b.x, b.y, b.z); m.scale.z = a.distanceTo(b); m.k.value = k; }
  const spot = o => (spots.push({ r: 2.4, ...o }), spots[spots.length - 1]);
  const popPart = (x, z, c, n = 26, y = 1) => fx.burst(V(x, heightAt(x, z) + y, z), n, c, { speed: 5, up: 3, shape: 1, g: -3, life: 1 });
  function npc(n, x, z, face) { const o = createNPC(n); o.id = n; o.name = PEOPLE[n].name; o.role = PEOPLE[n].role; o.group.position.set(x, heightAt(x, z), z); if (face !== undefined) o.group.rotation.y = face; scene.add(o.group); npcs.push(o); return o; }

  // ---------- giving things ----------
  function give(o) {
    const s = S(); if (o.coins) { s.coins += o.coins; ui.log('loot', o.coins + ' coins'); } if (o.hp) { s.hpPots += o.hp; } if (o.mp) { s.mpPots += o.mp; }
    let t = 0.2; for (const k in o.mats || {}) { G.gainMat(k, o.mats[k]); }
    if (o.item && !s.items.includes(o.item)) { const i = o.item; after(t, () => G.getItem(i)); t += 0.8; }
    if (o.charm && !s.charms.includes(o.charm)) { const c = o.charm; s.charms.push(c); if (!s.charm) s.charm = c; after(t, () => { ui.toast('New charm: ' + CHARMS[c].name, 'loot'); ui.log('loot', CHARMS[c].name); audio.sfx('levelup', { pitch: 1.3 }); }); t += 0.8; }
    if (o.gift && !s.gifts.includes(o.gift)) { const g = o.gift; s.gifts.push(g); G.refreshSkills(); const k = SKILLS.find(x => x.gift === g); after(t + 0.5, () => { ui.banner('New skill', k.name); ui.toast(k.desc, 'quest'); audio.sfx('levelup'); fx.beam(pos, 1.8, 12, '#8ff3ff', 1.6); }); }
    if (o.xp) after(0.3, () => G.gainXp(o.xp));
  }
  function advance() { // pays out the open quest and starts the next one
    const s = S(), w = q(); s.stage++; s.count = 0; s.turnin = false; s.qd = {}; s.track = 'main'; give({ ...w, item: undefined }); audio.sfx('quest'); const n = q();
    if (!w.to) ui.banner(w.title, 'Done'); if (n) after(2.4, () => ui.toast('New quest: ' + n.title, 'quest')); else after(2.6, () => ui.banner('The moon is whole', 'Thank you for playing. The fields stay open'));
    G.refreshQuest(); G.save(); sync();
  }
  function count(n = 1) { const s = S(), w = q(); s.count = Math.min(w.of, s.count + n); if (s.count >= w.of) { if (w.to) { s.turnin = true; audio.sfx('quest'); ui.banner('Done', 'Go back to ' + PEOPLE[w.to].name); } else { advance(); return; } } else audio.sfx('pickup', { pitch: 1 + s.count * 0.08 }); G.refreshQuest(); G.save(); }
  const side = k => S().side[k] || (S().side[k] = { n: 0 });
  function sideCount(k, n = 1) { const d = side(k), w = SIDE[k]; if (!d.on || d.ready || d.done) return; d.n = Math.min(w.of, d.n + n); if (d.n >= w.of) { d.ready = 1; audio.sfx('quest'); ui.banner(w.title, 'Go back to ' + PEOPLE[w.who].name); } else audio.sfx('pickup', { pitch: 1 + d.n * 0.06 }); G.refreshQuest(); G.save(); }

  // ---------- talking ----------
  const choice = async (n, lines, choices) => ui.dialogue({ who: n.name, role: n.role, lines, choices });
  const offered = n => { const s = S(); for (const k in SIDE) if (SIDE[k].who === n && s.stage >= SIDE[k].from && !side(k).on && !side(k).done) return k; return null; };
  const readySide = n => { for (const k in SIDE) if (SIDE[k].who === n && side(k).ready) return k; return null; };
  const mainFor = n => { const w = q(); return !!w && w.to === n && (w.type === 'talk' || S().turnin || (w.type === 'clues' && S().count >= 3)); };
  const mark = n => S().stage < 5 ? '' : mainFor(n) || readySide(n) ? '◆' : offered(n) ? '!' : '';
  /** returns true when the story had something to say */
  async function talk(n) {
    const s = S(), w = q(), k = n.id; if (s.stage < 5 && k !== 'tilda') return false; if (s.stage < 5) return false;
    if (mainFor(k)) { if (s.region !== w.region && w.region) return false; const was = w; await choice(n, w.say, [{ label: w.yes, id: 'ok' }]); if (q() === was) { if (was.type === 'talk' || was.type === 'clues') s.count = 0; advance(); n.cheer?.(1); } return true; }
    const p = side('parcels'); if (p.on && !p.done && ['maren', 'bram', 'orsel'].includes(k) && !(p.to || (p.to = [])).includes(k)) { await choice(n, [{ maren: 'A parcel? Dried apples! Tilda remembered. The first one is free, she says? That is how she gets you.', bram: 'From Tilda? Boot polish. And a note: "for the beard". ...I like her.', orsel: 'A parcel, up here! Star biscuits. Slightly broken, like most stars.' }[k]], [{ label: 'Enjoy it', id: 'ok' }]); p.to.push(k); sideCount('parcels'); return true; }
    const r = readySide(k); if (r) { const d = SIDE[r]; await choice(n, d.done, [{ label: 'Thank you', id: 'ok' }]); const x = side(r); x.ready = 0; x.on = 0; x.done = 1; if (s.track === r) s.track = 'main'; give(d); ui.banner(d.title, 'Done'); audio.sfx('quest'); n.cheer?.(1); G.refreshQuest(); G.save(); sync(); return true; }
    const o = offered(k); if (o) { const d = SIDE[o], c = await choice(n, d.ask, [{ label: d.yes, id: 'yes' }, { label: 'Maybe later', id: 'no' }]); if (c === 'yes') { const x = side(o); x.on = 1; if (o === 'tablets') { x.n = s.tablets.length; if (x.n >= 6) x.ready = 1; } s.track = o; ui.toast('Side quest: ' + d.title, 'quest'); audio.sfx('quest'); G.refreshQuest(); G.save(); sync(); if (o === 'race') startRace(); return true; } if (c === undefined) return true; }
    const say = (w?.wait?.[k]) || (CHATTER[k] && CHATTER[k](s.stage)) || ['Lovely day.'];
    if (k === 'bram' && s.stage >= Q.clues) { const c = await choice(n, say, [{ label: 'Show me the forge', id: 'forge' }, { label: 'See you', id: 'no' }]); if (c === 'forge') return 'forge'; return true; }
    if (k === 'tilda') return false; // the shop line
    if (k === 'pip' && side('race').on && !side('race').ready) { const c = await choice(n, ['Again? Again! The first ring is right by the path.'], [{ label: 'Ready, set', id: 'go' }, { label: 'Not now', id: 'no' }]); if (c === 'go') startRace(); return true; }
    await choice(n, say, [{ label: 'See you', id: 'ok' }]); return true;
  }

  // ---------- travel ----------
  const lands = () => ['meadow', ...(S().stage >= Q.maren ? ['mere'] : []), ...(S().stage >= Q.orsel ? ['heights'] : [])];
  async function useGate() { const to = view().region, l = lands().filter(x => x !== id).sort((a, b) => (b === to) - (a === to)); // where the shown quest goes is always the first answer
    if (!l.length) { ui.toast('The stones are cold. They hum very quietly', 'info'); return; } const c = await ui.dialogue({ who: 'Moon gate', role: 'Old magic', lines: ['The light in the arch is waiting. Where to?'], choices: [...l.map(x => ({ label: REGION_INFO[x].name, id: x })), { label: 'Stay here', id: 'no' }] }); if (c && c !== 'no') G.travel(c); }

  // ---------- things shared by all regions ----------
  function chest(c) {
    const s = S(), taken = () => S().chests.includes(c.id), p = G.settle(c.x, c.z), x = p.x, z = p.z, ry = Math.atan2(-x, -z + 0.01);
    piece(x, z, k => { k.box(1.3, 0.62, 0.85, '#8a5230', { y: 0.36, vary: 0.05 }); for (const a of [-0.55, 0, 0.55]) k.box(0.13, 0.68, 0.9, '#d9a441', { x: a, y: 0.36 }); k.box(1.36, 0.1, 0.92, '#5a3422', { y: 0.08 }).box(1.1, 0.05, 0.6, '#ffe9a0', { y: 0.62, glow: 0.8 }); }, { ry });
    const y = heightAt(x, z), lid = piece(x, z, k => { k.add(new THREE.CylinderGeometry(0.43, 0.43, 1.3, 9, 1, false, 0, Math.PI), '#9c6238', { rz: Math.PI / 2, ry: 0, z: 0.42 }); for (const a of [-0.55, 0, 0.55]) k.add(new THREE.CylinderGeometry(0.46, 0.46, 0.13, 9, 1, false, 0, Math.PI), '#e7b64c', { rz: Math.PI / 2, x: a, z: 0.42 }); k.box(0.24, 0.26, 0.1, '#ffd76a', { y: 0, z: 0.87, glow: 0.5 }); }, { ry, y: y + 0.66 });
    const hinge = V(-Math.sin(ry) * 0.42, 0, -Math.cos(ry) * 0.42); lid.position.x += hinge.x; lid.position.z += hinge.z; lid.rotation.order = 'YXZ'; let k = taken() ? 1 : 0; lid.rotation.x = -k * 1.9;
    spot({ x, z, r: 2.6, text: 'Open the chest', when: () => !taken(), blip: 1, act() { S().chests.push(c.id); const o = CHESTS[c.id]; audio.sfx('chest'); popPart(x, z, '#ffe08a', 40); fx.beam(V(x, y, z), 1.1, 7, '#ffd76a', 1.4); give({ ...o, coins: 0 }); fx.drop(V(x, y, z), Math.min(20, o.coins / 5 | 0), 0); S().coins += o.coins - Math.min(20, o.coins / 5 | 0); const got = [o.coins + ' coins', o.hp && o.hp + ' red', o.mp && o.mp + ' blue'].filter(Boolean).join(', '); ui.toast(got, 'loot'); G.save(); } });
    ticks.push(dt => { const t = taken() ? 1 : 0; if (k !== t) { k = Math.abs(k - t) < 0.01 ? t : damp(k, t, 7, dt); lid.rotation.x = -k * 1.9; } else if (!t && dist2d(x, z, pos.x, pos.z) < 30 && Math.random() < dt * 4) fx.spark(x + R(0.6), y + R(0.5, 1), z + R(0.5), 0, R(0.4, 1), 0, '#ffe08a', 1.7, 1.2, 0.26, 0, { shape: 1 }); });
  }
  function tablet(t) {
    const p = G.settle(t.x, t.z), x = p.x, z = p.z, read = () => S().tablets.includes(t.id), m = piece(x, z, k => { k.box(1.1, 0.3, 0.7, '#747b96', { y: 0.08 }).box(0.85, 1.35, 0.24, '#5f7fc0', { y: 0.85, rx: -0.16, vary: 0.05 }).cyl(0.42, 0.42, 0.24, '#5f7fc0', { y: 1.5, z: 0.1, rx: 1.41 }, 12); for (let i = 0; i < 4; i++) k.box(0.5 - (i % 2) * 0.16, 0.06, 0.05, '#bfe9ff', { y: 0.45 + i * 0.22, z: 0.2 - i * 0.036, glow: 0.6, ring: 1, vary: 0 }); k.cyl(0.16, 0.16, 0.05, '#fff1b0', { y: 1.42, z: 0.24, rx: 1.41, glow: 0.8, ring: 1, vary: 0 }, 12); }, { ry: Math.atan2(-x, -z), lit: read() ? 0.15 : 1 });
    spot({ x, z, text: 'Read the blue stone', blip: () => !read(), async act() { const first = !read(); if (first) { S().tablets.push(t.id); audio.sfx('chime'); popPart(x, z, '#8fd8ff'); after(0.3, () => G.gainXp(60)); } m.lit.value = 0.15; await ui.dialogue({ who: 'Blue stone', role: `Moon tablet ${S().tablets.length} of 6`, lines: [TABLETS[t.id].text], choices: [{ label: 'Go on', id: 'ok' }] }); if (first) { const d = side('tablets'); if (d.on && !d.done) { d.n = S().tablets.length - 1; sideCount('tablets'); } G.save(); } } });
    ticks.push(dt => { if (!read() && Math.random() < dt * 3) fx.spark(x + R(0.5), m.position.y + R(0.4, 1.6), z + R(0.4), 0, R(0.3, 0.9), 0, '#8fd8ff', 1.6, 1.3, 0.24); });
  }
  function fire(x, z, y = heightAt(x, z)) {
    flame(x, y + 0.15, z, 1.35, '#ff7a22', 1.1); spot({ x, z, r: 3.3, text: () => night() ? 'Rest until morning' : 'Rest until the moon is up', act: () => rest() });
    ticks.push(dt => { if (dist2d(x, z, pos.x, pos.z) < 40 && Math.random() < dt * 9) fx.spark(x + R(0.4), y + 0.6, z + R(0.4), R(0.4), R(1.2, 2.8), R(0.4), '#ffb04a', 1.6, R(0.7, 1.5), 0.16, 0.04, { drag: 0.4 }); });
  }
  function rest() { G.skipTo(night() ? 0.36 : 0.92); H.hp = G.D.maxHp; H.mp = G.D.maxMp; audio.sfx('bloom'); ui.toast(night() ? 'You doze until the birds start' : 'You doze until the moon is up', 'info'); G.save(); }
  function gate() {
    const g = LAYOUT.gate, y = heightAt(g.x, g.z), p = glow('portal', new THREE.CircleGeometry(2.05, 40), g.x, y + 3.1, g.z, '#6fd8ff', 0); p.scale.y = 1.25; spot({ x: g.x, z: g.z, r: 3.2, text: 'Step into the moon gate', when: () => S().stage >= Q.maren, act: useGate });
    const lit = piece(g.x, g.z, k => { for (let i = 0; i < 16; i++) { const a = i / 16 * T; if (i % 4) k.box(0.62, 0.08, 0.14, '#8fe8ff', { x: Math.cos(a) * 2.35, z: Math.sin(a) * 2.35, y: 0.54, ry: -a + 1.571, ring: 1, glow: 0.3, vary: 0 }); } }, { lit: 0 }); lit.castShadow = false;
    ticks.push(dt => { const o = S().stage >= Q.maren ? 1 : S().stage === 5 ? 0.25 : 0; p.k.value = damp(p.k.value, G.camera.position.z > g.z - 1.5 ? 0 : o * (0.55 + 0.25 * U.uNight.value), 4, dt); /* never between the eye and the hero */ p.visible = p.k.value > 0.01; lit.lit.value = p.k.value * 1.4; if (o && dist2d(g.x, g.z, pos.x, pos.z) < 40 && Math.random() < dt * 8 * o) { const a = R(0, T); fx.spark(g.x + Math.cos(a) * 2, y + 3.1 + Math.sin(a) * 2.4, g.z + R(0.4), -Math.cos(a) * 1.2, -Math.sin(a) * 1.2, R(0.4), '#8fe8ff', 1.5, 1.2, 0.26); } });
  }

  /** the gates that are always open: one step in, and you are on the other side */
  const signs = [];
  function moonGates() { for (const to in L.gates) {
    const g = L.gates[to], ry = g.ry || 0, y = heightAt(g.x, g.z), nx = Math.sin(ry), nz = Math.cos(ry), info = REGION_INFO[to], p = glow('portal', new THREE.CircleGeometry(2.05, 40), g.x, y + 3.1, g.z, '#6fd8ff', 0); p.scale.y = 1.25; p.rotation.y = ry; p.material.side = THREE.DoubleSide;
    signs.push({ id: 'gate-' + to, x: g.x, y: y + 7.1, z: g.z, text: info.name, sub: info.lv }); spot({ x: g.x, z: g.z, r: 3.6, text: 'Go to ' + info.name.replace(/^The/, 'the'), when: () => !G.boss, act() { G.travel(to); } });
    const side = v => (v.x - g.x) * nx + (v.z - g.z) * nz > 0; ticks.push(dt => { const d = dist2d(g.x, g.z, pos.x, pos.z), hide = d < 9 && side(G.camera.position) !== side(pos); p.k.value = damp(p.k.value, hide ? 0 : 0.75 + 0.2 * U.uNight.value, 5, dt); p.visible = p.k.value > 0.01; if (d < 40 && Math.random() < dt * 10) { const a = R(0, T), q = Math.cos(a) * 2; fx.spark(g.x + q * nz, y + 3.1 + Math.sin(a) * 2.4, g.z - q * nx, 0, R(0.3, 1), 0, '#8fe8ff', 1.5, 1.2, 0.26); } });
  } }
  const WAY = { meadow: ['toad', 'hang'], toad: ['meadow', 'hang'], hang: ['toad'] }, nextGate = r => L.gates ? L.gates[r] || L.gates[id === 'meadow' ? 'toad' : WAY[id][0]] : L.gate;
  /** the first chapter, seen from another land */
  function homeward(w) { out.title = w.title; out.progress = []; out.region = 'meadow'; return set(nextGate('meadow'), 'Take the moon gate back to Larkmoon Fields'); }

  const wonders = createWonders({ G, piece, spot, ticks, bin: mats, give });
  // ---------- the regions ----------
  const build = {
    toad() { fire(L.fire.x, L.fire.z); },
    hang() { fire(L.fire.x, L.fire.z); wonders.castle(L); },
    meadow() {
      for (const c of MEADOW_CHESTS) chest(c); if (MORE_LANDS) for (const t of ['t1', 't2']) tablet({ id: t, ...TABLETS[t] });
      wonders.meadow(L); challenge('bristle', L.bristle, 'Challenge Old Bristle', 11); // his wallow
      piece(L.bristle.x, L.bristle.z, k => { for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.4; k.ball(0.8 + (i % 3) * 0.35, i & 1 ? '#8f9290' : '#a7a69a', { x: Math.cos(a) * 11.2, z: Math.sin(a) * 11.2, y: heightAt(L.bristle.x + Math.cos(a) * 11.2, L.bristle.z + Math.sin(a) * 11.2) - heightAt(L.bristle.x, L.bristle.z) + 0.2, sy: 0.8, vary: 0.2 }); } });
      apples(); { const party = S().stage === Q.home; if (party) { const f = { x: 9.5, z: 22 }; piece(0, 0, k => campfire(k, f.x, f.z, G.world.colliders), { y: 0 }); fire(f.x, f.z); npc('maren', 6.6, 23.6, 1.9); npc('bram', 12.6, 23.4, -1.9); npc('pip', 8.6, 18.8, 0.2); npc('orsel', 12.2, 19.6, -0.9); } let n = 0; ticks.push(dt => { if (!MORE_LANDS || S().stage < Q.end || !night() || (n -= dt) > 0) return; n = R(0.7, 2.4); const x = R(16), z = -6 + R(14), y = heightAt(x, z) + R(13, 19), c = ['#ffd76a', '#8ff3ff', '#ff9ad0', '#b58cff', '#7dffb4'][Math.random() * 5 | 0]; fx.burst(V(x, y, z), 46, c, { speed: 9, up: 1, g: -3, life: 1.7, size: 0.5, gain: 2.2, shape: 1, drag: 1.2 }); audio.sfx('meteor', { vol: 0.25, pitch: 1.6 }); }); }
    },
    mere() {
      npc('maren', L.maren.x, L.maren.z, 0.5); npc('bram', L.bram.x, L.bram.z, -0.7); fire(L.fire.x, L.fire.z); for (const c of L.chests) chest(c); for (const t of L.tablets) tablet(t); challenge('king', L.king, 'Challenge the Reed King', 12);
      lanterns(); clues(); pip(); mirrors(); fireflies(); race();
      const mist = glow('curtain', new THREE.PlaneGeometry(9, 5).translate(0, 2.5, 0), 0, -0.7, 38.5, '#bfe6ff', 0.9), m2 = glow('curtain', new THREE.CylinderGeometry(23, 23, 5.5, 48, 1, true).translate(0, 2.75, 0), L.shrine.x, -0.7, L.shrine.z, '#a8d8ff', 0.55); ticks.push(dt => { const o = S().stage >= Q.tolla ? 0 : 1; mist.k.value = damp(mist.k.value, o * 0.9, 1.2, dt); m2.k.value = damp(m2.k.value, o * 0.55, 1.2, dt); mist.visible = m2.visible = mist.k.value > 0.02; });
    },
    heights() {
      npc('orsel', L.orsel.x, L.orsel.z, 0.4); fire(L.fire.x, L.fire.z); for (const c of L.chests) chest(c); for (const t of L.tablets) tablet(t); lamp(); stars(); door(); seals(); lenses(); whitefox();
    },
  };
  function challenge(kind, at, text, r) { const who = SIDE[kind]; at.boss = { x: at.x, z: at.z, r }; spot({ x: at.x, z: at.z, r: 5, text, when: () => !G.boss && (side(kind).on || side(kind).done) && !(side(kind).ready), act: () => G.startBoss(kind, at.boss) }); void who; }

  // golden apples that run away
  function apples() {
    const list = []; for (let i = 0; i < 5; i++) { const a = i / 5 * T, x = L.orchard.x + Math.cos(a) * 9, z = L.orchard.z + Math.sin(a) * 9; const m = piece(x, z, k => { k.ball(0.36, '#ffc22e', { y: 0.55, glow: 0.7 }, 2).cyl(0.03, 0.04, 0.22, '#5a3422', { y: 0.96, rz: 0.2 }, 5).box(0.24, 0.03, 0.12, '#6cc24a', { x: 0.13, y: 1, rz: 0.4 }); for (const s of [-1, 1]) k.ball(0.055, '#2b1712', { x: s * 0.13, y: 0.62, z: 0.31, sy: 1.4 }).ball(0.02, '#fff', { x: s * 0.13 + 0.02, y: 0.66, z: 0.35, glow: 1 }).cyl(0.035, 0.035, 0.26, '#7a4a2c', { x: s * 0.13, y: 0.14 }, 5).ball(0.075, '#e0574f', { x: s * 0.13, y: 0.04, z: 0.04, sy: 0.6 }); }); list.push({ m, x, z, yaw: a, v: 0, on: true, t: R(0, 3), wait: 0 }); }
    live.apples = list; ticks.push(dt => {
      const d = side('apples'), act = d.on && !d.ready; let left = SIDE.apples.of - d.n; for (const o of list) {
        const show = act && o.on && left-- > 0; o.m.visible = show; if (!show) continue; o.t += dt; const dx = o.x - pos.x, dz = o.z - pos.z, dd = Math.hypot(dx, dz), scared = dd < 7.5; if (scared) { let y = Math.atan2(dx, dz) + Math.sin(o.t * 2.3) * 0.7; const hx = o.x - L.orchard.x, hz = o.z - L.orchard.z, h = Math.hypot(hx, hz); if (h > 13) y += angleDelta(y, Math.atan2(-hx, -hz)) * clamp((h - 13) / 5); o.yaw += angleDelta(o.yaw, y) * Math.min(1, dt * 9); }
        o.v = damp(o.v, scared ? 6.1 : 0, 5, dt); const c = G.confine(o.x + Math.sin(o.yaw) * o.v * dt, o.z + Math.cos(o.yaw) * o.v * dt, 0.3); if (scared && dist2d(c.x, c.z, o.x, o.z) < o.v * dt * 0.4) o.yaw += dt * 9; o.x = c.x; o.z = c.z; const hop = Math.abs(Math.sin(o.t * (o.v > 1 ? 13 : 3))); o.m.position.set(o.x, heightAt(o.x, o.z) + hop * (o.v > 1 ? 0.3 : 0.06), o.z); o.m.rotation.set(0, scared || o.v > 0.5 ? o.yaw : Math.atan2(-dx, -dz), Math.sin(o.t * 13) * 0.16 * clamp(o.v / 5)); if (Math.random() < dt * 5) fx.spark(o.x + R(0.4), o.m.position.y + 0.6, o.z + R(0.4), 0, 0.8, 0, '#ffe27a', 1.7, 0.8, 0.26, 0, { shape: 1 });
        if (dd < 1.35) { o.on = false; popPart(o.x, o.z, '#ffd76a', 30, 0.6); audio.sfx('coin'); ui.toast('Got one!', 'loot'); sideCount('apples'); }
      }
    });
  }

  // ---------- Mirrormere quests ----------
  function lanterns() {
    const COL = { heron: '#bfe6ff', fish: '#6fd8ff', frog: '#9af07a', moon: '#ffe08a' }; const fl = L.lanterns.map(l => { const f = flame(l.x, heightAt(l.x, l.z) + 2.36, l.z, 0.72, COL[l.sign], 0); return f; });
    const lit = i => S().stage > Q.lanterns || (S().stage === Q.lanterns && LANTERN_ORDER.indexOf(L.lanterns[i].sign) < S().count);
    L.lanterns.forEach((l, i) => spot({ x: l.x, z: l.z, text: `Light the ${l.sign} lantern`, when: () => S().stage === Q.lanterns && !S().turnin && !lit(i), act() {
      if (LANTERN_ORDER[S().count] === l.sign) { popPart(l.x, l.z, COL[l.sign], 34, 2.4); audio.sfx('chime', { pitch: 0.8 + S().count * 0.15 }); fx.flashLight(V(l.x, heightAt(l.x, l.z) + 1, l.z), COL[l.sign], 80); count(); }
      else { S().count = 0; audio.sfx('deny'); audio.sfx('gust'); ui.toast('Whoosh. Wrong order, they all go out', 'warn'); G.refreshQuest(); after(0.6, () => { const a = R(0, T), c = G.reachable(l.x, l.z, l.x + Math.cos(a) * 5, l.z + Math.sin(a) * 5), e = G.spawn('wisp', c.x, c.z, 8); e.aggro = true; e.seen = 12; }); }
    } }));
    ticks.push(dt => fl.forEach((f, i) => { f.k.value = damp(f.k.value, lit(i) ? 1.1 : 0, 4, dt); f.visible = f.k.value > 0.02; if (f.visible && Math.random() < dt * 3) fx.spark(f.position.x, f.position.y + 0.5, f.position.z, R(0.3), 1, R(0.3), COL[L.lanterns[i].sign], 1.4, 1, 0.2); }));
  }
  function clues() {
    const B = [k => { k.cyl(0.05, 0.06, 1.7, '#6f8a3a', { y: 0.7, rz: 0.1 }, 5).cyl(0.09, 0.09, 0.34, '#7a4526', { x: -0.09, y: 1.55, rz: 0.1 }, 7).box(0.16, 0.5, 0.1, '#ffce3a', { x: 0.1, y: 1.0, rz: 0.3, glow: 0.5 }).box(0.15, 0.42, 0.1, '#ff9a3c', { x: 0.25, y: 0.68, rz: 0.5, glow: 0.5 }).box(0.22, 0.14, 0.2, '#ffce3a', { x: 0, y: 1.22, glow: 0.5 }); },
      k => { k.ball(0.42, '#8a5230', { y: 0.12, sy: 0.4, sz: 0.55 }).cyl(0.02, 0.03, 0.8, '#5a3422', { y: 0.55 }, 5).box(0.42, 0.4, 0.03, '#fff1d6', { x: 0.2, y: 0.62, ry: 0.2, glow: 0.4 }).box(0.1, 0.08, 0.04, '#e0574f', { x: 0.05, y: 0.92 }); },
      k => { k.box(0.1, 0.05, 1.05, '#c98f4a', { y: 0.3, rx: -0.5 }).box(0.42, 0.07, 0.09, '#7a4a2c', { y: 0.13, z: 0.3, rx: -0.5 }).ball(0.2, '#7d8990', { y: 0.05, z: -0.35 }); }];
    const at = [...L.clues, L.lost]; L.clues.forEach((c, i) => { const m = piece(c.x, c.z, B[i], { s: 1.25, ry: i }), on = () => S().stage === Q.clues && S().count === i;
      spot({ x: c.x, z: c.z, r: 2.6, text: CLUES[i].text, when: on, async act() { audio.sfx('pickup'); popPart(c.x, c.z, '#ffe08a', 18); await ui.dialogue({ who: 'Clue', role: `${i + 1} of 3`, lines: [CLUES[i].find], choices: [{ label: 'Go on', id: 'ok' }] }); S().count = i + 1; G.refreshQuest(); G.save(); if (i === 2) { ui.toast('Croakers!', 'warn'); for (let j = 0; j < 3; j++) { const a = 2.2 + j * 1.1, p = G.reachable(c.x, c.z, c.x + Math.cos(a) * 8, c.z + Math.sin(a) * 8); after(j * 0.25, () => { const e = G.spawn('croaker', p.x, p.z, 8); e.aggro = true; e.seen = 14; }); } } sync(); } });
      ticks.push(dt => { m.visible = on(); if (m.visible) { const n = at[i + 1], a = Math.atan2(n.x - c.x, n.z - c.z); if (Math.random() < dt * 7) fx.spark(c.x + R(0.6), m.position.y + R(0.3, 1.2), c.z + R(0.6), 0, 0.9, 0, '#ffe08a', 1.8, 1, 0.28, 0, { shape: 1 }); void a; } }); });
  }
  function pip() {
    let o = null, state = '', hint = 0, call = 0; const ambush = [{ x: -70, z: -6 }, { x: -64, z: 18 }, { x: -46, z: 40 }], P = { x: 0, z: 0 };
    live.pip = { get o() { return o; }, get lost() { return S().stage === Q.escort && !S().turnin && o && dist2d(o.group.position.x, o.group.position.z, pos.x, pos.z) > 15; } };
    ticks.push(dt => {
      const s = S(), st = s.stage, want = st === Q.clues ? 'lost' : st === Q.escort && !s.turnin ? 'walk' : 'home';
      if (want !== state) { if (o && !(want === 'walk' || (want === 'home' && state === 'walk'))) { npcs.splice(npcs.indexOf(o), 1); o.dispose(); ui.untag('pip'); o = null; } state = want; if (want && !o) { const p = want === 'lost' ? L.lost : want === 'walk' ? (qd().p || L.lost) : L.pip; o = npc('pip', p.x, p.z, 0.6); if (want === 'lost') o.sit(true); } if (o && want === 'home') { o.sit(false); o.setHome(0.4); } }
      if (o && state === 'home') { const g = o.group.position, d = dist2d(g.x, g.z, L.pip.x, L.pip.z); if (d > 0.4) { walk(o, L.pip.x, L.pip.z, 4.5, dt); return; } }
      if (!o || state !== 'walk') { o && o.update(dt, pos, 0); return; }
      const g = o.group.position, d = dist2d(g.x, g.z, pos.x, pos.z); P.x = g.x; P.z = g.z; let danger = false; for (const e of foes) if (!e.dead && e.aggro && dist2d(e.p.x, e.p.z, g.x, g.z) < 11) { danger = true; break; }
      o.sit(danger); hint -= dt; call -= dt; if (danger) { o.update(dt, pos, 0); if (hint < 0) { hint = 12; ui.toast('Pip hides. Chase them off!', 'warn'); } }
      else if (d > 2.6 && d < 15) walk(o, pos.x, pos.z, d > 5 ? 6 : 4.4, dt); else { o.update(dt, pos, 0); if (d >= 15 && call < 0) { call = 9; ui.toast('"Wait for me!" Pip is too far behind', 'quest'); audio.sfx('talk', { pitch: 2 }); G.refreshQuest(); } }
      const a = qd().a || 0; if (a < ambush.length && dist2d(g.x, g.z, ambush[a].x, ambush[a].z) < 7) { qd().a = a + 1; qd().p = { x: g.x, z: g.z }; for (let i = 0; i < 2 + (a > 1); i++) { const w = R(0, T), c = G.reachable(g.x, g.z, g.x + Math.cos(w) * 9, g.z + Math.sin(w) * 9), e = G.spawn(a === 2 && i === 0 ? 'wisp' : 'croaker', c.x, c.z, 8); e.aggro = true; e.seen = 25; } G.save(); }
      if (dist2d(g.x, g.z, L.fire.x, L.fire.z) < 13) { o.cheer(2); count(); }
    });
  }
  function walk(o, x, z, sp, dt) { const g = o.group.position, y = Math.atan2(x - g.x, z - g.z); o.group.rotation.y += angleDelta(o.group.rotation.y, y) * (1 - Math.exp(-9 * dt)); const a = o.group.rotation.y, c = G.confine(g.x + Math.sin(a) * sp * dt, g.z + Math.cos(a) * sp * dt, 0.35, g.x, g.z); g.set(c.x, heightAt(c.x, c.z), c.z); o.update(dt, null, sp); }

  function mirrors() {
    const w = L.well, chain = [...L.mirrors, L.door], START = [3, 5, 2], beams = chain.map(() => beam('#bfeaff', 1.1)), top = c => V(c.x, heightAt(c.x, c.z) + 2.7, c.z), P = L.mirrors.map(top), W0 = V(w.x, heightAt(w.x, w.z) + 3.4, w.z - 2.7), end = V(L.door.x, 1.6, L.door.z), tmp = V(), yaw = [0, 0, 0], ang = [0, 0, 0];
    const right = L.mirrors.map((m, i) => Math.atan2(chain[i + 1].x - m.x, chain[i + 1].z - m.z)), turn = i => S().stage > Q.mirrors ? 0 : (qd().m || (qd().m = [...START]))[i];
    const disc = L.mirrors.map((m, i) => { yaw[i] = ang[i] = right[i] + turn(i) * T / 8; return piece(m.x, m.z, k => { k.add(new THREE.TorusGeometry(0.92, 0.12, 6, 22), '#d9a441', { y: 1.15 }).cyl(0.86, 0.86, 0.08, '#d8f2ff', { y: 1.15, rx: 1.571, ring: 1, glow: 0.35, vary: 0 }, 22).cyl(0.08, 0.1, 0.5, '#d9a441', { y: 0.1 }, 6); for (const s of [-1, 1]) k.ball(0.14, '#d9a441', { x: s * 1.05, y: 1.15 }); for (let j = 0; j < 7; j++) { const a = 0.5 + j / 6 * 2.14; k.box(0.16, 0.05 + 0.08 * Math.sin(j / 6 * 3.14), 0.08, '#fff1b0', { x: Math.cos(a) * 0.3, y: 2.55 - Math.sin(a) * 0.3, rz: -a + 1.571, glow: 0.6 }); } }, { y: heightAt(m.x, m.z) + 1.5, lit: 0 }); });
    let solved = 0, done = 0; const awake = () => (S().stage === Q.mirrors && night());
    L.mirrors.forEach((m, i) => spot({ x: m.x, z: m.z, r: 2.7, text: () => night() ? 'Turn the mirror' : 'The mirror sleeps until night', when: () => S().stage === Q.mirrors, act() { if (!night()) { ui.toast('Rest by the fire until the moon is up', 'info'); return; } const a = qd().m; turn(i); a[i] = (a[i] + 7) % 8; ang[i] -= T / 8; audio.sfx('clack', { pitch: 0.7, vol: 0.7 }); G.save(); } }));
    ticks.push(dt => {
      const on = awake(); let k = 0; while (k < 3 && turn(k) === 0) k++; for (let i = 0; i < 3; i++) { yaw[i] = damp(yaw[i], ang[i], 9, dt); disc[i].rotation.y = yaw[i]; disc[i].lit.value = damp(disc[i].lit.value, on && i <= k ? 1 : S().stage > Q.mirrors ? 0.35 : 0, 4, dt); }
      for (let i = 0; i < 4; i++) { const b = beams[i]; if (!on || i > k) { b.visible = false; continue; } if (i === 0) { aimBeam(b, W0, P[0], 1); continue; } const from = P[i - 1], hit = turn(i - 1) === 0 && Math.abs(angleDelta(yaw[i - 1], ang[i - 1])) < 0.05; if (hit) aimBeam(b, from, i === 3 ? end : P[i], 1); else { tmp.set(from.x + Math.sin(yaw[i - 1]) * 34, from.y - 0.4, from.z + Math.cos(yaw[i - 1]) * 34); aimBeam(b, from, tmp, 0.75); } }
      if (S().stage === Q.mirrors && k !== solved) { if (k > solved) { audio.sfx('chime', { pitch: 0.9 + k * 0.12 }); popPart(L.mirrors[k - 1].x, L.mirrors[k - 1].z, '#bfeaff', 30, 2.6); } solved = k; S().count = Math.min(2, k); G.refreshQuest(); }
      if (on && k === 3 && (done += dt) > 1.6) { done = -99; S().count = 2; audio.sfx('bell'); G.shake(0.5); fx.beam(V(L.door.x, -0.6, L.door.z), 3, 20, '#bfeaff', 2.4); ui.toast('The mist lifts. The drowned steps are open', 'quest'); count(); }
      if (on && Math.random() < dt * 20) { const a = R(0, T); fx.spark(w.x + Math.cos(a) * 1.7, heightAt(w.x, w.z) + 0.9, w.z + Math.sin(a) * 1.7, 0, R(1, 3), 0, '#bfeaff', 1.5, 1.4, 0.3); }
    });
    live.mirrorNext = () => { let k = 0; while (k < 3 && turn(k) === 0) k++; return L.mirrors[Math.min(2, k)]; };
  }
  function fireflies() { const g = L.glimmers.map(([x, z], i) => { const c = G.reachable(x, z, x + 0.1, z); return { x: c.x, z: c.z, wait: 0, i }; }); live.flies = g; const on = () => side('fireflies').on && !side('fireflies').ready && night(); live.fliesOn = on;
    ticks.push(dt => { if (!on()) return; for (const o of g) { o.wait -= dt; const d = dist2d(o.x, o.z, pos.x, pos.z); if (o.wait > 0 || d > 60) continue; const t = time * 0.9 + o.i * 2, x = o.x + Math.cos(t) * 1.1, z = o.z + Math.sin(t * 1.3) * 1.1, y = heightAt(o.x, o.z) + 1.3 + Math.sin(t * 2) * 0.4; fx.spark(x, y, z, 0, 0, 0, '#ffd76a', 2.2, 0.35, 0.95, 0.5); if (Math.random() < dt * 12) fx.spark(x, y, z, R(0.6), R(0.6), R(0.6), '#fff1b0', 1.8, 0.9, 0.22); if (d < 1.9) { o.wait = 90; popPart(o.x, o.z, '#ffe08a', 24, 1.3); sideCount('fireflies'); } } }); }

  // Pip's race: only this ring and the next one exist, so nothing else needs drawing
  let run = null; function startRace() { if (id !== 'mere') return; run = { i: 0, t: RACE, go: false }; ui.toast('The first ring is glowing. Go!', 'quest'); } const RACE = 46;
  function race() {
    const ring = [0, 1].map(i => glow('beam', new THREE.TorusGeometry(1.9, 0.16, 6, 30), 0, 0, 0, i ? '#6fd8ff' : '#ffd05a', i ? 0.5 : 1.3)); live.race = () => run; const pts = L.race;
    ticks.push(dt => {
      ring[0].visible = ring[1].visible = false; if (!run) return; if (S().region !== 'mere') { run = null; return; }
      if (run.go) { run.t -= dt; ui.setBoss({ name: `Ring ${run.i + 1} of ${pts.length}, ${Math.max(0, run.t).toFixed(0)} s`, hp: run.t, max: RACE }); if (run.t <= 0) { run = null; ui.setBoss(null); ui.toast('Too slow this time. Talk to Pip to try again', 'info'); audio.sfx('deny'); side('race').n = 0; G.refreshQuest(); return; } }
      for (let i = 0; i < 2; i++) { const p = pts[run.i + i]; if (!p) continue; const n = pts[run.i + i + 1] || pts[run.i + i], b = pts[run.i + i - 1] || p, y = heightAt(p[0], p[1]); ring[i].visible = true; ring[i].position.set(p[0], y + 1.9, p[1]); ring[i].rotation.y = Math.atan2(n[0] - b[0], n[1] - b[1]); ring[i].k.value = (i ? 0.45 : 1.2) + Math.sin(time * 5) * 0.15; }
      const p = pts[run.i]; if (dist2d(p[0], p[1], pos.x, pos.z) < 2.5) { run.go = true; run.i++; popPart(p[0], p[1], '#ffd05a', 24, 1.6); audio.sfx('coin', { pitch: 0.8 + run.i * 0.06 }); H.dashCd = 0; if (run.i >= pts.length) { const left = run.t; run = null; ui.setBoss(null); ui.toast(`Done with ${left.toFixed(1)} seconds left`, 'quest'); sideCount('race', 10); return; } side('race').n = run.i - 1; sideCount('race'); }
    });
  }

  // ---------- Silverpine Heights quests ----------
  function lamp() {
    const p = L.lamp, y = heightAt(p.x, p.z), f = flame(p.x, y + 1.72, p.z, 1.3, '#8fc8ff', 0); let D = null; const goal = { x: p.x, z: p.z, bite(n) { if (!D) return; D.hp -= Math.min(16, n * 0.4); audio.sfx('hurt', { pitch: 1.6, vol: 0.6 }); popPart(p.x, p.z, '#ff9ad0', 14, 2); } };
    const WAVES = [['mothling', 'mothling', 'mothling'], ['mothling', 'mothling', 'fox', 'mothling', 'fox'], ['mothling', 'fox', 'mothling', 'mothling', 'fox', 'sentinel']]; live.defend = () => D;
    const wipe = () => { for (const e of [...foes]) if (e.wave) G.removeFoe(e); };
    spot({ x: p.x, z: p.z, r: 3, text: 'Light the star lamp', when: () => S().stage === Q.lamp && !S().turnin && !D, act() { D = { hp: 100, w: S().count, t: 3.5, n: 0 }; G.skipTo(0.95); audio.sfx('bloom'); fx.beam(V(p.x, y, p.z), 1.5, 16, '#8fc8ff', 2); ui.banner('Keep it burning', 'They are coming'); } });
    ticks.push(dt => {
      const on = D || S().stage > Q.lamp || (S().stage === Q.lamp && S().turnin); f.k.value = damp(f.k.value, on ? (D ? 0.35 + D.hp / 100 * 0.9 : 0.95) : 0, 3, dt); f.visible = f.k.value > 0.02; if (f.visible && Math.random() < dt * 8) fx.spark(p.x + R(0.3), y + 2.4, p.z + R(0.3), R(0.4), R(1, 2), R(0.4), '#bfe0ff', 1.6, 1.2, 0.2);
      if (!D) return; if (H.dead) { wipe(); D = null; ui.setBoss(null); return; }
      D.t -= dt; let alive = 0; for (const e of foes) if (e.wave && !e.dead) alive++;
      ui.setBoss({ name: `Star lamp, wave ${Math.min(3, D.w + 1)} of 3`, hp: D.hp, max: 100 });
      if (D.hp <= 0) { wipe(); D = null; ui.setBoss(null); ui.banner('The lamp went out', 'Light it again when you are ready'); audio.sfx('deny'); return; }
      const list = WAVES[D.w]; if (D.n < list.length) { if (D.t <= 0) { D.t = 1.1; const k = list[D.n], c = L.waves[(D.n + D.w) % 3], e = G.spawn(k, c.x + R(2), c.z + R(2), 12); e.wave = 1; e.aggro = true; e.seen = 999; e.noLeash = 1; if (k === 'mothling') e.goalAt = goal; D.n++; } }
      else if (!alive && D.t < 0) { D.w++; D.n = 0; D.t = 5; D.hp = Math.min(100, D.hp + 30); const last = D.w >= 3; if (last) { D = null; ui.setBoss(null); } else ui.toast('They fall back. More are coming', 'quest'); count(); }
    });
  }
  function stars() {
    const list = [0, 1, 2].map(i => ({ m: piece(0, 0, k => { for (let j = 0; j < 5; j++) { const a = j / 5 * T; k.add(new THREE.ConeGeometry(0.17, 0.62, 4), '#fff1b0', { x: Math.sin(a) * 0.34, y: 0.5 + Math.cos(a) * 0.34, rz: -a, sz: 0.6, glow: 1.4, ring: 1, vary: 0 }); } k.ball(0.27, '#ffe27a', { y: 0.5, sz: 0.7, glow: 1.4, ring: 1, vary: 0 }); }, { lit: 1 }), st: 0, t: 0, x: 0, z: 0, i })); let next = 2; const c = L.starfield, on = () => S().stage === Q.stars && !S().turnin && night(); live.stars = list;
    ticks.push(dt => {
      const near = dist2d(c.x, c.z, pos.x, pos.z) < 30; for (const o of list) { o.m.visible = o.st === 2; if (!o.st) continue; o.t -= dt; if (o.st === 1) { if (o.t <= 0) { o.st = 2; o.t = 7.5; const p = V(o.x, heightAt(o.x, o.z) + 0.3, o.z); fx.burst(p, 40, '#fff1b0', { speed: 9, up: 5, shape: 1 }); fx.decal(o.x, o.z, 5, 0, '#ffe9a0', 0.6); fx.flashLight(p, '#ffe9a0', 90); audio.sfx('meteor', { pitch: 1.2 }); G.shake(0.2); } continue; }
        const k = clamp(o.t / 7.5); o.m.position.set(o.x, heightAt(o.x, o.z) + 0.25 + Math.sin(time * 3 + o.i) * 0.12, o.z); o.m.rotation.y += dt * 2.4; o.m.lit.value = 0.15 + k; o.m.scale.setScalar(0.7 + k * 0.5); if (Math.random() < dt * 18 * k) fx.spark(o.x + R(0.5), o.m.position.y + R(0.2, 1), o.z + R(0.5), 0, 1.2, 0, '#ffe9a0', 1.8, 0.8, 0.3, 0, { shape: 1 });
        if (dist2d(o.x, o.z, pos.x, pos.z) < 1.8 && on()) { o.st = 0; popPart(o.x, o.z, '#fff1b0', 36, 0.6); G.gainMat('star', 1); count(); } else if (o.t <= 0) { o.st = 0; fx.burst(V(o.x, heightAt(o.x, o.z) + 0.5, o.z), 14, '#8a94c0', { speed: 2, up: 1 }); } }
      if (!on() || !near || (next -= dt) > 0) return; next = 3.1; const o = list.find(s => !s.st); if (!o) return; const a = R(0, T), r = R(4, 15), p = G.reachable(c.x, c.z, c.x + Math.cos(a) * r, c.z + Math.sin(a) * r); o.x = p.x; o.z = p.z; o.st = 1; o.t = 2.1; const y = heightAt(o.x, o.z); fx.decal(o.x, o.z, 2.6, 2, '#ffe27a', 2.1); fx.orb(V(o.x - 14, y + 30, o.z - 10), 14 / 2.1, -30 / 2.1, 10 / 2.1, 0.5, '#fff1b0', 2.1); audio.sfx('chime', { pitch: 1.5, vol: 0.5, pan: pan(o) });
    });
  }
  function door() {
    const d = L.door, y = heightAt(d.x, d.z), leaf = [-1, 1].map(s => piece(d.x, d.z, k => { k.box(2.15, 6.4, 0.55, '#5b6796', { x: s * 1.08, y: 3.1, vary: 0.05 }); for (let i = 0; i < 4; i++) k.box(1.8, 0.12, 0.62, '#d9a441', { x: s * 1.08, y: 0.9 + i * 1.5 }); for (let i = 0; i < 9; i++) { const a = -1.57 + i / 8 * 3.14, w = 0.1 + 0.22 * Math.sin(i / 8 * 3.14); k.box(w, 0.34, 0.66, '#fff1b0', { x: s * (0.22 + Math.cos(a) * 1.05), y: 3.6 + Math.sin(a) * 1.05, rz: s * a, glow: 0.5, ring: 1, vary: 0 }); } }, { lit: 0.2 }));
    const st = L.stones.map((c, i) => { const m = piece(c.x, c.z, k => { const col = NOTE[i][1]; k.add(new THREE.CylinderGeometry(0.42, 0.68, 2.5, 6), '#8d93ac', { y: 1.4, vary: 0.05 }).add(new THREE.ConeGeometry(0.42, 0.6, 6), '#a4a9ba', { y: 2.95 }); for (let j = 0; j < 6; j++) { const a = j / 6 * T + 0.52; k.box(0.12, 1.5, 0.06, col, { x: Math.sin(a) * 0.5, z: Math.cos(a) * 0.5, y: 1.5, ry: a, rx: -0.1, glow: 0.7, ring: 1.6, vary: 0 }); } k.ball(0.24, col, { y: 3.45, glow: 1, ring: 1.6, vary: 0 }); }, { lit: 0.15 }); m.on = 0; return m; });
    let seq = [], at = 0, mode = 'wait', t = 0, i = 0, op = S().stage > Q.door ? 1 : 0; const LEN = [3, 4, 5]; live.doorMode = () => mode;
    const ring = n => { st[n].on = 1; audio.sfx('bell', { pitch: NOTE[n][2] * 1.6, vol: 0.8, pan: pan(L.stones[n]) }); fx.decal(L.stones[n].x, L.stones[n].z, 2.4, 0, NOTE[n][1], 0.6); popPart(L.stones[n].x, L.stones[n].z, NOTE[n][1], 14, 3); };
    const start = () => { const len = LEN[S().count] || 5; if (seq.length !== len) { seq = []; for (let k = 0; k < len; k++) { let n; do n = Math.random() * 4 | 0; while (n === seq[k - 1]); seq.push(n); } } mode = 'sing'; i = 0; t = 0.8; at = 0; live.seq = seq; };
    spot({ x: d.x, z: d.z + 1.5, r: 4.5, text: () => mode === 'play' ? 'Listen again' : 'Listen to the door', when: () => S().stage === Q.door && mode !== 'sing', act() { start(); ui.toast('Watch the stones', 'quest'); G.refreshQuest(); } });
    L.stones.forEach((c, n) => spot({ x: c.x, z: c.z, r: 2.5, text: `Touch the ${NOTE[n][0]} stone`, when: () => S().stage === Q.door && mode === 'play', act() { ring(n); if (seq[at] === n) { if (++at >= seq.length) { mode = 'wait'; after(0.7, () => { audio.sfx('levelup', { pitch: 0.9 + S().count * 0.1 }); fx.decal(0, L.choir.z, 13, 0, '#fff1b0', 1); if (S().stage === Q.door) { count(); if (S().stage === Q.door) after(1.4, start); } }); } } else { mode = 'wait'; at = 0; audio.sfx('deny'); ui.toast('Not quite. It sings again', 'warn'); after(1.2, start); } G.refreshQuest(); } }));
    ticks.push(dt => {
      for (const m of st) { m.on = Math.max(0, m.on - dt * 1.8); m.lit.value = 0.12 + m.on * 2.4 + (S().stage === Q.door && mode === 'play' ? 0.25 : 0); } if (mode === 'sing' && S().stage === Q.door && (t -= dt) < 0) { if (i < seq.length) { ring(seq[i++]); t = 0.72; } else { mode = 'play'; ui.toast('Now you', 'quest'); G.refreshQuest(); } }
      const o = S().stage > Q.door ? 1 : 0; if (op !== o) { op = Math.min(1, op + dt * 0.45); if (Math.random() < dt * 30) fx.spark(R(3), y + R(0, 1), d.z + R(1), R(1), 2, R(1), '#d8d4e8', 0.7, 0.8, 0.6, 1); } const e = op * op * (3 - 2 * op); leaf[0].position.x = d.x - e * 2.15; leaf[1].position.x = d.x + e * 2.15; for (const m of leaf) { m.lit.value = 0.2 + op * 0.8; m.visible = op < 1; }
    });
  }
  function seals() {
    const GUARD = [[['sentinel', 14]], [['sentinel', 13], ['fox', 13], ['fox', 13]], [['wisp', 14], ['wisp', 14], ['wisp', 14]]], done = i => S().stage > Q.seals || (qd().s || (qd().s = [0, 0, 0]))[i], up = [0, 0, 0];
    const ps = L.seals.map((c, i) => piece(c.x, c.z, k => { k.cyl(1.25, 1.45, 0.4, '#747b96', { y: 0.12 }, 8).cyl(0.75, 0.95, 0.7, '#a4a9ba', { y: 0.6 }, 8); for (let j = 0; j < 4; j++) { const a = j * 1.571 + 0.785; k.push(Math.cos(a) * 0.95, 0.3, Math.sin(a) * 0.95, -a, 0, 0.18).box(0.24, 1.7, 0.24, '#8d93ac', { y: 0.8 }).box(0.08, 1.1, 0.26, '#c7a2ff', { y: 0.85, ring: 1.4, glow: 0.4, vary: 0 }).pop(); } k.add(new THREE.OctahedronGeometry(0.42), '#d9b8ff', { y: 1.75, sy: 1.4, ring: 1.8, glow: 0.8, vary: 0 }); }, { lit: done(i) ? 0 : 1 })); live.sealDone = done;
    L.seals.forEach((c, i) => { const guards = () => { for (const e of foes) if (e.seal === i + 1 && !e.dead) return true; return false; };
      spot({ x: c.x, z: c.z, r: 2.8, text: () => guards() ? 'The guards still hold it' : 'Quiet the seal', when: () => S().stage === Q.seals && !done(i), act() { if (guards()) { ui.toast('Beat the guards first', 'info'); audio.sfx('deny'); return; } qd().s[i] = 1; audio.sfx('rift'); audio.sfx('bell', { pitch: 0.8 }); popPart(c.x, c.z, '#d9b8ff', 60, 1.7); fx.decal(c.x, c.z, 8, 0, '#d9b8ff', 0.9); fx.beam(V(c.x, heightAt(c.x, c.z), c.z), 1.4, 18, '#c7a2ff', 2); G.shake(0.5); count(); } });
      ticks.push(dt => { ps[i].lit.value = damp(ps[i].lit.value, done(i) ? 0.05 : 1, 3, dt); if (S().stage !== Q.seals || done(i)) return; if (!up[i] && dist2d(c.x, c.z, pos.x, pos.z) < 12) { up[i] = 1; ui.toast('The seal wakes its guards', 'warn'); audio.sfx('howl', { pitch: 0.7 }); GUARD[i].forEach(([k, lv], j) => { const a = j / GUARD[i].length * T + 0.6, p = G.reachable(c.x, c.z + 2, c.x + Math.cos(a) * 4.6, c.z + Math.sin(a) * 4.6), e = G.spawn(k, p.x, p.z, lv); e.seal = i + 1; e.aggro = true; e.seen = 30; fx.decal(p.x, p.z, 2.4, 3, '#c7a2ff', 0.9); }); } }); });
    const s = L.stair, cur = glow('curtain', new THREE.PlaneGeometry(9.5, 5.6).translate(0, 2.8, 0), s.x, heightAt(s.x, s.z) - 0.2, s.z + 1.8, '#c7a2ff', 1); ticks.push(dt => { const o = S().stage > Q.seals ? 0 : 1; cur.k.value = damp(cur.k.value, o, 1.4, dt); cur.visible = cur.k.value > 0.02; });
  }
  function lenses() {
    const ls = L.lenses.map(c => { const y = heightAt(c.x, c.z); return { ...c, y, k: 0, on: 0, m: piece(c.x, c.z, k => { k.add(new THREE.TorusGeometry(0.72, 0.1, 6, 20), '#d9a441', { y: 0 }).cyl(0.66, 0.66, 0.12, '#fff1b0', { rx: 1.571, ring: 1.6, glow: 0.3, vary: 0 }, 20); }, { y: y + 2.3, lit: 0.1, ry: Math.atan2(L.arena.x - c.x, L.arena.z - c.z) }), b: beam('#fff1b0', 1.4) }; }); let act = false; const top = V(), a = V(), rays = [0, 1, 2, 3].map(() => beam('#fff1b0', 1.5)), r1 = V(), r2 = V(); let rayT = 0, rk = 0;
    G.lenses = b => { act = b; for (const l of ls) { l.k = 0; l.on = 0; } if (b) ui.toast('Stand by a lens to wake it', 'quest'); }; G.lensesLit = () => ls[0].on + ls[1].on + ls[2].on; live.lens = () => { if (!act) return null; let best = null, bd = 1e9; for (const l of ls) if (!l.on) { const d = dist2d(l.x, l.z, pos.x, pos.z); if (d < bd) { bd = d; best = l; } } return best; };
    G.rays = (e, o, on) => { rayT = 0.1; rk = on ? 0.75 : 0.25; r1.set(e.p.x, heightAt(e.p.x, e.p.z) + 0.75, e.p.z); for (let i = 0; i < 4; i++) if (i < o.n) { const y = o.a + i * T / o.n; r2.set(r1.x + Math.sin(y) * 17, r1.y, r1.z + Math.cos(y) * 17); rays[i].scale.x = rays[i].scale.y = on ? 1.5 : 0.5; aimBeam(rays[i], r1, r2, rk); } };
    ticks.push(dt => { if ((rayT -= dt) < 0) for (const r of rays) r.visible = false; const v = G.boss; for (const l of ls) {
      if (act && !l.on) { const d = dist2d(l.x, l.z, pos.x, pos.z); l.k = clamp(l.k + (d < 2.6 && !H.dead ? dt / 1.5 : -dt * 0.5)); if (d < 2.6) { if (Math.random() < dt * 40) { const w = R(0, T); fx.spark(l.x + Math.cos(w) * 1.6, l.y + R(0.4, 3), l.z + Math.sin(w) * 1.6, -Math.cos(w) * 2, 0.4, -Math.sin(w) * 2, '#fff1b0', 1.8, 0.6, 0.35); } } if (l.k >= 1) { l.on = 1; audio.sfx('bell', { pitch: 1 + G.lensesLit() * 0.15 }); fx.flashLight(V(l.x, l.y + 1, l.z), '#fff1b0', 120); popPart(l.x, l.z, '#fff1b0', 40, 2.2); } }
      l.m.lit.value = damp(l.m.lit.value, act ? 0.25 + l.k * 1.6 + (l.on ? 0 : Math.sin(time * 6) * 0.2) : 0.1, 8, dt); if (act && l.on && v) aimBeam(l.b, a.set(l.x, l.y + 2.3, l.z), top.set(v.p.x, v.p.y + 3.4, v.p.z), 1); else l.b.visible = false; } });
  }
  function whitefox() {
    const W = [[-21, 54], [-38, 42], [-50, 27], [-68, 15], [-78, 5], [-86, -6]]; let o = null, x = 0, z = 0, yaw = 0, sp = 0, i = 0; const on = () => side('whitefox').on && !side('whitefox').ready && night(); live.fox = () => o && { x, z };
    ticks.push(dt => {
      if (!on()) { if (o) { fx.burst(V(x, heightAt(x, z) + 0.7, z), 24, '#dff4ff', { speed: 3, g: 0 }); o.dispose(); o = null; } return; }
      if (!o) { i = side('whitefox').n; [x, z] = W[Math.min(i, 5)]; o = createEnemy('fox', { pale: 0.7, scale: 1.15 }); scene.add(o.group); yaw = Math.PI; }
      const d = dist2d(x, z, pos.x, pos.z), [tx, tz] = W[Math.min(i, 5)], far = dist2d(x, z, tx, tz); if (far > 0.5) { yaw += angleDelta(yaw, Math.atan2(tx - x, tz - z)) * Math.min(1, dt * 7); const v = Math.min(7.4, far * 4) * dt; x += Math.sin(yaw) * v; z += Math.cos(yaw) * v; sp = damp(sp, 6, 6, dt); }
      else { sp = damp(sp, 0, 8, dt); yaw += angleDelta(yaw, Math.atan2(pos.x - x, pos.z - z)) * Math.min(1, dt * 4); if (d < 6.5) { i++; audio.sfx('yip', { vol: 0.5, pan: pan({ x, z }) }); if (i >= 6) { o.play('howl'); popPart(x, z, '#dff4ff', 60); fx.beam(V(x, heightAt(x, z), z), 2, 14, '#dff4ff', 2); } sideCount('whitefox'); } }
      o.group.position.set(x, heightAt(x, z), z); o.group.rotation.y = yaw; o.update(dt, { speed: sp }); if (Math.random() < dt * 16) fx.spark(x + R(0.4), heightAt(x, z) + R(0.2, 1), z + R(0.4), 0, 0.5, 0, '#dff4ff', 1.6, 1.2, 0.3);
    });
  }

  // ---------- goals and texts ----------
  const out = { x: 0, z: 0, title: '', text: '', progress: [], region: '' }; const near = (list, f) => { let b = null, bd = 1e9; for (const p of list) if (f(p)) { const d = dist2d(p.x, p.z, pos.x, pos.z); if (d < bd) { bd = d; b = p; } } return b; };
  const NIGHT = 'Rest by the campfire until the moon is up';
  function set(p, text) { out.x = p.x; out.z = p.z; out.text = text; return out; }
  /** what to do now and where; the compass, the map and the quest box all read this */
  function view() {
    const s = S(), tr = s.track && s.track !== 'main' && side(s.track).on ? s.track : null; out.progress = []; out.region = id;
    if (tr) {
      const d = SIDE[tr], x = side(tr); out.title = d.title; out.progress = [{ label: d.label, n: x.n, of: d.of }]; const home = { rowan: 'meadow', tilda: 'meadow', maren: 'mere', bram: 'mere', pip: 'mere', orsel: 'heights' }[d.who];
      if (x.ready) return travelOr(home, LN(d.who, home), 'Go back to ' + PEOPLE[d.who].name); if (d.region !== 'any' && d.region !== id) return travelOr(d.region);
      if (d.night && !night() && L.fire) return set(L.fire, NIGHT);
      if (tr === 'apples') { const a = near(live.apples, o => o.m.visible); return set(a || L.orchard, d.text); }
      if (tr === 'fireflies') return set(near(live.flies, o => o.wait <= 0) || L.fire, d.text); if (tr === 'race') { const r = live.race(), p = r ? L.race[Math.min(r.i, 9)] : null; return r ? set({ x: p[0], z: p[1] }, 'Run through the glowing ring') : set(L.pip, 'Talk to Pip to start the race'); }
      if (tr === 'whitefox') { const f = live.fox(); return set(f || L.hollow, d.text); }
      if (tr === 'parcels') { const to = x.to || [], left = ['maren', 'bram', 'orsel'].filter(n => !to.includes(n)), n = left.find(k => (k === 'orsel') === (id === 'heights')) || left[0] || 'maren'; return travelOr(n === 'orsel' ? 'heights' : 'mere', LN(n, n === 'orsel' ? 'heights' : 'mere'), 'Bring the parcel to ' + PEOPLE[n].name); }
      if (tr === 'tablets') { const t = near(id === 'meadow' ? [{ id: 't1', ...TABLETS.t1 }, { id: 't2', ...TABLETS.t2 }] : L.tablets, o => !s.tablets.includes(o.id)); if (t) return set(t, 'Read the blue stone. Two stand in each land'); const w = !s.tablets.includes('t1') || !s.tablets.includes('t2') ? 'meadow' : !s.tablets.includes('t3') || !s.tablets.includes('t4') ? 'mere' : 'heights'; return travelOr(w); }
      return set(L[d.at], d.text);
    }
    const w = q(); if (!w) { out.title = 'Free roam'; if (!MORE_LANDS) { if (id === 'toad') return set(L.up, 'The gate behind the pink house leads to the upside-down castle'); if (id === 'hang') return set({ x: L.moonstone.x + L.moonstone.sx, z: L.moonstone.z + L.moonstone.sz }, s.kills.moondragon ? 'The Moon Dragon will come again if you call' : 'Call the moon in the courtyard'); if (!s.kills.moondragon) return set(L.gate, 'The moon gate in the village is open. Step in'); const k = Object.keys(SIDE).find(k => !side(k).done), n = k && SIDE[k].who; return !k ? set(L.arena, 'Mosshorn waits in the stone ring') : set(L[n], side(k).on ? 'Someone still needs a hand. Open the journal' : PEOPLE[n].name + ' has something for you'); } const open = Object.keys(SIDE).find(k => side(k).on || !side(k).done); return id === 'meadow' ? set(L.arena, open ? 'Someone still needs a hand. Open the journal' : 'Everything is done. Wake Mosshorn, Tolla or Vesper for a rematch') : set(id === 'mere' ? L.shrine : L.arena, id === 'mere' ? 'Tolla dozes on the shrine island' : 'Vesper dances over the observatory'); }
    out.title = w.title; if (w.of) out.progress = [{ label: w.label, n: s.turnin ? w.of : s.count, of: w.of }];
    if (w.region !== id) return travelOr(w.region); if (s.turnin) return set(LN(w.to, id), 'Go back to ' + PEOPLE[w.to].name);
    if (w.night && !night() && w.type !== 'boss') return set(L.fire, NIGHT);
    switch (w.type) {
      case 'lanterns': return set(near(L.lanterns, l => LANTERN_ORDER.indexOf(l.sign) >= s.count) || L.maren, s.count ? `Now the ${LANTERN_ORDER[s.count]} lantern` : 'Light the shore lanterns: heron, fish, frog, moon');
      case 'clues': return set([...L.clues, L.lost][s.count], CLUES[s.count].next);
      case 'escort': return live.pip.lost ? set(live.pip.o.group.position, 'Pip fell behind. Go back') : set(L.fire, w.text);
      case 'mirrors': return set(live.mirrorNext(), 'Turn the mirror until the beam reaches the next one');
      case 'defend': return set(L.lamp, live.defend() ? 'Keep them away from the star lamp' : w.text);
      case 'stars': { const o = live.stars.find(o => o.st); return set(o || L.starfield, o ? 'A star! Run to the light' : 'Wait in the star field for the next one'); }
      case 'door': return live.doorMode() === 'play' ? set(L.choir, 'Touch the stones in the order they sang') : set(L.door, live.doorMode() === 'sing' ? 'Watch the stones and remember' : w.text);
      case 'seals': { const c = near(L.seals, c => !live.sealDone(L.seals.indexOf(c))); return set(c || L.stair, 'Beat the guards and quiet the seal'); }
      case 'boss': { const l = live.lens && live.lens(); return l ? set(l, 'Stand by the lens until it wakes') : set(L[w.at], w.text); }
    } return set(L[w.at] || L.gate, w.text);
  }
  function LN(n, r) { if (r !== id) return nextGate(r); for (const o of npcs) if (o.id === n) return o.group.position; return n === 'rowan' || n === 'tilda' ? LAYOUT[n] : L[n] || LAYOUT.gate; }
  function travelOr(r, p, t) { out.region = r; if (r === id) return set(p, t); const g = nextGate(r), h = L.gates && !L.gates[r] ? 'toad' : r; return set(g, `Take the moon gate to ${REGION_INFO[h].name.replace(/^The/, 'the')}`); }

  // ---------- life cycle ----------
  function clear() { for (const g of signs) ui.untag(g.id); signs.length = 0; for (const n of npcs) { ui.untag(n.id); n.dispose(); } npcs.length = spots.length = ticks.length = 0; for (const m of mats) m.dispose(); mats.length = 0; live = {}; run = null; }
  function sync() {} // everything reads the save every frame, so there is nothing to push
  function load() { clear(); id = REGION.id; L = LAYOUT; grp = new THREE.Group(); G.world.root.add(grp); if (L.gates) moonGates(); else if (MORE_LANDS) gate(); build[id](); for (const t of ticks) t(0.016); }
  function blocked(x, z) {
    const s = S().stage; if (id === 'mere') return s < Q.tolla && (dist2d(x, z, L.shrine.x, L.shrine.z) < 23 || (Math.abs(x) < 6 && z < 39.5 && z > 0));
    if (id === 'heights') { if (s < Q.seals && z < L.door.z + 0.6 && Math.abs(x) < 62) return true; return s < Q.vesper && ((Math.abs(x) < 9 && z < L.stair.z + 2) || dist2d(x, z, L.arena.x, L.arena.z) < 20); } return false;
  }
  function hot() { let b = null, bd = 1e9; for (const s of spots) { const d = dist2d(pos.x, pos.z, s.x, s.z); if (d < s.r && d < bd && (!s.when || s.when())) { b = s; bd = d; } } return b ? { text: typeof b.text === 'function' ? b.text() : b.text, act: b.act } : null; }
  function blips(b) { for (const s of spots) if (s.blip && (s.blip === 1 ? s.when() : s.blip()) && dist2d(s.x, s.z, pos.x, pos.z) < 45) b.push({ x: s.x, z: s.z, kind: 'loot' }); if (live.fliesOn?.()) for (const o of live.flies) if (o.wait <= 0) b.push({ x: o.x, z: o.z, kind: 'loot' }); }
  /** boss doors: which boss sleeps here and when it wakes by itself */
  const lair = () => id === 'toad' || id === 'hang' ? { stage: 1e9, at: { x: 1e6, z: 0 } } : id === 'mere' ? { kind: 'tolla', stage: Q.tolla, at: L.shrine, text: 'Wake Tolla' } : id === 'heights' ? { kind: 'vesper', stage: Q.vesper, at: L.arena, text: 'Call Vesper' } : { kind: 'mosshorn', stage: 4, at: L.arena, text: 'Wake Mosshorn' };
  function killed(e) {
    const s = S(), w = q(); s.kills[e.kind] = (s.kills[e.kind] || 0) + 1; if (w && w.type === 'plates' && e.kind === 'pincer' && s.region === 'mere' && !s.turnin) count();
    wonders.killed(e, s.kills[e.kind] === 1); for (const k of ['bristle', 'king']) if (e.kind === k) sideCount(k); const m = MORE_LANDS && e.f.mat; if (m && (e.kind === 'pincer' || Math.random() < 0.62)) G.gainMat(m, e.moon && Math.random() < 0.5 ? 2 : 1); if (e.kind === 'bristle' && MORE_LANDS) G.gainMat('plate', 3); if (e.kind === 'king') G.gainMat('reed', 6);
  }
  return {
    load, clear, npcs, signs, homeward, talk, mark, view, blocked, hot, blips, lair, killed, count, side, get id() { return id; }, live: () => live, lands,
    update(dt) { time += dt; for (const t of ticks) t(dt); for (const n of npcs) if (n.kind !== 'pip' || id !== 'mere') n.update(dt, pos); },
    journal() {
      const s = S(), v = { ...(s.stage < 5 ? G.goal() : view()) }, w = q(), list = []; list.push({ id: 'main', title: w ? w.title : MORE_LANDS ? 'The moon is whole' : 'Free roam', text: s.track === 'main' || !s.track ? v.text : w ? (w.region && w.region !== id ? 'In ' + REGION_INFO[w.region].name : w.text || w.title) : 'The main story is finished', kind: 'Main', on: !s.track || s.track === 'main', n: s.turnin ? w?.of : s.count, of: w?.of });
      if (!MORE_LANDS) for (const r of ['toad', 'hang']) list.push({ id: 'way-' + r, title: REGION_INFO[r].name, text: r === 'toad' ? 'Through the moon gate in the village, by the fruit cart' : 'Through the gate behind the pink house in the Toadstool Wood', kind: REGION_INFO[r].lv, on: false, can: false, n: 0, of: 0 });
      for (const k in SIDE) { const d = SIDE[k], x = side(k); if (s.stage < d.from) continue; list.push({ id: k, title: d.title, text: x.done ? 'Finished' : x.ready ? 'Go back to ' + PEOPLE[d.who].name : x.on ? d.text : `${PEOPLE[d.who].name} has something for you`, kind: x.done ? 'Done' : x.on ? 'Side' : 'New', on: s.track === k, can: !!x.on, n: x.n, of: x.on ? d.of : 0 }); }
      const sides = Object.keys(SIDE).filter(k => side(k).done).length, all = (a, b) => new Set([...a, ...b]).size, of = (n, have, list) => [n, have.length, all(have, list)]; // things from elsewhere still count
      const kinds = Object.keys(FOES).filter(k => FIND.foes.includes(k) || s.kills[k]);
      return { quests: list, foes: kinds.map(k => ({ id: k, name: FOES[k].name.split(',')[0], n: s.kills[k] || 0, note: FOES[k].note || '' })), counts: [of('Swords', s.items, FIND.items), of('Charms', s.charms, FIND.charms), of('Chests', s.chests, FIND.chests), ...(FIND.tablets ? [['Moon tablets', s.tablets.length, FIND.tablets]] : []), ['Side quests', sides, Object.keys(SIDE).length]] };
    },
  };
}
