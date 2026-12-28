// The player's own keys on the computer. The game always asks for its usual key (KeyJ is the strike); here the key really pressed is turned into it. Kept on the device, apart from the journey.
const ARENA = new URLSearchParams(location.search).has('3v3'); // 3v3 has keys of its own
export const KEYS = ARENA ? [['KeyQ', 'Spell 1'], ['KeyW', 'Spell 2'], ['KeyE', 'Spell 3'], ['KeyR', 'Ultimate'], ['KeyF', 'Flask'], ['KeyB', 'Go home'], ['KeyP', 'Trade'], ['KeyJ', 'Strike'], ['Space', 'Tumble, Wren only']] : [['KeyW', 'Walk up'], ['KeyS', 'Walk down'], ['KeyA', 'Walk left'], ['KeyD', 'Walk right'], ['KeyJ', 'Strike'], ['KeyK', 'Parry'], ['Space', 'Dodge'], ['KeyE', 'Use'], ['KeyQ', 'Ember wave'], ['KeyR', 'Lantern burst'], ['KeyZ', 'Spell 1'], ['KeyX', 'Spell 2'], ['KeyF', 'Eat or drink'], ['KeyG', 'Change food'], ['Digit1', 'Sword'], ['Digit2', 'Spear'], ['Digit3', 'Bow'], ['Digit4', 'Dagger'], ['KeyC', 'Change arrows'], ['KeyV', 'Weapons and magic'], ['KeyH', 'Ride'], ['KeyM', 'Map']];
const STORE = ARENA ? 'emberwake-keys-3v3' : 'emberwake-keys', usual = new Set(KEYS.map(k => k[0])), plain = c => c.replace(/^(Key|Digit)/, ''), ARROW = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
let own = {}, from = {}; // usual key -> [real key, its name on this keyboard], and back
const turn = () => { from = {}; for (const k of usual) from[own[k]?.[0] || k] = k; };
try { const s = JSON.parse(localStorage.getItem(STORE)) || {}; for (const k in s) if (usual.has(k) && Array.isArray(s[k])) own[k] = s[k]; } catch { /* none yet */ } turn();
const keep = () => { turn(); try { localStorage.setItem(STORE, JSON.stringify(own)); } catch { /* private window */ } for (const f of seen) f(); }, seen = [];
export const act = c => from[c] || (usual.has(c) ? '' : c);
export const nameOf = k => own[k]?.[1] || plain(k);
export const said = t => t.replace(/\b(?:[A-Z]|\d|Space)\b/g, m => nameOf(m === 'Space' ? m : /\d/.test(m) ? 'Digit' + m : 'Key' + m)); // 'Space to dodge' with the player's own key
export const onKeys = f => { seen.push(f); };
export const tag = (b, key) => { // the letter on a button; with one key of its own the button can be given another (see quick)
  const n = document.createElement('kbd'), w = () => { n.textContent = said(key); }; if (/^[A-Z\d]$/.test(key)) b.dataset.own = (/\d/.test(key) ? 'Digit' : 'Key') + key; w(); b.append(n); onKeys(w); return n; };
export function quick(row, on, all) { // a right click on a button of the row, then the new key: no menu
  let b = null; const end = () => { if (!b) return; b.classList.remove('lit2'); b.querySelector('kbd').textContent = nameOf(b.dataset.own); b = null; on(false); removeEventListener('keydown', down, true); removeEventListener('pointerdown', end, true); removeEventListener('blur', end); };
  const down = e => { e.preventDefault(); e.stopImmediatePropagation(); if (e.code === 'Escape' || bind(b.dataset.own, e)) end(); };
  row.addEventListener('pointerdown', e => { if (e.button !== 2) return; const k = e.target.closest('.k'); if (!k) return; e.preventDefault(); e.stopPropagation(); if (!k.dataset.own) return all?.(); b = k; k.classList.add('lit2'); k.querySelector('kbd').textContent = '?'; on(true); addEventListener('keydown', down, true); addEventListener('pointerdown', end, true); addEventListener('blur', end); }, true);
}
export const usualKeys = () => { own = {}; keep(); };
export function bind(k, e) { // two never share a key: the other one gets the key this one had
  const c = e.code; if (!c || /^(Escape|Enter|F\d+|Control|Alt|Meta|OS|ContextMenu|CapsLock)/.test(c)) return false; const o = from[c], was = [own[k]?.[0] || k, nameOf(k)];
  const name = ARROW[c] || (c === 'Space' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : /^Shift/.test(c) ? 'Shift' : plain(c)); if (o && o !== k) own[o] = was; own[k] = [c, name]; keep(); return true;
}
