# pasang-reef-chart

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/AndhyzVancukers/pasang-reef-chart/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/AndhyzVancukers/pasang-reef-chart/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**PASANG — Chart the Drowned Reef.** The tide has drowned the reef chart,
and you are the hermit crab who redraws it. Scuttle through three coral
mazes at dusk — Karang Senja, Teluk Bulan and Arsip Pasang — gathering
three tide pearls to unseal the moon gate, while jelly sentries drift
the corridors and sting seconds off your run. The chart on the right
fills in as you explore; every run is timed against an honest par (the
best pearl route, computed before you start) and counted in steps,
stings and hints.

## Play it

Open `game/index.html` in a desktop browser, or serve `game/` with any
static server. No network, no build step, no dependencies.

- **WASD / arrow keys** — scuttle
- **Click a cell** — chart a course there (the crab pathfinds)
- **H** — hint trail to the next pearl (+3s)
- **P** — pause · **R** — restart reef · **M** — mute

Jellies hunt when they catch your scent and wander otherwise; a sting
costs 5 seconds and sends the jelly recoiling to far water. Finish a
reef under par for three stars; best times are kept per reef.

## How it is built

One file, one job:

- `game/src/maze.js` — seeded recursive-backtracker maze carving with
  braided loops, BFS distance fields, shortest paths, pearl placement
  in far corners, and the par-time route solver
- `game/src/render.js` — all drawing: dusk sea, coral walls on wet
  sand, the crab, jellies, pearls, moon gate, HUD and the filling chart
- `game/src/audio.js` — every sound synthesised with WebAudio
- `game/src/main.js` — game state, levels, input, jelly behaviour and
  the timed, counted run

`screenshots/` holds four real renders of the game: a run under way on
the first reef, the title, the second reef, and a finished chart.

## Hand-in

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and
writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
