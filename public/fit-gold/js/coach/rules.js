// What a clean rep looks like, in numbers. Sources sit beside the rules.
// basis 'source': the number itself is in the source. 'limit': the source gives the cue, the number is our limit for a phone video.
const S = (who, url, says) => ({ who, url, says });
const ACSM = S('ACSM position stand 2009', 'https://pubmed.ncbi.nlm.nih.gov/19204579/', 'Moderate speed: 1-2 s up, 1-2 s down.');
const INF = 1e6;
const c = (id, w, name, get, lo, hi, soft, unit, seg, at, src, basis, good, fix, extra = {}) => ({ id, w, name, get, lo, hi, soft, unit, seg, at, src, basis, good, fix, ...extra });

const lower = (src, min = 1) => c('lower', 1, ['Nadzorovan spust', 'Controlled lowering'], m => m.down, min, INF, 0.6, 's', 'load', 'down', [src], min === 1 ? 'source' : 'limit',
  ['Spust je miren in nadzorovan.', 'You lower the weight under control.'], ['Spuščaj počasneje. Med spustom v mislih štej do dve.', 'Lower more slowly. Count to two on the way down.']);
const drift = (hi, src, at = 'up') => c('path', 1.5, ['Ravna pot', 'Straight path'], m => m.drift, 0, hi, 10, 'cm', 'load', at, src, 'limit',
  ['Utež potuje skoraj navpično.', 'The weight travels almost straight up.'], ['Utež naj gre naravnost gor in dol, kot po tračnici.', 'Move the weight straight up and down, like on a rail.']);
const foot = (hi, src) => c('foot', 1.5, ['Nad sredino stopala', 'Over mid-foot'], m => m.foot, 0, hi, 9, 'cm', 'load', 'all', src, 'limit',
  ['Teža ostane nad sredino stopala.', 'The load stays over the middle of your foot.'], ['Teža naj bo nad sredino stopala. Občuti celo stopalo na tleh.', 'Keep the load over the middle of your foot. Feel the whole foot on the floor.']);
const kneeLock = (src, w = 1) => c('knees', w, ['Kolena iztegnjena zgoraj', 'Knees straight at the top'], m => m.knee[1], 163, 181, 18, '°', 'leg', 'top', src, 'limit',
  ['Vsako ponovitev končaš z ravnimi nogami.', 'You finish each rep with straight legs.'], ['Zgoraj se do konca zravnaj, preden začneš novo ponovitev.', 'Stand all the way up before the next rep.']);
const hipLock = (src, w = 1.5) => c('hips', w, ['Boki iztegnjeni zgoraj', 'Hips open at the top'], m => m.hip[1], 162, 181, 18, '°', 'back', 'top', src, 'limit',
  ['Zgoraj stojiš povsem zravnano.', 'You stand fully tall at the top.'], ['Na vrhu stisni zadnjico in se zravnaj.', 'Squeeze your glutes and stand tall at the top.']);
const hipsFirst = (src, hi = 10) => c('rise', 2, ['Boki in prsi skupaj', 'Hips and chest together'], m => m.leanUp, -90, hi, 10, '°', 'back', 'up', src, 'limit',
  ['Boki in prsi se dvigajo skupaj.', 'Your hips and chest rise together.'], ['Prsi in boki naj gredo gor hkrati. Boki naj ne prehitevajo.', 'Bring your chest and hips up at the same time. Do not let the hips shoot up first.'], { safety: true });

const SQ = [
  S('Straub & Powers 2024, IJSPT review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10987311/', 'Medium depth is 90-110° of knee flexion, thigh parallel to the floor.'),
  S('StrongLifts: How to squat', 'https://stronglifts.com/squat/', 'Break parallel, bar over mid-foot the whole time, lock hips and knees at the top.'),
  S('Hales et al. 2009, J Strength Cond Res', 'https://pubmed.ncbi.nlm.nih.gov/19910816/', 'Trunk angle at the squat sticking point 40.6 ± 6.3° in 25 competing lifters.'),
  S('ACE exercise library: back squat', 'https://www.acefitness.org/resources/everyone/exercise-library/11/back-squat/', 'Squat down so the hips are below the knees, back straight, chest up.'), ACSM];
