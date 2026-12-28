// The player's own keys on the computer. The game always asks for its usual key (KeyJ is the strike); here the key really pressed is turned into it. Kept on the device, apart from the journey.
export const KEYS = [['KeyW', 'Walk up'], ['KeyS', 'Walk down'], ['KeyA', 'Walk left'], ['KeyD', 'Walk right'], ['KeyJ', 'Strike'], ['KeyK', 'Parry'], ['Space', 'Dodge'], ['KeyE', 'Use'], ['KeyQ', 'Ember wave'], ['KeyR', 'Lantern burst'], ['KeyZ', 'Spell 1'], ['KeyX', 'Spell 2'], ['KeyF', 'Eat or drink'], ['KeyG', 'Change food'], ['Digit1', 'Sword'], ['Digit2', 'Spear'], ['Digit3', 'Bow'], ['Digit4', 'Dagger'], ['KeyC', 'Change arrows'], ['KeyV', 'Weapons and magic'], ['KeyH', 'Ride'], ['KeyM', 'Map'], ['KeyB', 'Go home, in 3v3']];
const STORE = 'emberwake-keys', usual = new Set(KEYS.map(k => k[0])), plain = c => c.replace(/^(Key|Digit)/, ''), ARROW = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
let own = {}, from = {}; // usual key -> [real key, its name on this keyboard], and back
const turn = () => { from = {}; for (const k of usual) from[own[k]?.[0] || k] = k; };
try { const s = JSON.parse(localStorage.getItem(STORE)) || {}; for (const k in s) if (usual.has(k) && Array.isArray(s[k])) own[k] = s[k]; } catch { /* none yet */ } turn();
const keep = () => { turn(); try { localStorage.setItem(STORE, JSON.stringify(own)); } catch { /* private window */ } for (const f of seen) f(); }, seen = [];
export const act = c => from[c] || (usual.has(c) ? '' : c);
export const nameOf = k => own[k]?.[1] || plain(k);
export const said = t => t.replace(/\b(?:[A-Z]|\d|Space)\b/g, m => nameOf(m === 'Space' ? m : /\d/.test(m) ? 'Digit' + m : 'Key' + m)); // 'Space to dodge' with the player's own key
export const onKeys = f => { seen.push(f); };
export const usualKeys = () => { own = {}; keep(); };
export function bind(k, e) { // two never share a key: the other one gets the key this one had
  const c = e.code; if (!c || /^(Escape|Enter|F\d+|Control|Alt|Meta|OS|ContextMenu|CapsLock)/.test(c)) return false; const o = from[c], was = [own[k]?.[0] || k, nameOf(k)];
  const name = ARROW[c] || (c === 'Space' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : /^Shift/.test(c) ? 'Shift' : plain(c)); if (o && o !== k) own[o] = was; own[k] = [c, name]; keep(); return true;
}
