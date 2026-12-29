// The recorded sounds in sounds/ (made with ElevenLabs, cut by ember-audio/embercut.py): which file plays for which name, what a creature sounds like when struck, and loading.
// A name that is not here is made up in audio.js.
const S = (files, pitch = 1, vol = 1) => ({ f: [].concat(files), p: pitch, v: vol });
export const PLAY = {
  // her weapons in the air
  sword1: S('sword', 1.05), sword2: S('sword', .96), sword3: S('sword', .82, 1.25), scythe1: S('scythe', 1.04), scythe2: S('scythe', .96), scythe3: S('scythe', .82, 1.2), maul1: S('maul'), maul2: S('maul-hit', .95), spear: S('spear'), harpoon1: S('spear', .85), dagger1: S('dagger'), bow: S('bow-shot'), harpoonshot: S('harpoon'), boltW: S(['wand-king', 'wand-wisp'], 1.1, .64), boltW3: S(['wand-wisp', 'wand-king'], .85, .8), /* the wisp wand: two sounds in turn (user, 29 Dec) */ boltB: S('wand', .85), boltE: S('wand-fire'),
  // she herself
  basfire: S('bas-fire'), basslam: S('boss-slam', .9), bastail: S(['wand-king', 'boss-swing'], .8, 1.3), basstone: S('bas-stone'), 'cry-basilisk': S('bas-pain'),
  roarwarden: S('roar-warden'), roarrootback: S('rb-roar'), rbcharge: S('rb-charge'), rbswing: S('rb-swing'), rbslam: S('rb-slam'), rbroots: S('rb-roots'), 'cry-rootback': S('rb-hurt'), roargravewarden: S('roar-grave'), roarthorn: S('roar-thorn'), roarskaldra: S('roar-skaldra'), roarorsevar: S('roar-orsevar'),
  spiderwake: S('spider-wake'), spidertell: S('spider-tell'), spiderclaw: S('spider-claw'), spiderweb: S('spider-web'), spiderrun: S('spider-run'), spiderland: S('spider-land'), spiderneedles: S('spider-needles'), spiderdeath: S('spider-death'),
  stormshot: S('arrow-storm-shot', 1, .65), stormhit: S('arrow-storm-hit', 1, .65), ghostshot: S('arrow-ghost-shot', 1, .65), ghosthit: S('arrow-ghost-hit', 1, .65),
  dodge: S('cape-ember', 1, .5), evade: S('cape-blink', 1.1, .8), guard: S('guard'), perfect: S('parry'), leap: S('leap'), land: S('land'), hop: S('ride-hoof', 1, .8),
  // foes
  hit: S('hit-flesh'), crit: S('hit-flesh', .8, 1.3), clang: S('hit-metal'), foedie: S('foe-die'), slam: S('boss-slam'), ring: S('ram-ring'),
  tell: S('foe-tell2'), tockback: S('tock-rewind', 1, .45), capevoid: S('tock-rewind', 1, .45), capecrow: S('cape-crow'), capesands: S('cape-ember', .72, .75), rideon: S('ride-on'), swipe: S('foe-swing'), stagger: S('stagger'), wisp: S('wisp'), cinder: S('cinder'), bossswing: S('boss-swing'), roar: S('boss-roar'), bossdown: S('boss-down'), charge: S('charge'), pillar: S('pillar'),
  // things
  ember: S('ember-pick', 1, .8), pickup: S('item-pick'), chest: S('chest'), beacon: S('beacon'), rest: S('rest-fire'), gate: S('gate'), cast: S('cast'), splash: S('splash'), treasure: S('treasure'), notice: S('notice'), nibble: S('nibble'), deny: S('deny'), eat: S('eat'), cook: S('cook'), quake: S('quake'), circle: S('circle'), fogreel: S('fog-reel'), fogrise: S('fog-rise'), bite: S('bite'), catch: S('catch'), ui: S('ui-tap'), door: S('door'), frosthit: S('frost-hit', 1, .8),
  throw: S('throw'), pumpkin: S('pumpkin'), smash: S('hit-glass'), wasps: S('wasps'), straw: S('straw'), drink: S('drink'), blink: S('cape-blink'),
  // the giant and the World Serpent
  groan: S('giant-groan'), giantbreath: S('giant-breath'), giantwake: S('giant-wake'), giantroar: S('giant-roar'), giantwho: S('giant-who'),
  snakewake: S('snake-wake'), snakespeak: S(['snake-speak1', 'snake-speak2']), snakecry: S('snake-cry'), snakerush: S('snake-sweep'), snakebite: S('snake-bite'), snakebreath: S('snake-breath'), snakehurt: S('snake-hurt'), snakedie: S('snake-die'), harpoonfire: S('ballista'), 'of-scale': S('hit-stone', .8),
  // spells and powers
  kingstart: S('king-start'), kingopen: S('king-open', 1, .8), kingfly: S('king-fly'), kinghit: S('king-hit', 1, .8), star: S('star-hit'), burst: S('skill-burst'), zap: S('zap'), wave: S('wand-fire'),
  spell: S('cape-blink', 1.1, .7), wisps: S('wand', 1, .8), roots: S('hit-wood', .8), veil: S('cape-blink', .85), enchant: S('cape-blink', .9), mana: S('spell-mana'), shield: S('hit-ice', .8, .7), sell: S('sell-witch'), buy: S('sell'),
  // voices
  tallow0: S('tallow-1'), tallow1: S('tallow-2'), tallow2: S('tallow-3'), // the line the shop shows
  herhit: S(['hero-hit1', 'hero-swing1', 'hero-swing2', 'hero-hit2', 'hero-swing3', 'hero-ha1', 'hero-swing4', 'hero-hit3', 'hero-swing5', 'hero-hup2', 'hero-swing6']), herhurt: S(['hero-hurt1', 'hero-ouch1', 'hero-ouch2', 'hero-hurt2', 'hero-ouch3', 'hero-oof1', 'hero-ouch4']), herfall: S(['hero-fall', 'hero-oof2']), hermana: S('hero-mana'),
  hercool: S('hero-cool1b'), herfire: S(['hero-fire1b', 'hero-fire2']), herow: S('hero-low1'), herlast: S('hero-last1'), herwin: S(['hero-giant1', 'hero-giant1b']), heridle: S('hero-idle1'), herfight: S(['hero-fight1', 'hero-fight2']), herdodge: S('hero-dodge1'), herblock: S('hero-block1'), herkill: S('hero-kill1'), hergasp: S(['hero-gasp1', 'hero-gasp2']), herohh: S(['hero-ohh1', 'hero-ohh2']), herphew: S(['hero-phew1', 'hero-phew2']), heroww: S(['hero-oof2', 'hero-tch1', 'hero-tch2']), herember: S('hero-ember1'), hervoid: S('hero-void1'), hercrow: S('hero-crow1'), // game/voice.js
  recall: S('recall', 1, .9), recallend: S('recall-end'), annwelcome: S('ann-welcome'), annminions: S('ann-minions') };
