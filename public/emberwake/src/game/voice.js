// What she says and cries (user, 29 Dec 2026, the same as in the PC version): a line by the camp fire, standing still, after a giant, with a whole set on; a word in the fight only now and then.
// Words never come two at a time (audio.say); in the fight at most one in half a minute, and only by chance.
const PAIR = { crow: 'scythe', void: 'dagger', ember: 'sword' }, chance = k => Math.random() < k;
export function createVoice(G, bosses, capeOf) {
  const { H, S, audio } = G; let word = -99, fightT = 0, calmT = 0, still = 0, worn = null, cookT = 0, won = 0; const seen = new Map();
  const yell = (n, k = 1) => { if (G.T - word < 30 || !chance(k) || !audio.say(n)) return false; word = G.T; return true; };
  const fell = audio.fell; audio.fell = (...a) => { fell(...a); if (a[0] === 'basilisk') { won = 1.9; fightT = 0; audio.sfx('cry-basilisk', { pitch: .72, pan: a[1] || 0 }); } else yell('herkill', .3); };
  const api = {
    yell,
    dodged() { if (!yell('herdodge', .35) && chance(.4)) audio.say('hergasp'); },
    guarded() { yell('herblock', .35); },
    /** she was struck: a cry, a word when it was a heavy blow or her last strength */
    hurt(dmg) { if (H.hp <= 0) return audio.sfx('herhurt'); if (H.hp < S.maxHp * .2 && audio.say('herlast')) { word = G.T; return; } if (dmg >= S.maxHp * .25 && yell('herow')) return; if (chance(.3) && audio.say('heroww')) return; audio.sfx('herhurt'); },
    update(dt, busy) {
      const giants = bosses(), giant = giants.some(b => b.on && b.hp > 0);
      for (const b of giants) { const s = seen.get(b) || { on: false }; if (s.on && b.hp <= 0) { won = 2.6; fightT = 0; s.on = false; } else s.on = !!b.on && b.hp > 0; seen.set(b, s); }
      if (won > 0 && (won -= dt) <= 0 && H.st !== 'dead') audio.say('herwin');
      if (giant || G.fight) { if (!fightT && !busy) { if (!(giant && chance(.6) && audio.say('herohh'))) yell('herfight', .4); } fightT += dt; calmT = 0; }
      else if (fightT && (calmT += dt) > 2.4) { if (fightT > 6 && H.st !== 'dead' && !busy && chance(.6)) audio.say('herphew'); fightT = 0; }
      if (H.st === 'cook') { if (cookT < 1.2 && (cookT += dt) >= 1.2) audio.say('herfire'); } else cookT = 0;
      const calm = H.st === 'free' && !busy && !fightT && !H.mount; still = calm && Math.hypot(G.inp?.mx || 0, G.inp?.mz || 0) < .1 ? still + dt : 0; if (still > 14) { still = 0; audio.say('heridle'); }
      const k = capeOf(), set = PAIR[k] && S.weapon === PAIR[k] ? k : ''; if (set !== worn) { if (set && worn !== null && G.started) audio.say('her' + set); worn = set; }
    } };
  return api;
}
