// Vehicles and drivers. Numbers are the whole handling model, so tuning happens here.
export const RIDES = {
  acorn:  { id: 'acorn',  name: 'Acorn',  top: 27.4, accel: 15.0, turn: 1.0,  grip: 8.5, slide: 3.1, charge: 1.0,  mass: 1.0, air: 1.0, off: 0.62, bars: [3, 3, 3], hint: 'Good at everything' },
  petal:  { id: 'petal',  name: 'Petal',  top: 26.6, accel: 20.0, turn: 1.12, grip: 10,  slide: 3.7, charge: 0.95, mass: 0.75, air: 1.1, off: 0.7, bars: [2, 5, 4], hint: 'Quick and nimble' },
  kettle: { id: 'kettle', name: 'Kettle', top: 28.8, accel: 11.5, turn: 0.9,  grip: 7.6, slide: 2.8, charge: 1.0,  mass: 1.6, air: 0.85, off: 0.56, bars: [5, 1, 2], hint: 'Heavy, fastest once rolling' },
  moth:   { id: 'moth',   name: 'Moth',   top: 27.2, accel: 14.0, turn: 1.06, grip: 7.8, slide: 2.4, charge: 1.28, mass: 0.85, air: 1.5, off: 0.6, bars: [3, 3, 5], hint: 'Born to drift and fly' },
};
export const COLORS = [['Poppy', '#e8432e'], ['Honey', '#f2a71b'], ['Clover', '#3fa34d'], ['Lagoon', '#1f9fc4'], ['Iris', '#7a4fd8'], ['Rose', '#ee6fa8']];
// look: ears, muzzle, fur, belly, shirt. ways: skill speed, line offset, slide how early they drift, push elbows, wait seconds before using an item
export const RIVALS = [
  { id: 'bram',   name: 'Bram',   ride: 'kettle', color: '#4c6b8a', look: { ears: 'round', fur: '#4a4a55', belly: '#f3efe6', top: '#c8553d', stripe: true }, ways: { skill: 0.985, off: 0.0, slide: 0.034, push: 1.0, wait: 5, cut: 0.1 } },
  { id: 'pip',    name: 'Pip',    ride: 'petal',  color: '#f6cf3f', look: { ears: 'big', fur: '#c9b7a6', belly: '#fff3e6', top: '#3f8f93' }, ways: { skill: 0.955, off: 1.4, slide: 0.045, push: 0.2, wait: 1, cut: 0.5 } },
  { id: 'fenn',   name: 'Fenn',   ride: 'moth',   color: '#d8562a', look: { ears: 'point', fur: '#ec7a2f', belly: '#fff3e0', top: '#2f3f6b', snout: 1 }, ways: { skill: 0.995, off: -0.6, slide: 0.026, push: 0.5, wait: 2.5, cut: 0.8 } },
  { id: 'odette', name: 'Odette', ride: 'acorn',  color: '#f4f1ea', look: { ears: 'none', fur: '#ffffff', belly: '#ffffff', top: '#e86a8a', beak: '#f59a23' }, ways: { skill: 0.97, off: -1.6, slide: 0.04, push: 0.8, wait: 0.4, cut: 0.2 } },
  { id: 'moss',   name: 'Moss',   ride: 'acorn',  color: '#5b7be8', look: { ears: 'cap', fur: '#f1e3cf', belly: '#f1e3cf', top: '#8a6a3a', cap: '#e8485a' }, ways: { skill: 0.94, off: 2.2, slide: 0.05, push: 0.1, wait: 7, cut: 1 } },
  { id: 'juni',   name: 'Juni',   ride: 'petal',  color: '#8fd0b0', look: { ears: 'long', fur: '#b98a62', belly: '#fbead2', top: '#f2b63c' }, ways: { skill: 0.975, off: 0.8, slide: 0.032, push: 0.4, wait: 2, cut: 0.4 } },
  { id: 'rook',   name: 'Rook',   ride: 'moth',   color: '#3a3f66', look: { ears: 'none', fur: '#2c3252', belly: '#3b4370', top: '#9a55dd', beak: '#e9c46a' }, ways: { skill: 0.965, off: -2.2, slide: 0.03, push: 0.6, wait: 4, cut: 0.6, late: 0.05 } },
];
export const YOU = { id: 'you', name: 'You', look: { ears: 'hair', fur: '#ffc391', belly: '#ffc391', top: '#2f6fd0', hair: '#eaf6ff' } };
export const ITEMS = ['comet', 'puff', 'bell', 'honey', 'tether'];
