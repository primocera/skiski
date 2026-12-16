# Ski game: plan

Written 2026-12-16. Working name: **Kicker Run** (to be decided, see the questions at the end).
Nothing is built yet. This file is the plan we agree on first.

## What it is

A 3D freestyle ski game. You ride **slopestyle courses** at sunset: kickers, rails, a half-pipe,
things to collect and things to avoid. Tricks score points, clean landings and combos multiply
them, and each course gives one to three stars.

## Decided

| Question | Answer |
| --- | --- |
| Kind of game | Slopestyle courses with levels and stars |
| First courses | 3: easy, medium, hard |
| On the courses | Kickers, rails and boxes, a half-pipe, things to collect, obstacles |
| Look | Low-poly at sunset: flat faces, gold-to-purple sky, white snow, a pink skier |
| Controls on a phone | Drag left and right to steer, tap to jump; in the air drag up or down to flip, sideways to spin; a Grab button |
| Where it runs | First in the browser (phone and PC) to build and test fast; **later a paid phone app** (App Store and Google Play) |
| Price | **3 EUR** (2.99), paid once, everything included |
| Rider | A **skier** first (two skis, switch riding); a **snowboarder** comes later as a second rider |
| Grabs | Hold Grab and drag a direction: mute, tail, japan, safety |
| Rails | **You hold the balance** with small drags left and right; very forgiving on the easy course |
| Language | English (more can come later) |
| Folder | `C:\Users\primo\ski-game`, its own git repository |
| Extras (sound, leaderboard, characters, replay) | Later. Higgsfield ideas below |

## From the web to a paid app

1. **Build it as a web game** (three.js). Every change can be tried on the phone straight away through a link (Vercel).
2. **Wrap the same code as an app** with Capacitor once it is fun. One code base for iPhone and Android.
3. **Sell it as a paid app.** What that needs:
   - Apple developer account: 99 USD a year. Google Play: 25 USD once.
   - App icon, screenshots and a short video for the store pages.
   - A privacy page (the game collects nothing, so it is short).
   - Apple and Google keep 15% of the price for small developers.
   - The free web version then becomes a short demo (one course), or it is taken down.

## How it is built

- **Vite + TypeScript + three.js** from npm (no CDN), so it can be packed into an app later.
- **Own simple physics**, not a physics engine: an arcade feel is easier to tune by hand, and rails and the half-pipe need special rules anyway. The physics and the scoring are plain functions with unit tests (vitest).
- **Courses are data** (one JSON file each): a centre line down the hill and the elements placed along it. A new course needs no new code.
- **Runs at 60 frames a second on a mid-range phone.** Low-poly models, one shadow-casting light, a small shadow map, sharing materials.

## The snow has to feel great

This is the heart of the game: riding should be satisfying on its own, before any trick.

- **Tracks in the snow.** Every ski cuts two grooves that stay behind you, deeper in a hard carve, with a ridge of pushed-up snow beside them. Done with a track map drawn as you ride and used by the snow's shader (dents and shading), so it costs little on a phone.
- **Spray.** Carving throws a fan of snow off the outside ski: more the harder and faster you turn, lit gold by the sun. Stopping sideways throws a big wall of it.
- **Powder.** Some fields have deep powder: the skier sinks to the knees, slows a little, and leaves a deep trench and a cloud behind.
- **Landings.** A burst of snow and a short puff cloud, a small camera shake and a buzz in your hand, bigger for bigger drops. A perfect landing gets a short slow-motion moment.
- **Crashes.** A tumble that throws snow, small snow chunks that roll down the hill, a body-shaped dent left behind.
- **Sparkle.** The snow glitters where the low sun hits it, and fine flakes hang in the air.
- **Feel of speed.** The camera widens and drops a little as you go faster; wind streaks at top speed.
- **Sound later:** the hiss of carving, the crunch of landings, the scrape of rails.

Step 1 already includes the tracks, the spray and the landing burst, because whether this feels good decides everything else.

## The gameplay

### Riding
- Speed builds up downhill and drops with drag and steering. Carving sprays snow.
- The edge of the course is soft: you slow down and get pushed back, you do not crash.

### Tricks
| Trick | How | Points (first guess, tuned later) |
| --- | --- | --- |
| Spins 180 to 1440 | Drag sideways in the air | 180 a half turn, more for bigger spins |
| Backflip, front flip, double | Drag up or down in the air | 600 a flip |
| Grabs | Hold Grab and drag a direction (mute, tail, japan, safety); let go before landing | 450 a second |
| Rails and boxes | Land on one and hold the balance yourself with small drags left and right | Points every metre |
| Half-pipe | Ride up the wall, trick in the air, land back on the wall | Same tricks, half-pipe bonus |
| Switch | Land backwards | x1.2 |

- **Landing:** perfect (x1.5 and a speed boost), clean, sketchy (no bonus), crash (the trick is lost and the run continues from the last checkpoint).
- **Combos:** tricks linked within a few seconds multiply each other. A crash breaks the combo.

### Courses
- **Easy, "Sunset Park":** small kickers, one straight box, collectibles along the line. Teaches the controls with short hints.
- **Medium:** medium and big kickers, rails, the first half-pipe.
- **Hard:** big kickers, long and kinked rails, a long half-pipe, obstacles in the line.
- Every course has **3 stars**: a score target, all collectibles, and no crash.
- The next course opens with 3 stars in total.
- Obstacles (trees, rocks, fences) mean a crash, back to the last checkpoint.

### Screens
Title, course select (stars and best score per course), the run (score, combo, hints), pause, results (score, stars, best tricks), settings (sensitivity, invert flip, quality for older phones). Best scores are saved on the device.

## Building steps

Each step ends with something you can try on the phone through the link.

1. **Riding feel:** a test hill, the skier, the camera, steering, jumping off one kicker, with the tracks, the spray and the landing burst. You judge whether it feels right before anything else is built.
2. **Tricks and scoring:** spins, flips, grabs, landing quality, combos, the HUD.
3. **Rails and boxes:** getting on, balance, getting off, points.
4. **Half-pipe.**
5. **Collectibles, obstacles and checkpoints.**
6. **The 3 courses, course select, results and stars.**
7. **Polish:** powder fields, crash chunks, sparkle, the look, speed on phones, settings.
8. **Later:** sound and music, the snowboarder, then the app (Capacitor) and the stores.

## What Higgsfield could do for the game

Higgsfield is connected to this Claude account. Each item costs credits, so I check the price before anything is generated.

- **3D models:** the skier, trees, rocks, rails and flags generated as 3D models (`generate_3d`) and brought into three.js. First check whether the output fits the low-poly look and is light enough for a phone; otherwise models are built by hand in code.
- **Sound effects:** snow, landings, grinds, crashes, collecting (its sound-effect library).
- **Music:** background tracks for the menu and the courses (`generate_audio`).
- **Pictures:** the app icon, the title-screen picture, store screenshots and textures (sky, mountains).
- **Video:** a trailer and short clips for TikTok and Instagram, and the store preview video.
- **Ads:** ad creatives for the launch (Marketing Studio).

## Open questions for you

1. **Name** of the game? ("Kicker Run" until then.)
