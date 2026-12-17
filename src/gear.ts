// Skis you unlock with snowflakes: a lifetime count kept in localStorage (each flake is added the
// moment it is taken, so a restart or a closed tab never loses one), the colours and what they need,
// and which pair is picked. Plain data, no three.js.

export interface Skis {
  id: string;
  name: string;
  color: string;   // the base colour (the rainbow pair cycles through hues instead)
  need: number;    // lifetime snowflakes to unlock
  neon: boolean;   // glows (and lights the snow at night)
}

export const SKIS: Skis[] = [
  { id: 'dark', name: 'Classic', color: '#1d1a36', need: 0, neon: false },
  { id: 'pink', name: 'Pink', color: '#ff3d9a', need: 25, neon: true },
  { id: 'cyan', name: 'Cyan', color: '#22e4ff', need: 60, neon: true },
  { id: 'lime', name: 'Lime', color: '#a6ff2e', need: 120, neon: true },
  { id: 'orange', name: 'Orange', color: '#ff8a1c', need: 200, neon: true },
  { id: 'purple', name: 'Purple', color: '#b65cff', need: 320, neon: true },
  { id: 'rainbow', name: 'Rainbow', color: '#ff5ad1', need: 500, neon: true },
];

export const TOTAL_KEY = 'kicker-run-flakes';
export const PICK_KEY = 'kicker-run-skis';

/** The bit of localStorage this needs (so tests can pass a plain object). */
export interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const safe = (fn: () => void) => { try { fn(); } catch { /* storage full or blocked */ } };

export const skisById = (id: string | null) => SKIS.find((s) => s.id === id);

/** Lifetime snowflakes so far. */
export function lifetime(store: Store): number {
  let v = 0;
  safe(() => { v = Math.floor(Number(store.getItem(TOTAL_KEY))); });
  return Number.isFinite(v) && v > 0 ? v : 0;
}

/** Add flakes to the lifetime count; returns the new total. */
export function addFlakes(store: Store, n = 1): number {
  const total = lifetime(store) + Math.max(0, Math.floor(n));
  safe(() => store.setItem(TOTAL_KEY, String(total)));
  return total;
}

export const isUnlocked = (s: Skis, total: number) => total >= s.need;

/** Skis that a total of `before` didn't have and `after` does. */
export const newlyUnlocked = (before: number, after: number) => SKIS.filter((s) => s.need > before && s.need <= after);

// ---- spending them: renting the ski jet. What you spend never takes a pair of skis away again ----
export const SPENT_KEY = 'kicker-run-spent', RENTED_KEY = 'kicker-run-rented';
export const RENT_PRICE = 10;

/** Flakes left to spend. */
export function wallet(store: Store): number {
  let v = 0;
  safe(() => { v = Math.floor(Number(store.getItem(SPENT_KEY))); });
  return Math.max(0, lifetime(store) - (Number.isFinite(v) && v > 0 ? v : 0));
}
/** What the next ride costs: the first one is free. */
export function rentPrice(store: Store): number {
  let had: string | null = null;
  safe(() => { had = store.getItem(RENTED_KEY); });
  return had ? RENT_PRICE : 0;
}
/** Pay for a ride; false if you are short. */
export function rent(store: Store): boolean {
  const price = rentPrice(store), left = wallet(store);
  if (left < price) return false;
  safe(() => { store.setItem(SPENT_KEY, String(lifetime(store) - left + price)); store.setItem(RENTED_KEY, '1'); });
  return true;
}

/** The next pair to unlock, if any is left. */
export const nextUnlock = (total: number) => SKIS.find((s) => s.need > total);

/** The picked pair; falls back to the default if nothing (or a locked pair) is saved. */
export function picked(store: Store): Skis {
  let id: string | null = null;
  safe(() => { id = store.getItem(PICK_KEY); });
  const s = skisById(id);
  return s && isUnlocked(s, lifetime(store)) ? s : SKIS[0];
}

/** Save a pick; only an unlocked pair is saved. */
export function pick(store: Store, id: string): boolean {
  const s = skisById(id);
  if (!s || !isUnlocked(s, lifetime(store))) return false;
  safe(() => store.setItem(PICK_KEY, id));
  return true;
}