for (const k of ['flesh', 'imp', 'bone', 'cloth', 'wood', 'stone', 'ice', 'glass', 'metal', 'wolf', 'ghost', 'griffin', 'ogre', 'slime']) PLAY['of-' + k] = S('hit-' + k);
for (const k of ['grass', 'stone', 'ice', 'wood']) PLAY['step-' + k] = S('step-' + k);
/** made-up sounds of the fight: silent until they have a recording (user, 27 Dec) */ export const OUT = new Set('bosstell bossswing charge cinder roar bossdown pillar tell stagger wisp notice circle swipe frost draw'.split(' '));
/** loud things let the music step back, voices keep their own pitch, and these keep a pause between two */
for (const k of ['husk', 'robe', 'ghost', 'wolf', 'ogre', 'wood', 'stone', 'ram', 'bug', 'armour']) PLAY['cry-' + k] = S('cry-' + k); PLAY['cry-imp'] = S('hit-imp'); PLAY['cry-griffin'] = S('hit-griffin');
export const EXACT = /^(her|ann|recall|tallow|giantwho|snakespeak)/, PAUSE = { hermana: 3, hercool: 3, herfire: 20, herlast: 60, heridle: 90, herohh: 60, herphew: 30, hergasp: 15, heroww: 15, herember: 60, hervoid: 60, hercrow: 60, hop: .3, herhurt: .9, crit: .05, kinghit: .06 };
// only loaded in the lands where they are heard
const FAR = [[/^spider/, ['grove']], [/^(ann-|recall)/, ['grove']], [/^roar-orsevar/, ['ash']], [/^fog-/, ['skyland']], [/^step-ice/, ['lake', 'peaks']], [/^giant/, ['hills', 'fog', 'back', 'giant']], [/^(snake|ballista)/, ['skyland', 'serpent']], [/^tallow/, ['grove']], [/^bas-/, ['wood']], [/^(hit-griffin|ram)/, ['high', 'peaks']]];
export const FILES = [...new Set(Object.values(PLAY).flatMap(s => s.f))], wanted = land => FILES.filter(f => { const r = FAR.find(([q]) => q.test(f)); return !r || r[1].includes(land); });
export const STEP = (land, area) => ['lake', 'peaks'].includes(land) ? 'ice' : land === 'sea' ? 'wood' : ['skyland', 'locke', 'city', 'deeps'].includes(land) || area === 'court' ? 'stone' : 'grass';
const OF = { imp: 'imp', pups: 'imp', husk: 'bone', robe: 'cloth', archer: 'ghost', mage: 'cloth', moon: 'cloth', rot: 'slime', widow: 'cloth', caller: 'cloth', binder: 'cloth', dancer: 'cloth', astronomer: 'cloth', shaman: 'cloth', briar: 'cloth', candlew: 'cloth', raven: 'cloth', bride: 'ghost', masked: 'cloth', long: 'cloth', burner: 'cloth',
  treant: 'wood', stump: 'wood', stag: 'wood', hand: 'wood', wreck: 'wood', wreckB: 'wood', brute: 'ogre', worm: 'slime', stone: 'stone', stonebig: 'stone', gargoyle: 'stone', firegolem: 'stone', roller: 'stone', rimehorn: 'ice', mantis: 'glass', knell: 'flesh', wolf: 'wolf', wolfbig: 'wolf', ghost: 'ghost', ghostbig: 'ghost',
  griffin: 'griffin', orc: 'ogre', 'orc*': 'ogre', ogre: 'ogre', 'ogre*': 'ogre', gaoler: 'metal', suit: 'metal', suitbig: 'metal', grave: 'metal', gate: 'metal', bearer: 'metal', vat: 'slime', boss: 'metal', rootback: 'wood', gravewarden: 'stone', skaldra: 'ice', nythera: 'glass', orsevar: 'metal', basilisk: 'stone', thorn: 'wood', serpent: 'scale' };
export const madeOf = k => OF[k] || 'flesh';
// the voice of a creature: when it notices her and at every third blow. In between, those of `SOFT` give only a thud
const VOICE = { bone: 'husk', cloth: 'robe', ghost: 'ghost', wolf: 'wolf', ogre: 'ogre', wood: 'wood', stone: 'stone', glass: 'bug', metal: 'armour', imp: 'imp', griffin: 'griffin' }, OWN = { basilisk: 'basilisk', rootback: 'rootback', knell: 'ram', rimehorn: 'ram', wreck: 'bug', wreckB: 'bug' };
/** no sound of the blow itself, they scraped (user, 27 Dec) */ export const QUIET = new Set(['stone', 'wood', 'scale']);
export const SOFT = new Set(['bone', 'cloth', 'ghost', 'wolf', 'ogre', 'imp', 'griffin']), voiceOf = k => { const v = OWN[k] || VOICE[OF[k]]; return v ? 'cry-' + v : ''; };
