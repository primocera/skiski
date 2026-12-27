// One hunt in every land that has creatures: so and so many of one kind that lives there, paid in embers the moment the last one falls, once per land.
// Where somebody stands who can ask for it (`by`), it is asked in person: say() are his lines, take() once she has heard them. Everywhere else it starts by itself when she comes in.
// createHunts({ S, G, H, ui, audio, save }): enter(id), say(who), take(), fell(foe) from foes.js, quest() for the line at the top when nothing of the story stands there, target() for the arrow, update(dt), loud(goal) tells whether the line shows the hunt
export const HUNTS = {
  '': { kinds: ['husk'], many: 'Husk soldiers', n: 8, pay: 60, by: 'hobb', when: S => S.beacons[0], say: ['Husks stand about on the road north. They were soldiers once. Nobody told them it is over.', 'Put eight of them to rest. I keep 60 embers in a boot.'] },
  east: { kinds: ['imp'], many: 'Bog imps', n: 8, pay: 80 },
  deeps: { kinds: ['husk'], many: 'Husk soldiers', n: 6, pay: 100 },
  hills: { kinds: ['husk'], many: 'Husk soldiers', n: 6, pay: 120, by: 'keeper', when: S => S.f.tam, say: ['Husks stand on the old path all night. They look at my fire and do not blink.', 'Send six of them off. I saved 120 embers for wood. Take those.'] },
  wood: { kinds: ['rimehorn'], many: 'Rimehorns', n: 8, pay: 160, by: 'dealer', say: ['The Rimehorns frighten my customers. I had two customers.', 'Eight fewer of them, and 160 embers find your pocket. Nobody asked, nobody paid.'] },
  grove: { kinds: ['stump'], many: 'Biting stumps', n: 6, pay: 200, by: 'pumpkin', say: ['Some of the stumps bite. This one does not. I checked before I moved in.', 'Quiet six of the others. 200 embers, still warm.'] },
  high: { kinds: ['griffin'], many: 'Griffins', n: 8, pay: 240 },
  lake: { kinds: ['ogre'], many: 'Frost ogres', n: 6, pay: 280, by: 'rime', say: ['The ogres are too heavy for my ice. At night it complains.', 'Take six of them off it. 280 embers. Hold them quickly, they melt things.'] },
  peaks: { kinds: ['rimehorn'], many: 'Rimehorns', n: 6, pay: 320 },
  waste: { kinds: ['shaman'], many: 'Horned shamans', n: 6, pay: 360 },
  swords: { kinds: ['suit', 'suitbig'], many: 'Fallen armours', n: 6, pay: 400 },
  ash: { kinds: ['roller'], many: 'Slag rollers', n: 12, pay: 450, by: 'debt', say: ['The slag rollers cross my sand every day. Not one has paid.', 'Collect twelve. Then I owe you 450. Enjoy it, it is rare.'] },
  skyland: { kinds: ['robe'], many: 'Empty robes', n: 8, pay: 550, by: 'pale', say: ['Empty robes walk about up here. They weigh nothing. It ruins the scale.', 'Eight of them. 550 embers, weighed twice.'] } };
export function createHunts({ S, G, H, ui, audio, save }) {
  const N = S.hunts ||= {}; let land = '', q = null, tell = 0, shown = false; // S.hunts[land]: how many have fallen, -1 once it is paid; not there: not begun
  const on = () => q && N[land] >= 0, left = f => q.kinds.includes(f.kind) && f.st !== 'die', count = () => `${q.many} ${N[land]} of ${q.n}`;
  const begin = () => { N[land] = 0; tell = 1.5; save(); };
  return { HUNTS, get at() { return on() ? N[land] : null; },
    enter(id) { land = id; q = HUNTS[id] || null; tell = 0; }, // lands are also entered while the game loads, so nothing begins here
    say: who => q && q.by === who && N[land] === undefined && (!q.when || q.when(S)) ? q.say : [], take() { if (q && N[land] === undefined) begin(); },
    quest: () => on() ? { id: 'hunt', text: 'Hunt ' + q.many, n: q.n, count: () => N[land], at: 'hunt' } : null, loud(goal) { shown = goal?.id === 'hunt'; },
    target() { let b = null, d = 1e9; if (on()) for (const f of G.foes.list) if (left(f)) { const l = Math.hypot(f.p.x - H.p.x, f.p.z - H.p.z); if (l < d) { d = l; b = f.p; } } return b; },
    fell(f) { if (!on() || !q.kinds.includes(f.kind) || H.st === 'dead') return; tell = 0; if (++N[land] < q.n) { ui.toast(count()); return; } // also when the line shows it: in a fight that line is hidden
      N[land] = -1; S.embers += q.pay; audio.sfx('treasure'); ui.banner('The hunt is over', `${q.many}: ${q.pay} embers`); save(true); },
    // a hunt that has just begun is told once, when she can read it
    update(dt) { if (q && !q.by && N[land] === undefined && G.started && !G.calm) begin(); if (tell > 0 && G.started && !G.calm && !G.fight && (tell -= dt) <= 0 && on() && !shown) ui.toast('Hunt ' + count()); } };
}
