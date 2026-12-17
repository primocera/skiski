// The seed for what changes from visit to visit (the houses): a new one each time the game loads.
// ?seed=123 brings a layout back; the tests always get the same one.
const asked = typeof location === 'undefined' ? '1' : new URLSearchParams(location.search).get('seed');
export const SEED = asked && Number.isFinite(Number(asked)) ? Number(asked) : Math.floor(Math.random() * 1e6);
