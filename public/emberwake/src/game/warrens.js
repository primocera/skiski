// The two places where somebody has lost his rabbits: Perkin in the valley, Ulf in the snow before the frozen lake. Both are game/rabbits.js, only the setting differs. For the game they answer as one.
import { createRabbits } from './rabbits.js';
import { ULF } from '../areas/snowfield.js';
export function createWarrens(o) { const l = [createRabbits(o), createRabbits(o, ULF)], here = () => l.find(w => w.quest());
  return Object.assign(Object.create(l[0], { all: { get: () => l[0].all }, man: { get: () => l[0].man } }), { snow: l[1], enter: id => l.forEach(w => w.enter(id)), spots: add => l.forEach(w => w.spots(add)), quest: () => here()?.quest() || null, target: () => (here() || l[0]).target(), update: dt => l.forEach(w => w.update(dt)) }); }
