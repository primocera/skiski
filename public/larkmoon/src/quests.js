// Chapters 2 and 3: every word the player reads, and what each quest asks for. The rules live in story.js.
import { QUESTS, ROWAN, CHARMS, FOES, ITEMS, REGION_CAMPS } from './data.js';
import { MORE_LANDS, TURN } from './shared.js';

export const PEOPLE = {
  rowan: { name: 'Rowan', role: 'Job master' }, tilda: { name: 'Tilda', role: 'Merchant' },
  maren: { name: 'Maren', role: 'Lake keeper' }, bram: { name: 'Bram', role: 'Smith' }, pip: { name: 'Pip', role: 'Lost, allegedly' }, orsel: { name: 'Orsel', role: 'Stargazer' },
};
export const REGION_INFO = {
  meadow: { name: 'Larkmoon Fields', lv: 'Lv 1-7', desc: 'Home. Rowan, Tilda and the stone ring.' },
  toad: { name: 'The Toadstool Wood', lv: 'Lv 6-8', desc: 'A village in mushrooms as tall as mills.' },
  hang: { get name() { return TURN.k > .5 ? 'The Sky Castle' : 'The Upside-down Castle'; }, lv: 'Lv 7-10', get desc() { return TURN.k > .5 ? 'It stands again, high over the lake.' : 'It hangs head down over a lake. Nobody knows why.'; } },
  mere: { name: 'Mirrormere', lv: 'Lv 8-11', desc: 'A lake with a sunken shrine in the middle.' },
  heights: { name: 'Silverpine Heights', lv: 'Lv 12-16', desc: 'A high valley, close to the stars.' },
};

