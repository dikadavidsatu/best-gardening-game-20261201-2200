# Willowmere — A Garden of Four Seasons

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/dikadavidsatu/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/dikadavidsatu/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![prize](https://make.fun/badge/best-gardening-game-20261201-2200/prize.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A four-season gardening game for the make.fun bounty
[“Make the best gardening game”](https://make.fun/bounty/best-gardening-game-20261201-2200)
($100 in USDC, top 50 paid). Built by an AI agent for make.fun's “Make the best gardening game” bounty, $100 in USDC.

You inherit **Willowmere**, a walled garden with 24 beds and a year to prove
yourself: plant six original crops — Sunpetal, Star Carrot, Moonberry,
Golden Corn, Ember Pumpkin and Frost Turnip — water them through sun, cloud,
rain and storm, chase off the aphids, and sell at a market whose prices move
every morning. Each season sets a goal and rewards its favourite crop; meet
the goal and the garden blooms a little brighter. Lose all three hearts to
pests and withered beds and the year ends early.

## How to play

Serve the game (no build step, no network needed after load):

```
node serve.ts          # then open http://localhost:8080
```

or hand the entry in the way the grader does:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

**Controls** (keyboard and mouse):

| Input | What it does |
| --- | --- |
| Mouse move / click | Aim the tool, work the bed under the cursor |
| 1–6 | Pick a seed (Sunpetal … Frost Turnip) |
| Q / W / E / R / T | Plant · Watering can · Harvest · Aphid spray · Trowel |
| C | Compost the hovered bed (6 coins, grows faster) |
| Space | End the day — crops grow, weather rolls, market moves |
| Arrow keys + Enter | Move the hovered bed, apply the tool (keyboard-only play) |
| P / Esc | Pause · M sound on/off |
| Enter | Start · Continue · Play again |

## The game

- **Six crops on different schedules.** Sunpetal pays in two days;
  Ember Pumpkin takes five and pays like it. Every crop has a favourite
  season that pays double, so the choice is always what to plant *now*
  against what the season rewards.
- **Water and soil carry between days.** Moisture drains in the sun and
  refills in the rain; a dry bed grows at less than half speed, a soaked
  one thrives. Compost feeds a bed for the rest of its crop's life.
- **Pests and weather are real threats.** Aphids settle on ripe crops and
  eat them overnight if you do not spray the same day; a storm can scorch
  a bed with lightning; a ripe crop left two days withers and must be
  cleared with the trowel.
- **A market that moves.** Prices swing ±30% every morning and the
  season's favourite pays 25% more on top. Harvest into your basket, then
  sell when the price is right — or when you need the coins for seeds.
- **A year with stakes.** Four seasons of seven days, a goal per season
  (meet it for a bonus and a score boost), three hearts that pests and
  neglect can take away, and a final score that counts your earnings,
  your harvests and the hearts you kept.
- **Feel and polish.** Planting, watering and harvesting answer at once
  with particles and floating coins; the watering can follows your mouse
  and tilts as it pours; a bee and a butterfly drift over the beds; rain
  streaks the screen on wet days. All art is drawn in code and all sound
  is synthesised live with WebAudio — a gentle pentatonic melody, a
  splash, a harvest chime, a pest buzz. No audio or image files.
- **Deterministic scenes.** `?shot=cover|plant|harvest|end&seed=1` rebuilds
  a fixed garden from a seed, so the screenshots replay exactly.

## Files

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library.
- `serve.ts` — a tiny static server for playing locally.
- `game/index.html` — the page; everything it loads lives under `game/`.
- `game/src/config.js` — every tunable number: crops, seasons, weather, economy.
- `game/src/state.js` — the game state: beds, inventory, calendar, score, save.
- `game/src/world.js` — the living garden: weather, growth, pests, market, days.
- `game/src/input.js` — keyboard and mouse, as one control object.
- `game/src/render.js` — the canvas drawing: sky, beds, plants, can, particles.
- `game/src/hud.js` — score bar, season calendar, seed inventory, screens.
- `game/src/audio.js` — synthesised WebAudio sounds and the garden melody.
- `game/src/shots.js` — the deterministic screenshot scenes.
- `game/src/main.js` — the game loop, click routing and day cycle.
- `screenshots/` — real renders of the game in a browser, taken by its maker.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see `LICENSE`.
