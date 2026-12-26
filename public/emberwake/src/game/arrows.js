import { jump } from './enchants.js';
// Fire, frost and thorn arrows from Nix, storm and ghost arrows from Tallow: eight of each, full again at a fire. What they do to a foe over time lives in foes2.js (f.status), here is the choice, the count and what one sees.
export const QUIVER = 8, KINDS = { fire: { name: 'Fire arrows', st: 'burn', o: { dmg: 20, time: 4 } }, frost: { name: 'Frost arrows', st: 'frost', o: { time: 3.5 } }, thorn: { name: 'Thorn arrows', st: 'thorn', o: { dmg: 14, time: 3.6 } }, storm: { name: 'Storm arrows', leap: 5 }, ghost: { name: 'Ghost arrows', plus: 1 } };
const FX = { fire: 'arrowFire', frost: 'arrowFrost', thorn: 'arrowThorn', storm: 'arrowStorm', ghost: 'arrowGhost' };
export function createArrows(G) {
  const { S, H, fx, ui, audio, sprites, foes } = G, stuck = new Map(); S.own ||= {}; S.quiver ||= {}; S.arrow ||= '';
  const own = k => !k || !!S.own[k], left = k => S.quiver[k] || 0, list = () => ['', ...Object.keys(KINDS).filter(own)];
  const api = { KINDS, own, left,
    get any() { return list().length > 1; },
    choose(k) { if (k in KINDS && !own(k)) return; S.arrow = k; audio.sfx('ui'); },
    cycle() { const l = list(); if (l.length < 2) return; let i = l.indexOf(S.arrow); do i = (i + 1) % l.length; while (l[i] && !left(l[i])); api.choose(l[i]); }, // empty kinds are passed over
    fill(k) { for (const n of k ? [k] : Object.keys(KINDS)) if (own(n)) S.quiver[n] = QUIVER; },
    onRest() { api.fill(); },
    // the shot as the game made it; comes back with the arrow that is chosen. A violet bow without a special arrow leaves a violet line
    onShot(s) {
      const k = S.arrow && left(S.arrow) > 0 ? S.arrow : ''; if (k) { s.arrow = k; if (KINDS[k].plus) { s.pierce = true; s.dmg += KINDS[k].plus; } /* goes through everyone in its way */ s.pr.kind = FX[k]; if (--S.quiver[k] <= 0) { S.arrow = ''; ui.toast('No more ' + KINDS[k].name.toLowerCase() + '. A fire fills them.', 'w:' + k); } } else if (S.own.bowV) s.pr.kind = 'arrowViolet';
      s.hit = new Set(); const add = s.hit.add; s.hit.add = f => { add.call(s.hit, f); api.onHit(f, s); G.shop?.onHit(f, s.dmg, s.dir.x, s.dir.z); return s.hit; }; return s;
    },
    onHit(f, s) { if (!s.arrow) return; const K = KINDS[s.arrow]; fx.land(s.arrow, f.p, f.h, s.dir); if (K.st) { f.status?.add(K.st, { ...K.o }); if (K.st === 'burn' && f.status) f.status.witch = 0; } if (K.leap) jump(G, f, K.leap, 2, 4.5, '#ffe45c'); audio.sfx(s.arrow === 'frost' ? 'clang' : 'ember', { pitch: s.arrow === 'frost' ? 1.7 : .7, vol: .6, pan: G.pan?.(f.p) }); },
    onDeath() { api.fill(); },
    // flames, ice and thorns stay on the body as long as the state does
    update(dt) {
      const here = G.targets(); for (const f of here) { const t = f.status; if (!t || !t.on) continue; const o = stuck.get(f) || {}; if (!o.f) { o.f = f; o.t = 0; stuck.set(f, o); } }
      for (const [f, o] of stuck) { const t = f.status, on = !!t?.on && here.includes(f); if (!(t?.freeze > 0) && t) t.held = 0; if (!(t?.burn > 0) && t) t.witch = 0; o.t += dt; const step = o.t > .07; if (step) o.t = 0; const big = Math.max(.8, f.r * 1.5), seen = f.a?.group?.visible !== false;
        for (const [n, k] of [['ice', on && t.freeze > 0 && !t.held], ['vines', on && (t.thorn > 0 || t.freeze > 0 && t.held)]]) { if (k && !o[n]) { o[n] = [0, 1].map(i => { const a = sprites.make(n); a.setAnim('idle', { loop: true }); a.scale = big * (i ? .72 : 1); a.glow = .5; return a; }); o[n + 't'] = 0; } if (!k && o[n]) { if (n === 'ice') fx.land('frost', f.p, f.h); for (const a of o[n]) a.remove(); o[n] = null; } if (o[n]) { o[n + 't'] += dt; const g = Math.min(1, o[n + 't'] * 7); o[n].forEach((a, i) => { a.group.visible = seen; a.scale = big * (i ? .72 : 1) * (.3 + .7 * g); a.group.position.set(f.p.x + (i ? .06 : 0), f.p.y, f.p.z + (i ? f.r * .8 + .12 : -.12)); }); } }
        if (!on) { stuck.delete(f); continue; } if (!step || !seen) continue;
        if (t.burn > 0) { fx.burning(f.p, f.h, f.r, t.witch); f.a?.flash?.(t.witch ? '#e02ab0' : '#ff6a20', .22); } if (t.freeze > 0) f.a?.flash?.(t.held ? '#3cc83a' : '#3c90e8', t.held ? .22 : .6); else if (t.slow > 0) { f.a?.flash?.('#3c90e8', .34); fx.freezing(f.p, f.h, f.r); } if (t.thorn > 0) { fx.growing(f.p, f.h, f.r); f.a?.flash?.('#3cc83a', .22); }
      }
    },
    clear() { for (const o of stuck.values()) for (const n of ['ice', 'vines']) o[n]?.forEach(a => a.remove()); stuck.clear(); } };
  const shot = foes.shot; foes.shot = s => shot(s.mine && s.pr.kind === 'arrow' ? api.onShot(s) : s); return api;
}