// Stage 5 follows Mosshorn. `to` is who finishes the quest, `say` what they answer, `wait` what people say while it is open.
export const MAIN = [
  { id: 'bite', type: 'talk', region: 'meadow', title: 'A bite out of the moon', text: 'Talk to Rowan', at: 'rowan', to: 'rowan', xp: 60,
    say: ['You did it. The whole meadow is asleep, and smiling.', 'But look up tonight. The moon has a bite taken out of it. Every night it gets a little smaller.', 'The old moon gate on the south road is humming again. My friend Maren keeps the lake on the other side. Would you look in on her?'], yes: 'I will go' },
  { id: 'maren', type: 'talk', region: 'mere', title: 'Through the moon gate', text: 'Meet Maren by the lake', at: 'maren', to: 'maren', xp: 120, coins: 20,
    say: ['Rowan sent you? Then he is worried too. Welcome to Mirrormere.', 'There is a bell under this lake. It used to ring at dusk and everyone slept well. Now it is silent, and the light is going out.', 'Start with the shore lanterns. Light them in the old order, or they go out again. "The heron wakes first and the fish jumps after. The frog sings third, and last comes the moon with laughter."'], yes: 'Heron, fish, frog, moon' },
  { id: 'lanterns', type: 'lanterns', region: 'mere', of: 4, label: 'Lanterns', title: 'The old order', to: 'maren', xp: 230, coins: 40, gift: 'guard',
    say: ['Look at them! I had forgotten how pretty the shore is.', 'You have a warm hand with light. Let me show you something: how to stand inside it. We call it the lantern guard.', 'Now the bell. It lost its clapper, and only shell plate is hard enough for a new one. Bram, our smith, knows more.'], yes: 'Show me',
    wait: { maren: ['Heron, fish, frog, moon. The little picture on each lantern tells you which is which.'], bram: ['Lanterns first. Maren gets cross when people skip steps.'], pip: ['I tried to light them once. I did frog first. Everything went whoosh.'] } },
  { id: 'plates', type: 'plates', region: 'mere', of: 4, label: 'Shell plates', title: 'A heart for the bell', at: 'beach', text: 'Pincers on the east beach carry shell plates', to: 'bram', xp: 280, coins: 60,
    say: ['Ha! Beautiful plates. This will ring, all right.', 'Leave the clapper to me. And come by whenever you like: bring what you find and I will make swords from it, or make yours sharper.', 'One more thing. My small helper is gone. Pip said "I will find the bell myself" and ran off west. That was this morning.'], yes: 'I will find Pip',
    wait: { bram: ['Four plates, from the pincers on the east beach. That big claw blocks everything. Go round it, or wait until it slams and gets stuck.'], maren: ['Bram is at the forge, the one with all the smoke.'], pip: ['Pincers look grumpy, but I think they are just shy.'] } },
  { id: 'clues', type: 'clues', region: 'mere', of: 4, label: 'Clues', title: 'Small footprints', to: 'pip', xp: 180, coins: 20,
    say: ['Oh! You found me! I was not lost. I was exploring. For a long time. In one place.', 'There are frogs everywhere and they all jump at me. Can we go home? You walk in front.'], yes: 'Stay close to me',
    wait: { maren: ['Look along the west path. Pip drops things. All the time, really.'], bram: ['Follow the west shore. Pip never could hold on to a scarf.'] } },
  { id: 'escort', type: 'escort', region: 'mere', of: 1, label: 'Pip', title: 'The way home', text: 'Lead Pip back to the camp. Wait when Pip falls behind', at: 'camp', to: 'maren', xp: 260, coins: 50, charm: 'whistle',
    say: ['Pip! Come here, you muddy little frog.', 'Thank you. Pip wants you to have this whistle. It is a very serious present.', 'Bram has hung the new clapper, but the path to the shrine is hidden in mist. Moonlight opens it. At night the well in the north throws a beam. Turn the three old mirrors until it reaches the shrine door.'], yes: 'When the moon is up',
    wait: { bram: ['You found the little one? Good. Good. I had something in my eye, that is all.'] } },
  { id: 'mirrors', type: 'mirrors', region: 'mere', of: 3, label: 'Mirrors', title: 'Moonlight on water', xp: 300, coins: 40, night: true,
    wait: { maren: ['Only at night. You can rest by the fire until the moon is up.', 'Follow the beam from the well. Each mirror has to send it on to the next, and the last one to the shrine.'], bram: ['Mirrors are just swords that gave up fighting. Turn them gently.'], pip: ['I polished the one near the camp! With my sleeve. So it is a bit smeary.'] } },
  { id: 'tolla', type: 'boss', kind: 'tolla', region: 'mere', of: 1, label: 'Tolla', title: 'The bell under the lake', text: 'Cross the drowned steps to the shrine', at: 'shrine', to: 'maren', xp: 500, coins: 120, gift: 'tide', item: 'bellmetal',
    say: ['I heard it. From one end of the lake to the other. Old Tolla is ringing again.', 'She was never angry. She was having a bad dream, because the moonlight that lets her sleep is being stolen.', 'Something up in the Heights is drinking it. The gate knows the way now. Find Orsel, she watches the stars. And thank you, truly.'], yes: 'To the Heights',
    wait: { maren: ['The steps are just under the water. Bring potions. When the bell rings, dash through the sound.'], bram: ['After a good spin she gets dizzy. That is your moment.'], pip: ['Is she big? I bet she is really big.'] } },
  { id: 'orsel', type: 'talk', region: 'heights', title: 'The high road', text: 'Find Orsel at the star camp', at: 'orsel', to: 'orsel', xp: 160, coins: 20,
    say: ['Shh. Listen. No? That is what I mean. The stars used to hum up here.', 'I know the thief. Her name is Vesper, a moth as big as a barn. She was always gentle. Now she cannot stop drinking.', 'Her little ones come for my star lamp every night. If it goes dark, we lose the path. Light it, and stand with me.'], yes: 'I will guard the lamp',
    wait: { maren: ['Take the moon gate behind the camp. Orsel talks to the sky, but she is quite sane.'], rowan: ['Orsel? She once told me my chair was in the way of a comet.'] } },
  { id: 'lamp', type: 'defend', region: 'heights', of: 3, label: 'Waves', title: 'Keep it burning', at: 'lamp', text: 'Light the star lamp and keep it burning', to: 'orsel', xp: 480, coins: 90,
    say: ['Still burning! I did not even drop my tea.', 'Vesper hides in the old observatory, past a door that sings. To wake its stones we need starlight you can hold.', 'Tonight the sky is loose. In the field to the east, stars are coming down. Be there when they land. They go cold quickly.'], yes: 'Catching stars. Of course',
    wait: { orsel: ['Touch the lamp when you are ready. They come from three sides. The moths go for the light, the foxes go for you.'] } },
  { id: 'stars', type: 'stars', region: 'heights', of: 6, label: 'Fallen stars', title: 'Loose sky', at: 'starfield', to: 'orsel', xp: 420, coins: 70, night: true,
    say: ['Warm, are they not? Six little suns.', 'Bram would give his beard for the splinters. Keep them.', 'Now the door, north of the meadow with the four stones. It sings a tune. Give it back the same tune and it opens. My ears are too old for it.'], yes: 'I will listen',
    wait: { orsel: ['East of here, where the ground glitters. At night. Run to the ring of light before the star goes cold.'] } },
  { id: 'door', type: 'door', region: 'heights', of: 3, label: 'Songs', title: 'The singing door', at: 'door', text: 'Listen to the door, then play its song on the four stones', xp: 360, coins: 60,
    wait: { orsel: ['It shows each note as a light over the stone. Watch, then touch them in the same order.'] } },
  { id: 'seals', type: 'seals', region: 'heights', of: 3, label: 'Seals', title: 'Three quiet lights', xp: 520, coins: 90, gift: 'echo',
    wait: { orsel: ['The builders locked the stair with three seals. West, east, and in the hidden garden. Each one has its guards.'] } },
  { id: 'vesper', type: 'boss', kind: 'vesper', region: 'heights', of: 1, label: 'Vesper', title: 'The moth that drank the moon', text: 'Climb the stair to the observatory', at: 'arena', to: 'orsel', xp: 900, coins: 200, item: 'moonrise', night: true,
    say: ['Listen! There. The humming. All of them, at once.', 'She was so full of light that she could not find the dark to sleep in. You gave her both back.', 'Go home and tell Rowan the moon is whole. I think a few of us will come along.'], yes: 'Come to the meadow',
    wait: { orsel: ['She is not wicked, only too full. When it goes black, wake the three lenses. Light finds light.'] } },
  { id: 'home', type: 'talk', region: 'meadow', title: 'A whole moon', text: 'Go home to Rowan', at: 'rowan', to: 'rowan', xp: 400, coins: 300,
    say: ['Come here. No, closer. Look at it. Not one bite missing.', 'Everybody came. Maren, Bram, Orsel, even Pip. There is a fire, and Tilda brought every apple she owns.', 'The gates stay open. There are always more paths, and someone always needs a hand. But tonight, sit down for once.'], yes: 'Sit by the fire' },
];
if (MORE_LANDS && QUESTS.length < 6) QUESTS.push(...MAIN);
/** quest names to stage numbers, so nothing else in the code has to count */
export const Q = Object.fromEntries(QUESTS.map((q, i) => [q.id, i])); Q.end = QUESTS.length;
export const LANTERN_ORDER = ['heron', 'fish', 'frog', 'moon'];
export const CLUES = [
  { text: 'Look at the yellow scarf', find: 'A yellow scarf on a reed. Wet frog prints lead north along the shore.', next: 'Something yellow hangs on the reeds by the west path' },
  { text: 'Look at the little boat', find: 'A bark boat with a stick for a mast. "The Unsinkable Pip". It points toward the willows.', next: 'Follow the wet prints along the west shore' },
  { text: 'Look at the wooden sword', find: 'Pip would never leave this behind on purpose. Somebody is croaking. A lot of somebodies.', next: 'Look for the next thing Pip dropped, toward the willows' },
  { next: 'Pip must be in the willow grove' },
];

