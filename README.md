# LUMEN DRIFT

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Dropzdao/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Dropzdao/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game built for the [make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000) ($100 prize pool).

## The game

Pilot your light-skiff through a dark neon void. Harvest the glowing lumen
orbs, dodge the red void shards, and chain pickups into a combo multiplier
that pays for risk: an orb glowing gold sits close to a shard and is worth
more than twice a safe one, and a near miss feeds your combo too. Each wave
brings faster, more numerous shards. Three hearts, one skiff, no mercy.

- **Controls:** WASD / arrow keys or mouse to fly, P to pause, M to mute,
  R to restart instantly after game over.
- **Scoring:** orbs 100, hot orbs 250, near misses 50 — all multiplied by
  your combo (up to x5). Game over shows your final score, the wave you
  reached, and your best combo.
- **Original everything:** all art is drawn in code on a canvas, all sound
  and music is synthesized live with WebAudio. No assets, no network, no
  libraries — vanilla JavaScript only, playable offline from static files.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Deterministic scenes for screenshots: `?shot=start|play|surge|end&seed=1`
(see `shots.json` — each scene is a real render of the game's own code).

## Screenshots

Four real renders, in `screenshots/`: the title screen, mid-wave action,
a crowded wave-4 surge with a live x5 combo, and game over with the final
score. The first by name (`1-start.jpg`) is the cover.

## Layout

- `game/index.html` — the page and its canvas
- `game/src/config.js` — every tuning number in one place
- `game/src/random.js` — seeded randomness (deterministic screenshots)
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects and music
- `game/src/world.js` — the skiff, orbs, shards, waves, score and combo
- `game/src/render.js` — all canvas drawing, HUD, title and game-over screens
- `game/src/shots.js` — deterministic scenes (`?shot=start|play|surge|end`)
- `game/src/main.js` — the frame loop and state machine
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/`,
  writes `dossier.json`)
- `screenshots/` — four real renders of the game's own code

## License

MIT — see [LICENSE](LICENSE).
