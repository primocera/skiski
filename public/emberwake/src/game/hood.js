// The hood: Old Wick in Locke Town owes three things in the first lands. Hobb gets a mere trout, Tam three duskberries, the one in the well in the east a bitterleaf. Then the hood is hers (drawn in sprites/cape.js, switch in the menu: S.hoodOn).
// createHood({ S, G, ui, audio, fx, save }): enter(id), talk(who) { lines, done } when this quest has something to say there, spots(add), quest() and target() for the line at the top, loud(goal), update(dt)
const ASK = ['You come from the valley. I smell the lake on you.', 'I left three debts back there, and my knees will not go.', 'A mere trout for the man with the straw hat. Three duskberries for his brother in the hills.', 'And a bitterleaf for the one in the well, in the east. Just drop it in. She will know.', 'Do that, dear, and you get the hood. It has been asking for you.'];
const WAIT = ['A trout for the straw hat. Three duskberries for his brother. A bitterleaf down the well in the east.', 'I would go myself, but they think I am dead.'];
const DONE = ['All three? Then nobody is counting any more. Good.', 'Here is the hood. It is old cloth, dear. Do not ask what it was before.', 'Pull it up when the lamps look at you.'];
const HOBB = ['A trout, from Wick? Old Wick went through the ice the winter I was nine.', 'Well. It is a good trout.'], TAM = ['Duskberries, from Wick. Wick brought us berries when we were small.', 'Wick was very old then, too.'];
export function createHood({ S, G, ui, audio, fx, save }) {
  const W = S.hood ||= {}, own = () => !!S.own?.hood, open = k => W.on && !own() && !W[k], left = () => ['hobb', 'tam', 'well'].filter(k => !W[k]).length, bag = k => S.bag[k] || 0; let land = '', tell = 0, shown = false;
  const take = (k, n) => { S.bag[k] -= n; if (S.bag[k] <= 0) delete S.bag[k]; };
  const paid = k => { W[k] = 1; ui.toast(left() ? `One debt less. ${left()} to go` : 'All paid. Old Wick waits in Locke Town'); save(); };
  const at = (text, more) => ({ id: 'hood', text, at: 'hood', ...more }), quest = () => land === '' && open('hobb') ? at(bag('trout') ? 'Take the trout to Hobb' : 'Catch a mere trout for Hobb') : land === 'hills' && open('tam') ? bag('berry') >= 3 ? at('Take three duskberries to Tam') : at('Pick duskberries for Tam', { n: 3, count: () => bag('berry') }) : land === 'east' && open('well') ? at(bag('herb') ? 'Drop a bitterleaf into the well' : 'Find a bitterleaf for the well') : land === 'locke' && W.on && !own() && !left() ? at('Go back to Old Wick') : null;
  return { quest, enter(id) { land = id; tell = 2.5; }, loud(goal) { shown = goal?.id === 'hood'; },
    talk(who) {
      if (who === 'wick' && !own()) return !W.on ? { lines: ASK, done() { W.on = 1; ui.toast('Three debts, in the first lands'); save(); } } : left() ? { lines: WAIT } : { lines: DONE, done() { S.own.hood = 1; S.hoodOn = true; audio.sfx('treasure'); fx.ember(G.H.p); ui.banner('The hood', 'It is warm already'); save(); } };
      if (who === 'hobb' && open('hobb') && bag('trout')) return { lines: HOBB, done() { take('trout', 1); audio.sfx('pickup'); paid('hobb'); } };
      if (who === 'keeper' && open('tam') && bag('berry') >= 3) return { lines: TAM, done() { take('berry', 3); audio.sfx('pickup'); paid('tam'); } };
      return null; },
    spots(add) { if (land === 'east' && open('well') && bag('herb') && !G.fight) add(G.world.spots.well, 2.6, 'Drop the bitterleaf', () => { take('herb', 1); audio.sfx('wish'); ui.banner('It never hit the water', 'Something took it'); paid('well'); }, 1); },
    target() { const s = G.world.spots; return land === '' ? bag('trout') ? s.hobb : s.dock : land === 'hills' ? bag('berry') >= 3 ? s.keeper : null : land === 'east' ? bag('herb') ? s.well : null : G.town.people.find(p => p.s.who === 'wick') || null; },
    // where the line belongs to the story, the errand of this land is told once when she comes in
    update(dt) { if (tell > 0 && G.started && !G.calm && !G.fight && (tell -= dt) <= 0) { const q = !shown && quest(); if (q) ui.toast(q.text); } } };
}