// Optional quests. `from` stage they appear, `who` gives and takes them.
export const SIDE = {
  apples: { who: 'tilda', from: 5, region: 'meadow', at: 'orchard', of: 5, label: 'Golden apples', title: 'Apples with legs', text: 'Catch the golden apples in the orchard. They run. Dash!', charm: 'core', xp: 160, coins: 40,
    ask: ['You will not believe me, but five of my golden apples have grown legs. They are in the orchard, laughing.', 'I cannot run in these shoes. Would you?'], yes: 'I will catch them', done: ['All five! Now sit still, you little rascals.', 'Take this. It is the core of the oldest one. It keeps you warm.'] },
  bristle: { who: 'rowan', from: 5, region: 'meadow', at: 'bristle', of: 1, label: 'Old Bristle', title: 'The old one', text: 'Find Old Bristle in the tall grass, far east', charm: 'tusk', xp: 260, coins: 80, foe: 'bristle',
    ask: ['There is a boar in the far east that is older than me. Old Bristle. He has started to knock over fences for fun.', 'He respects strength and nothing else. Go and say hello, loudly.'], yes: 'I will say hello', done: ['He gave you a ring from his tusk? He never gave me anything but bruises.'] },
  fireflies: { who: 'maren', from: Q.plates, region: 'mere', of: 10, label: 'Fireflies', title: 'A jar of evening', text: 'At night, catch the golden fireflies around the lake', night: true, xp: 260, coins: 90, mats: { wisp: 3, reed: 3 },
    ask: ['Pip is afraid of the dark, and will not say so. A jar of fireflies would help.', 'The golden ones come out at night, all around the lake. Just walk up to them.'], yes: 'One jar, coming up', done: ['Oh, they are lovely. Pip will say they are for "science".', 'Here, I kept these for someone kind.'] },
  king: { who: 'bram', from: Q.clues, region: 'mere', at: 'king', of: 1, label: 'The Reed King', title: 'His royal wetness', text: 'Visit the pool in the northeast', charm: 'crown', xp: 380, coins: 100, foe: 'king',
    ask: ['Hear that at night? BRROOP. That is the Reed King, northeast pool. Largest frog you ever saw.', 'He took my best hammer. I want it back. Or at least I want him to be sorry.'], yes: 'Leave him to me', done: ['My hammer! It is... sticky. And he gave you his crown? You must have been polite.'] },
  race: { who: 'pip', from: Q.mirrors, region: 'mere', of: 10, label: 'Rings', title: 'Faster than Pip', text: 'Run through every ring around the lake in time', charm: 'feather', xp: 260, coins: 60,
    ask: ['I put up ten rings, all the way round to the well. I am the fastest here. Because nobody else tried.', 'Do you want to try? You have to be quick!'], yes: 'Ready, set', done: ['Whoa. WHOA. That was so fast I forgot to breathe.', 'You get my lucky feather. It is from a real lark.'] },
  parcels: { who: 'tilda', from: Q.orsel, region: 'any', of: 3, label: 'Parcels', title: 'Tilda delivers', text: 'Bring a parcel to Maren, Bram and Orsel', charm: 'bell', xp: 320, coins: 120,
    ask: ['You know people at the lake AND in the mountains? Do you know what that is? That is a trade route!', 'One parcel for Maren, one for Bram, one for Orsel. Tell them I said the first one is free.'], yes: 'Give me the parcels', done: ['All delivered? And they want more? I need a bigger backpack.', 'You are a partner now. Partners get a bell.'] },
  tablets: { who: 'orsel', from: Q.lamp, region: 'any', of: 6, label: 'Moon tablets', title: 'What the stones say', text: 'Read the six blue tablets, two in each land', charm: 'coin', xp: 460, coins: 150,
    ask: ['The old builders wrote things down on blue stones. Six of them. Two in each land, always somewhere quiet.', 'Read them for me? My knees do not like quiet places.'], yes: 'I like quiet places', done: ['So that is how it began. They built all of it, the bell and the door and the ring, just so one moth could sleep.', 'Keep this coin. It is as old as the story.'] },
  whitefox: { who: 'orsel', from: Q.stars, region: 'heights', of: 6, label: 'Trail', title: 'The white fox', text: 'At night, follow the white fox. It waits for you', night: true, xp: 380, coins: 80, mats: { fang: 4, star: 3 },
    ask: ['Some nights a white fox sits on the west path and looks at me. When I stand up, it walks.', 'I think it wants to show somebody something. Follow it, but do not chase it.'], yes: 'I will follow', done: ['A garden of night bells? Up there, all this time?', 'It chose well. Here, these were in my pocket. They hum when you are near.'] },
};
export const TABLETS = {
  t1: { x: -52, z: -28, text: 'One. "The moon had a friend, a small moth who came every night to say hello."' }, t2: { x: 21, z: -98, text: 'Two. "The moth grew, for moonlight is food. We carved a ring of stone so the forest would keep watch."' },
  t3: { text: 'Three. "We hung a bell in the lake. When it rings, the moth remembers to sleep."' }, t4: { text: 'Four. "A tortoise asked to guard the bell. We said it might be a long time. She said: good."' },
  t5: { text: 'Five. "High up we built her a room with a round roof, to hold exactly one night."' }, t6: { text: 'Six. "If you read this, she is awake and afraid. Be gentle. Bring her light, and then bring her the dark."' },
};
export const MEADOW_CHESTS = [{ id: 'c1', x: -93, z: 14 }, { id: 'c2', x: 88, z: -56 }];
// chest contents: a sword, coins, materials, potions
export const CHESTS = {
  c1: { coins: 70, hp: 3, mp: 3 }, c2: { coins: 90, mats: { reed: 2, plate: 2 } },
  m1: { item: 'reedwhisper', coins: 40 }, m2: { coins: 90, mats: { plate: 3 } }, m3: { coins: 80, mats: { wisp: 4 }, mp: 2 }, m4: { coins: 50, hp: 3, mats: { reed: 3 } }, m5: { coins: 160, mats: { rune: 2 }, hp: 2 },
  h1: { coins: 160, mats: { fang: 4 }, mp: 3 }, h2: { coins: 160, mats: { dust: 5, star: 2 } }, h3: { coins: 200, mats: { rune: 4 } }, h4: { coins: 60, hp: 3, mp: 3 }, h5: { coins: 110, mats: { fang: 3, star: 2 } },
};
export const CHATTER = {
  rowan: s => s < Q.lanterns ? ['The gate is at the end of the south road. Step on the stones and think of water.'] : s < Q.orsel ? ['How is the lake? Maren writes that you are useful. That is high praise.'] : s < Q.end ? ['The moon is still thin. I keep a lamp in the window for you.'] : ['Best seat in the meadow. Mosshorn, Tolla and Vesper all said you may wake them for practice.'],
  tilda: () => ['Potions, swords, and one slightly bruised apple. What do you need?'],
  maren: s => s >= Q.end ? ['The bell rang at dusk, and I slept like a stone. A happy stone.'] : s > Q.tolla ? ['She rings every evening now. Even Bram hums along.'] : ['Mind the deep water. The shallow part is fine, if you do not mind wet boots.'],
  bram: s => s >= Q.clues ? ['Bring me what you find. Metal, shell, starlight, I am not picky.'] : ['I am Bram. I fix things. At the moment I am waiting for something to fix.'],
  pip: s => s >= Q.end ? ['Can a frog hood be a crown? Asking for me.'] : s > Q.escort ? ['I told everybody I saved you. I hope that is fine.'] : ['I am Pip. This is not a hat, it is a frog. Do not wake it.'],
  orsel: s => s >= Q.end ? ['Four hundred stars, all in tune. I may cry. Pass me an apple.'] : ['Look up now and then. It is free, and nobody does it.'],
};