const squat = { key: 'squat', name: ['Počep', 'Squat'], first: 'down', load: 'hands', signal: 'load', joint: 'knee', minJoint: 30, minRom: 18, need: ['sh', 'hip', 'kn', 'an'], phases: [['spust', 'lower'], ['dno', 'bottom'], ['dvig', 'drive'], ['zgoraj', 'top']], sources: SQ,
  big: 'knee', list: ['knee', 'lean', 'back', 'hip', 'shin', 'foot', 'height'],
  checks: [
    c('depth', 2.5, ['Globina', 'Depth'], m => m.thigh, -90, 10, 22, '°', 'leg', 'bottom', [0, 3], 'limit', ['Dovolj globoko: stegno pride vzporedno s tlemi.', 'Good depth: your thigh reaches parallel.'], ['Pojdi malo nižje, dokler stegno ni vzporedno s tlemi.', 'Go a little lower, until your thigh is parallel to the floor.'], { personal: true }),
    c('bend', 1.5, ['Upogib kolen', 'Knee bend'], m => m.knee[0], 0, 95, 25, '°', 'leg', 'bottom', [0], 'source', ['Kolena se dovolj pokrčijo.', 'Your knees bend enough.'], ['Kolena naj gredo mirno naprej in ven, da lahko sedeš nižje.', 'Let your knees travel forward and out so you can sit lower.'], { personal: true }),
    c('lean', 2, ['Naklon hrbta', 'Back lean'], m => m.leanMax, -10, 53, 15, '°', 'back', 'bottom', [2, 3], 'source', ['Hrbet ostane v dobrem kotu.', 'Your back stays at a good angle.'], ['Prsi drži višje in ne padaj naprej. Pomaga lažja utež.', 'Keep your chest up and do not tip forward. A lighter weight helps.'], { safety: true }),
    hipsFirst([1]), drift(9, [1]), foot(9, [1]), kneeLock([1]), lower(4)] };

