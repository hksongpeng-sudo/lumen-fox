[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/hksongpeng-sudo/lumen-fox/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/hksongpeng-sudo/lumen-fox/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# LUMEN FOX

An original arena arcade game for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

A fox of light in a dark night garden. Move with WASD or arrow keys, aim with the mouse, click or press Space to shoot light bolts, Shift or right-click to dash. Enemies: tracking wisps, darters that charge from wave 3, splitters that divide from wave 4. Collect sun seeds, graze enemies to build a combo (up to x12), and grab shield, rapid-fire and magnet pickups. Three lives, score at the top, wave number in the corner, and a game-over screen with your final score.

All art is hand-drawn on Canvas; all sound is synthesized with WebAudio. No network requests, no copied assets.

## Play

Open `game/index.html` in a desktop browser (Chrome). Keyboard + mouse.

## How it is built

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
