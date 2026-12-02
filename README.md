# Emberfall — the last skiff of Emberhold

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/nuannan13579/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/nuannan13579/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade shooter built for the make.fun
[best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).
Cinder wraiths rain from the ash sky to snuff Emberhold's heart-flame; you fly
the city's last Aegis skiff and hold the line, wave after wave.

## How it plays

- **Move** with arrow keys, WASD or the mouse; **fire** with Space or a held
  mouse button. One rule, learned in ten seconds: shoot what falls.
- **Graze for glory** — skimming a wraith or its ash pellets without being hit
  feeds a score multiplier up to x5. Playing safe pays little; the scoreboard
  rewards nerve. One hit and the multiplier resets.
- **Five wraith kinds**, each readable at a glance: sinking drifters, cinder
  darts that dive at you, weavers that zigzag and spit, splitters that burst
  into motes, and the bulwark bastion that anchors every third wave.
- **Power cores** drop from bulwarks: triple cannons, rapid fire, or an Aegis
  shield that eats one hit.
- Score across the top, wave at the left, lives in the corner, instant
  restart on game over. Every sound is synthesized live with WebAudio —
  the game ships no audio files and loads nothing from the network.

## Layout

- `game/` — the game itself, plain static files; open `game/index.html`.
- `game/src/` — one file per job: `main.js` (loop and screens), `world.js`
  (simulation), `waves.js` (spawn schedules), `sprites.js` (art), `hud.js`
  (interface and screens), `render.js` (frame painter), `audio.js`
  (synth sounds), `input.js`, `rng.js` (seeded randomness).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with `vendor/makefun-game.ts`.
- `screenshots/` — renders of the game itself, staged deterministically
  through the game's own `?shot=` scenes (see `shots.json`).

## Run it locally

```sh
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in
```

MIT licensed.