const DL = [
  S('StrongLifts: How to deadlift', 'https://stronglifts.com/deadlift/', 'Bar over mid-foot, vertical bar path, bar dragged over the legs, hips and knees locked at the top.'),
  S('Pilot study of close and far bar set-up, PMC6162543', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6162543', 'A close bar means 43% less horizontal bar travel (citing Hancock et al.).'),
  S('Escamilla et al. 2000, Med Sci Sports Exerc', 'https://pubmed.ncbi.nlm.nih.gov/10912892/', 'Joint positions of conventional and sumo lifters at lift-off, knee pass and lockout.'),
  S('NASM exercise library: barbell deadlift', 'https://www.nasm.org/resource-center/exercise-library/barbell-deadlift', 'Bar over mid-foot, shoulders over the bar, extend hips and knees simultaneously.')];
const arms = src => c('arms', 1, ['Roke ravne', 'Arms straight'], m => m.elbowMinUp, 152, 181, 20, '°', 'arm', 'up', src, 'limit', ['Roke so ravne, vlečejo noge in boki.', 'Your arms stay long and your legs do the work.'], ['Roke naj visijo kot vrvi. Ne vleci s komolci.', 'Let your arms hang like ropes. Do not pull with your elbows.']);
const close = (src, hi = 14) => c('close', 2, ['Utež ob nogah', 'Weight close to legs'], m => m.leg, -30, hi, 9, 'cm', 'load', 'up', src, 'limit', ['Utež ostane tik ob nogah.', 'The weight stays close to your legs.'], ['Utež naj drsi tik ob nogah od tal do bokov.', 'Drag the weight up close to your legs, all the way.'], { safety: true });
const deadlift = { key: 'deadlift', name: ['Mrtvi dvig', 'Deadlift'], first: 'up', load: 'hands', signal: 'load', joint: 'hip', minJoint: 30, minRom: 22, need: ['sh', 'hip', 'kn', 'wr'], phases: [['začetek', 'set'], ['dvig', 'pull'], ['zgoraj', 'lockout'], ['spust', 'lower']], sources: DL,
  big: 'hip', list: ['hip', 'lean', 'back', 'knee', 'shin', 'foot', 'height'],
  checks: [
    c('setup', 1.5, ['Začetni položaj', 'Start position'], m => m.knee[0], 92, 150, 20, '°', 'leg', 'bottom', [0, 2], 'limit', ['Začneš z boki na pravi višini.', 'Your hips start at a good height.'], ['Pred dvigom pokrči kolena, da se goleni dotakneta palice, boki pa ostanejo nad koleni.', 'Bend your knees until your shins meet the bar, hips above your knees.'], { personal: true }),
    c('lean', 1.5, ['Prsi nad boki', 'Chest above hips'], m => m.lean[0], 0, 84, 12, '°', 'back', 'bottom', [0, 3], 'limit', ['Prsi so ob začetku višje od bokov.', 'Your chest starts higher than your hips.'], ['Preden dvigneš, izboči prsi in zravnaj hrbet.', 'Before you pull, lift your chest and flatten your back.'], { safety: true }),
    hipsFirst([0, 3], 8), close([0, 1]), drift(9, [0, 1]), arms([0]), hipLock([0, 3], 2), kneeLock([0, 3])] };

const RD = [
  S('Lee et al. 2018, J Exerc Sci Fit', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6323186', 'About 15° of knee flexion, bar in close contact with the legs on the way down.'),
  S("Men's Health UK: Romanian deadlift guide", 'https://uk.sports.yahoo.com/news/romanian-deadlift-beginner-guide-110300787.html', 'Soft knees, vertical shins, hips far back, stop between the knee and mid-shin.'),
  S('NASM exercise library: Romanian deadlift', 'https://www.nasm.org/resource-center/exercise-library/dumbbell-romanian-deadlift', 'Neutral spine and a slight knee bend, push the hips backward.'), ACSM];
const rdl = { key: 'rdl', name: ['Romunski mrtvi dvig', 'Romanian deadlift'], short: ['Romunski dvig', 'Romanian DL'], first: 'down', load: 'hands', signal: 'load', joint: 'hip', minJoint: 30, minRom: 20, need: ['sh', 'hip', 'kn', 'wr'], phases: [['spust', 'lower'], ['dno', 'bottom'], ['dvig', 'drive'], ['zgoraj', 'top']], sources: RD,
  big: 'hip', list: ['hip', 'lean', 'back', 'knee', 'shin', 'foot', 'height'],
  checks: [
    c('soft', 2, ['Mehka kolena', 'Soft knees'], m => m.knee[0], 140, 174, 15, '°', 'leg', 'bottom', [0, 2], 'source', ['Kolena so ravno prav pokrčena.', 'Your knees are bent just enough.'], ['Kolena samo malo pokrči in jih tako pusti. Gibljejo se boki.', 'Bend your knees slightly and keep them there. Your hips do the moving.']),
    c('hinge', 2, ['Pregib v bokih', 'Hip hinge'], m => m.lean[0], 52, 97, 15, '°', 'back', 'bottom', [1, 2], 'limit', ['Lep pregib v bokih.', 'A good hinge from the hips.'], ['Potisni boke nazaj, kot da z zadnjico zapiraš vrata.', 'Push your hips back, as if closing a door behind you.'], { personal: true }),
    c('back', 1.5, ['Boki nazaj', 'Hips back'], m => m.hipBack, 9, INF, 8, 'cm', 'back', 'bottom', [1, 2], 'limit', ['Boki gredo res nazaj.', 'Your hips really travel back.'], ['Boki naj gredo nazaj, ne dol.', 'Send your hips back, not down.']),
    close([0, 1]), c('reach', 1, ['Do pod kolen', 'Below the knees'], m => m.reach, -45, 4, 14, 'cm', 'load', 'bottom', [1], 'source', ['Spustiš se dovolj nizko.', 'You go low enough.'], ['Utež spusti do sredine goleni ali dokler hrbet ostane raven.', 'Lower the weight to just below the knees, as long as your back stays flat.'], { personal: true }),
    c('shin', 1, ['Goleni navpično', 'Shins upright'], m => m.kneeRange, 0, 32, 18, '°', 'leg', 'all', [0, 1], 'limit', ['Noge so mirne ves čas.', 'Your legs stay quiet all the way.'], ['Golen naj ostane skoraj navpična. To ni počep.', 'Keep your shins almost upright. This is not a squat.']),
    hipLock([2], 1.5), lower(3)] };

const PR = [
  S('StrongLifts: Overhead press', 'https://stronglifts.com/overhead-press/', 'Vertical bar path, elbows locked, bar over shoulders and mid-foot, knees and hips locked.'),
  S('CrossFit Essentials: The push press', 'https://www.crossfit.com/essentials/the-push-press', 'A shallow dip, torso completely vertical, then press to lockout.'),
  S('CrossFit L1 study guide: push press', 'https://open-exam-prep.com/study-guides/crossfit-l1/the-press-movement-series/push-press', 'Dip a couple of inches, heels down, torso upright.'),
  S('BarBend: Push press', 'https://barbend.com/push-press/', 'Dip to a quarter squat, hips straight down, chest tall.'), ACSM];
const pressChecks = [
  c('lock', 2.5, ['Roke iztegnjene zgoraj', 'Arms locked out'], m => m.elbowMax, 157, 181, 22, '°', 'arm', 'top', [0], 'limit', ['Vsak potisk dokončaš z ravnimi rokami.', 'You finish every press with straight arms.'], ['Potisni do konca, dokler nista komolca ravna.', 'Press all the way until your elbows are straight.'], { personal: true }),
  c('stack', 2, ['Zgoraj nad stopalom', 'Stacked at the top'], m => m.footTop, 0, 9, 9, 'cm', 'load', 'top', [0], 'limit', ['Utež je zgoraj točno nad stopali.', 'The weight ends right above your feet.'], ['Na vrhu naj bo utež nad ušesi in sredino stopala.', 'Finish with the weight over your ears and mid-foot.']),
  drift(12, [0, 1]),
  c('arch', 2, ['Trup pokonci', 'Torso tall'], m => -m.leanMin, -90, 13, 10, '°', 'back', 'up', [0, 1], 'limit', ['Med potiskom se ne usločiš.', 'You do not arch back as you press.'], ['Stisni zadnjico in trebuh, rebra dol. Ne nagibaj se nazaj.', 'Squeeze your glutes and abs, ribs down. Do not lean back.'], { safety: true }),
  c('rack', 1, ['Začetek pri ramenih', 'Start at the shoulders'], m => Math.abs(m.vsShLo), 0, 20, 12, 'cm', 'arm', 'bottom', [0], 'limit', ['Vsaka ponovitev se začne pri ramenih.', 'Each rep starts at your shoulders.'], ['Pred vsakim potiskom spusti utež do ramen.', 'Bring the weight back to your shoulders before each press.']),
];
const strict = c('legs', 1.5, ['Noge pri miru', 'Legs still'], m => m.kneeRange, 0, 14, 12, '°', 'leg', 'all', [0], 'limit', ['Dela samo zgornji del telesa.', 'Only your upper body does the work.'], ['Kolena zakleni, potiskajo samo roke.', 'Lock your knees and let your arms do the work.']);
const still = c('sway', 1, ['Boki pri miru', 'Hips still'], m => m.hipSway, 0, 7, 7, 'cm', 'back', 'all', [0], 'limit', ['Stojiš trdno kot steber.', 'You stand solid as a post.'], ['Stoj trdno, boki naj se ne zibljejo naprej in nazaj.', 'Stand firm. Do not let your hips sway.']);
const press = { key: 'press', name: ['Potisk nad glavo', 'Overhead press'], first: 'up', load: 'hands', signal: 'load', joint: 'elbow', minJoint: 35, minRom: 22, need: ['sh', 'hip', 'wr', 'el'], phases: [['začetek', 'set'], ['potisk', 'press'], ['zgoraj', 'lockout'], ['spust', 'lower']], sources: PR,
  big: 'elbow', list: ['elbow', 'lean', 'back', 'knee', 'fore', 'foot', 'height'], checks: [...pressChecks, strict, still, lower(4)] };
const pushPress = { ...press, key: 'pushpress', name: ['Potisk s koleni', 'Push press'], phases: [['počep', 'dip'], ['potisk', 'press'], ['zgoraj', 'lockout'], ['spust', 'lower']], big: 'dip', checks: [...pressChecks,
  c('dip', 1.5, ['Kratek počep', 'Shallow dip'], m => m.dip, 12, 58, 18, '°', 'leg', 'bottom', [1, 2, 3], 'limit', ['Počep pred potiskom je ravno prav kratek.', 'The dip before the press is just right.'], ['Pred potiskom se spusti samo za nekaj centimetrov in se takoj odrini.', 'Dip only a few centimetres, then drive straight up.']),
  c('diplean', 1, ['Prsi pokonci v počepu', 'Chest up in the dip'], m => m.dipLean, -20, 14, 10, '°', 'back', 'bottom', [1, 2], 'limit', ['V počepu ostaneš pokonci.', 'You stay upright in the dip.'], ['Med kratkim počepom naj bodo prsi visoko, teža na petah.', 'Keep your chest tall in the dip, weight on your heels.'], { safety: true }), lower(4)] };
press.variant = ms => ms.filter(m => m.dip > 16).length > ms.length / 2 ? pushPress : press;

const PU = [
  S('NASM exercise library: push-up', 'https://www.nasm.org/resource-center/exercise-library/push-up', 'Straight line from head to heels, lower until the elbows bend to about 90°.'),
  S('ACE exercise library: push-up', 'https://www.acefitness.org/resources/everyone/exercise-library/41/push-up/', 'Rigid torso, head in line with the spine, no sagging low back and no hiking hips.'),
  S('School fitness test criteria (Shrewsbury)', 'https://schools.shrewsburyma.gov/sherwood/test-for-upper-body-strength-and-endurance', 'Back straight from head to toe, 90° at the elbow.'), ACSM];
const pushup = { key: 'pushup', name: ['Skleca', 'Push-up'], first: 'down', load: 'body', signal: 'sh', pose: o => Math.abs(o.lean) > 48 && Math.abs(o.lean) < 112 && !(o.knee < 125), joint: 'elbow', minJoint: 30, minRom: 11, need: ['sh', 'hip', 'wr', 'el'], phases: [['spust', 'lower'], ['dno', 'bottom'], ['potisk', 'press'], ['zgoraj', 'top']], sources: PU,
  big: 'elbow', list: ['elbow', 'line', 'back', 'knee', 'fore', 'neck', 'height'],
  checks: [
    c('depth', 2.5, ['Globina', 'Depth'], m => m.elbowMin, 0, 95, 25, '°', 'arm', 'bottom', [0, 2], 'source', ['Spustiš se dovolj nizko.', 'You go low enough.'], ['Spusti se, dokler nista komolca pod pravim kotom. Lažje je z dlanmi na klopi.', 'Lower until your elbows reach a right angle. Hands on a bench makes it easier.'], { personal: true }),
    c('top', 1.5, ['Roke ravne zgoraj', 'Arms straight on top'], m => m.elbowMax, 155, 181, 20, '°', 'arm', 'top', [0], 'limit', ['Zgoraj se odrineš do konca.', 'You press all the way up.'], ['Zgoraj se odrini, dokler roke niso ravne.', 'Push the floor away until your arms are straight.']),
    c('sag', 2.5, ['Boki ne visijo', 'No sagging hips'], m => m.sag, -90, 13, 12, '°', 'back', 'all', [0, 1], 'limit', ['Telo je ravno kot deska.', 'Your body stays straight as a plank.'], ['Stisni zadnjico in trebuh, da boki ne padejo.', 'Squeeze your glutes and abs so your hips do not drop.'], { safety: true }),
    c('pike', 1.5, ['Boki niso previsoko', 'Hips not too high'], m => m.pike, -90, 20, 12, '°', 'back', 'all', [1], 'limit', ['Boki so na pravi višini.', 'Your hips are at the right height.'], ['Spusti boke v ravno črto med rameni in petami.', 'Bring your hips down into one line from shoulders to heels.']),
    c('legs', 1, ['Noge ravne', 'Legs straight'], m => m.kneeMin, 155, 181, 18, '°', 'leg', 'all', [1], 'limit', ['Noge so močne in ravne.', 'Your legs are strong and straight.'], ['Napni stegna, da kolena ostanejo ravna.', 'Tighten your thighs so your knees stay straight.']),
    c('neck', 1, ['Glava v liniji', 'Head in line'], m => m.neck, 128, 181, 20, '°', 'back', 'all', [0, 1], 'limit', ['Vrat je v podaljšku hrbta.', 'Your neck follows your back.'], ['Glej v tla malo pred dlani, ne spuščaj glave.', 'Look at the floor just ahead of your hands. Do not drop your head.']),
    c('fore', 1, ['Zapestje pod komolcem', 'Wrist under elbow'], m => m.foreLo, 0, 27, 15, '°', 'arm', 'bottom', [0], 'limit', ['Podlakti sta skoraj navpični.', 'Your forearms are nearly upright.'], ['Dlani postavi tako, da so zapestja spodaj pod komolci.', 'Place your hands so your wrists sit under your elbows at the bottom.']),
    lower(3)] };

const RO = [
  S('University of Sussex Sport: bent over barbell row', 'https://www.sussex.ac.uk/sport/documents/bent-over-barbell-row.pdf', 'Upper body at a 45° lean, held in the same position throughout.'),
  S('StrongLifts: Barbell row', 'https://stronglifts.com/barbell-row/', 'Pull until your elbows pass your torso. More than 15° of rise means the weight is too heavy.'),
  S('ACE exercise library: bent-over row', 'https://www.acefitness.org/resources/everyone/exercise-library/12/bent-over-row/', 'Slight bend in the knees, lower until the elbows are completely straight, back flat.'), ACSM];
const row = { key: 'row', name: ['Veslanje v predklonu', 'Bent-over row'], short: ['Veslanje', 'Bent row'], first: 'up', load: 'hands', signal: 'load', joint: 'elbow', minJoint: 25, minRom: 14, need: ['sh', 'hip', 'wr', 'el'], phases: [['začetek', 'set'], ['poteg', 'pull'], ['zgoraj', 'squeeze'], ['spust', 'lower']], sources: RO,
  big: 'elbow', list: ['elbow', 'lean', 'back', 'knee', 'fore', 'foot', 'height'],
  checks: [
    c('hinge', 2, ['Predklon', 'Hinge'], m => m.lean[0], 42, 97, 15, '°', 'back', 'bottom', [0, 1], 'source', ['Predklon je dovolj globok.', 'You are bent over enough.'], ['Nagni se bolj naprej iz bokov, vsaj do polovice proti tlom.', 'Hinge further forward from your hips, at least halfway to the floor.'], { safety: true }),
    c('steady', 2.5, ['Trup pri miru', 'Torso still'], m => m.leanRange, 0, 15, 12, '°', 'back', 'all', [0, 1], 'source', ['Trup miruje, delajo roke in hrbet.', 'Your torso stays still while your back works.'], ['Vzemi lažjo utež in ne pomagaj si z zibanjem trupa.', 'Take a lighter weight and do not swing your torso.'], { safety: true }),
    c('squeeze', 2, ['Komolec mimo trupa', 'Elbow past torso'], m => m.elBehind, 0, INF, 10, 'cm', 'arm', 'top', [1], 'source', ['Komolec potegneš za linijo trupa.', 'You pull your elbow past your torso.'], ['Komolec potegni proti stropu, dokler ne gre mimo trupa.', 'Drive your elbow to the ceiling until it passes your torso.'], { personal: true }),
    c('long', 1.5, ['Spodaj roke ravne', 'Arms long at the bottom'], m => m.elbowMax, 150, 181, 20, '°', 'arm', 'bottom', [2], 'limit', ['Roke spodaj povsem iztegneš.', 'You let your arms go fully long.'], ['Spodaj iztegni roke do konca, preden spet potegneš.', 'Let your arms go fully straight before you pull again.']),
    c('soft', 1, ['Mehka kolena', 'Soft knees'], m => m.knee[0], 122, 176, 15, '°', 'leg', 'bottom', [2], 'limit', ['Kolena so rahlo pokrčena.', 'Your knees are slightly bent.'], ['Kolena rahlo pokrči in jih pusti pri miru.', 'Bend your knees slightly and keep them there.']),
    c('legs', 1, ['Noge pri miru', 'Legs still'], m => m.kneeRange, 0, 15, 12, '°', 'leg', 'all', [0], 'limit', ['Z nogami si ne pomagaš.', 'You do not cheat with your legs.'], ['Ne odrivaj se z nogami. Vleče hrbet.', 'Do not push with your legs. Your back does the pulling.']),
    drift(20, [1]), lower(3)] };

const CU = [
  S('Nike: the perfect biceps curl', 'https://www.nike.com/a/good-form-the-perfect-bicep-curl', 'Elbows close to your sides, no swinging or rocking for momentum.'),
  S('Peloton: biceps curl', 'https://www.onepeloton.com/blog/biceps-curl', 'Lower slowly until the arms are fully extended, no swinging or jerking.'),
  S('ACE exercise library: seated biceps curl', 'https://www.acefitness.org/resources/everyone/exercise-library/44/seated-biceps-curl/', 'No arching the back and no moving the elbows forward.'), ACSM];
const curl = { key: 'curl', name: ['Biceps upogib', 'Biceps curl'], first: 'up', load: 'hands', signal: 'load', joint: 'elbow', minJoint: 45, minRom: 16, need: ['sh', 'hip', 'wr', 'el'], phases: [['začetek', 'set'], ['dvig', 'curl'], ['zgoraj', 'squeeze'], ['spust', 'lower']], sources: CU,
  big: 'elbow', list: ['elbow', 'lean', 'back', 'knee', 'upper', 'foot', 'height'],
  checks: [
    c('long', 2, ['Spodaj roke ravne', 'Arms long at the bottom'], m => m.elbowMax, 150, 181, 20, '°', 'arm', 'bottom', [1], 'limit', ['Spodaj roke povsem iztegneš.', 'You straighten your arms at the bottom.'], ['Spusti utež do konca, dokler roka ni ravna.', 'Lower the weight until your arm is straight.'], { personal: true }),
    c('top', 2, ['Visoko do ramen', 'All the way up'], m => m.elbowMin, 0, 65, 20, '°', 'arm', 'top', [0], 'limit', ['Utež dvigneš do ramen.', 'You bring the weight up to your shoulders.'], ['Dvigni utež čim bližje ramenu.', 'Bring the weight as close to your shoulder as you can.'], { personal: true }),
    c('elbow', 2, ['Komolec pri miru', 'Elbow still'], m => m.elShift, 0, 9, 8, 'cm', 'arm', 'up', [0, 2], 'limit', ['Komolec ostane ob telesu.', 'Your elbow stays by your side.'], ['Komolec prisloni k rebrom in ga tam pusti.', 'Keep your elbow against your ribs.']),
    c('swing', 2.5, ['Brez zibanja', 'No swinging'], m => m.leanRange, 0, 10, 10, '°', 'back', 'up', [0, 1], 'limit', ['Trup je pri miru.', 'Your torso stays still.'], ['Ne zibaj se. Če gre samo tako, vzemi lažjo utež.', 'Do not swing. If you have to, use a lighter weight.'], { safety: true }),
    c('arch', 1.5, ['Ne nagibaj se nazaj', 'No leaning back'], m => -m.leanMin, -90, 10, 8, '°', 'back', 'top', [1, 2], 'limit', ['Hrbet ostane pokonci.', 'Your back stays upright.'], ['Stisni trebuh in zadnjico, da se ne usločiš.', 'Tighten your abs and glutes so you do not arch.'], { safety: true }),
    c('legs', 1, ['Noge pri miru', 'Legs still'], m => m.kneeRange, 0, 12, 12, '°', 'leg', 'up', [0], 'limit', ['Z nogami si ne pomagaš.', 'You do not cheat with your legs.'], ['Kolena naj mirujejo, ne odrivaj se.', 'Keep your knees quiet, no bouncing.']),
    c('calm', 1, ['Miren dvig', 'Smooth lift'], m => m.up, 0.6, INF, 0.4, 's', 'load', 'up', [1, 3], 'limit', ['Dvigaš mirno, brez sunkov.', 'You lift smoothly, without jerking.'], ['Dvigaj mirno, brez sunka na začetku.', 'Lift smoothly, without a jerk at the start.']),
    lower(3)] };

const PL = [
  S('Topend Sports: USMC pull-up test procedure', 'https://www.topendsports.com/testing/tests/pull-up-pft.htm', 'Dead hang, arms extended, chin clears the bar, no excessive body motion.'),
  S('ACE exercise library: pull-ups', 'https://www.acefitness.org/resources/everyone/exercise-library/191/pull-ups/', 'Body vertical, avoid swinging, return until the arms are fully extended.'),
  S('StrongLifts: Pull-ups', 'https://stronglifts.com/pullups/', 'Hang with straight arms, pull until your chin passes the bar.'),
  S('NASM exercise library: pull-up', 'https://www.nasm.org/resource-center/exercise-library/pull-up', 'Full hang, chin clears the bar, lower with control.'), ACSM];
const pullup = { key: 'pullup', name: ['Zgib', 'Pull-up'], first: 'up', load: 'body', signal: 'sh', joint: 'elbow', minJoint: 40, minRom: 18, need: ['sh', 'hip', 'wr', 'el'], phases: [['vesa', 'hang'], ['poteg', 'pull'], ['zgoraj', 'top'], ['spust', 'lower']], sources: PL,
  big: 'elbow', list: ['elbow', 'lean', 'back', 'hip', 'knee', 'fore', 'height'],
  checks: [
    c('hang', 2, ['Spodaj roke ravne', 'Full hang'], m => m.elbowMax, 150, 181, 20, '°', 'arm', 'bottom', [0, 1, 2], 'limit', ['Začneš iz polne vese.', 'You start from a full hang.'], ['Spusti se, dokler roke niso ravne.', 'Lower yourself until your arms are straight.'], { personal: true }),
    c('chin', 2.5, ['Brada čez drog', 'Chin over the bar'], m => m.chin, 0, INF, 12, 'cm', 'arm', 'top', [0, 2, 3], 'source', ['Brada pride čez drog.', 'Your chin clears the bar.'], ['Potegni malo višje, da gre brada čez drog. Pomaga elastika.', 'Pull a little higher until your chin passes the bar. A band helps.']),
    c('bend', 1, ['Komolci do konca', 'Elbows all the way down'], m => m.elbowMin, 0, 78, 22, '°', 'arm', 'top', [1], 'limit', ['Komolce potegneš do konca.', 'You drive your elbows all the way down.'], ['Komolce vleci proti žepom.', 'Drive your elbows toward your pockets.']),
    c('swing', 2, ['Brez guganja', 'No swinging'], m => m.hipSway, 0, 16, 12, 'cm', 'back', 'all', [0, 1], 'limit', ['Telo visi mirno.', 'Your body hangs still.'], ['Pred vsakim zgibom se umiri. Ne guncaj se.', 'Settle before each rep. Do not swing.']),
    c('kiphip', 1.5, ['Boki pri miru', 'Hips still'], m => m.hipRange, 0, 28, 18, '°', 'back', 'up', [0], 'limit', ['Z boki si ne pomagaš.', 'You do not kick with your hips.'], ['Stisni zadnjico in ne brcaj z boki.', 'Squeeze your glutes and do not kick.']),
    c('kipknee', 1, ['Noge pri miru', 'Legs still'], m => m.kneeRange, 0, 30, 20, '°', 'leg', 'up', [0], 'limit', ['Noge so mirne.', 'Your legs stay quiet.'], ['Noge naj bodo mirne, brez brcanja.', 'Keep your legs quiet, no kicking.']),
    c('lean', 1, ['Telo navpično', 'Body upright'], m => m.leanMax - 0, -90, 32, 15, '°', 'back', 'top', [1], 'limit', ['Telo ostane skoraj navpično.', 'Your body stays nearly upright.'], ['Trup naj bo čim bolj navpično pod drogom.', 'Keep your torso under the bar.'], { safety: true }),
    lower(4)] };
pullup.checks.at(-2).get = m => Math.max(Math.abs(m.leanMax), Math.abs(m.leanMin));

const bodySquat = { ...squat, load: 'body', signal: 'sh' };
bodySquat.checks = squat.checks.map(k => k.id !== 'foot' ? k : { ...k, get: m => m.foot, hi: 14 });
// a weight held at the chest sits further forward than a bar on the back
const goblet = { ...squat, checks: squat.checks.map(k => k.id !== 'foot' ? k : { ...k, hi: 24, soft: 10 }) };
/** exercise id in js/data.js -> how to coach it */
export const COACH = { 'barbell-squat': squat, goblet, squat: bodySquat, deadlift, rdl, 'db-press': press, pushup, 'close-pushup': pushup, 'incline-pushup': pushup, 'db-row': row, 'bag-row': row, 'db-curl': curl, hammer: curl, 'bag-curl': curl, pullup, chinup: pullup };
export const COACHED = Object.keys(COACH);
export const VARIANTS = { pushpress: pushPress };