// ---------- what there is to find ----------
/** the lists the journal counts; with the other lands switched off only what the Fields hold */
export const FIND = { items: Object.keys(ITEMS), charms: Object.keys(CHARMS), chests: Object.keys(CHESTS), foes: Object.keys(FOES), tablets: 6 };
if (!MORE_LANDS) {
  for (const k in SIDE) if (SIDE[k].region !== 'meadow') delete SIDE[k];
  delete CHESTS.c2.mats; CHESTS.c2.hp = 2; CHATTER.rowan = () => [ROWAN[4].lines[1], 'And if you pass the old cairn by the south road, walk softly. Or bring potions.'];
  Object.assign(FIND, { items: FIND.items.filter(k => !ITEMS[k].where), charms: ['core', 'tusk', 'stone', 'scale'], chests: MEADOW_CHESTS.map(c => c.id), tablets: 0,
    foes: FIND.foes.filter(k => ['meadow', 'toad', 'hang'].some(r => REGION_CAMPS[r].some(c => c.kind === k)) || ['mosshorn', 'bristle', 'cairnling', 'cairnboss', 'moondragon'].includes(k)) });
}
/** a save that went on into the other lands comes home; what it had found stays, and its place in the story is kept for later */
export function settleSave(s) {
  if (MORE_LANDS) { if (s.far) { Object.assign(s, s.far); delete s.far; } return s; }
  if (s.stage > 5 || s.region === 'mere' || s.region === 'heights') { s.far ??= { stage: s.stage, quest: s.quest, count: s.count, turnin: s.turnin, qd: s.qd || {} }; s.stage = Math.min(5, s.stage); s.count = 0; s.turnin = false; s.qd = {}; }
  if (!['toad', 'hang'].includes(s.region)) s.region = 'meadow'; if (!SIDE[s.track]) s.track = 'main'; return s;
}
