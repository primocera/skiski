// Ways nobody told her about, in the two first lands: she walks into a hole, a broken wall or a hollow tree and comes out in the room behind it (world.gates, see world/rooms-at.js). A short dark moment, the same land. A gate with `need` is a cracked wall: three blows and it falls (S.f[need]).
export function createSecrets({ S, G, H, audio, fx, post, mount, moveCamera, place, save }) {
  let t = -1, to = null, dir = 0, blow = 0, seen = null; const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  return { update(dt, busy) {
    const w = G.world, l = w.gates; if (!l || busy) { t = -1; return; } const p = H.p; if (!w.opened && l.some(g => g.need && S.f[g.need])) { w.opened = 1; w.breakWall?.(); }
    if (t < 0) { if (H.st === 'dead') return;
      for (const g of l) { const x = Math.abs(p.x - g.x), z = (p.z - g.z) * g.dir; if (x > 3 || z < -3 || z > 2) continue;
        if (g.need && !S.f[g.need]) { if (H.st === 'atk' && H.cur && H.t > H.cur.wind * (H.k || 1) && H.hits !== seen && x < 1.7 && z > -1.5 && H.dz * g.dir > .3) { seen = H.hits; fx.dust({ x: g.x, y: p.y + .8, z: g.z + g.dir * .5 }); G.shake(.2 + blow * .08); audio.sfx('slam', { pitch: 1.1 - blow * .12, vol: .35 }); if (++blow > 2) { S.f[g.need] = 1; w.breakWall?.(); for (const o of [-.6, 0, .6]) fx.dust({ x: g.x + o, y: p.y + .3, z: g.z }); w.opened = 1; save(); } } continue; }
        if (G.fight || x > g.w || z < 0 || H.vz * g.dir < .4 || H.st !== 'free') continue; t = 0; to = g.to; dir = g.dir; if (g.breaks && !S.f[g.breaks]) { S.f[g.breaks] = 1; w.opened = 1; w.breakWall?.(); } mount(false); audio.sfx('step'); break; }
      if (t < 0) return; }
    const was = t; t += dt; if (was < .22) { post.dim(clamp(t / .2)); if (t < .22) return; place(...to); H.dx = 0; H.dz = to[2] || dir; moveCamera(1); save(); return; }
    post.dim(1 - clamp((t - .28) / .5)); if (t > .8) t = -1;
  } };
}
