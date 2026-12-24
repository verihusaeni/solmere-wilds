# Solmere Wilds — an open world adventure

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/verihusaeni/solmere-wilds/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/verihusaeni/solmere-wilds/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

A complete open world game in the browser, built from scratch with plain canvas and ES
modules — no engine, no assets, no network. You are Wren of Solmere, free to roam a
3600×2600 world: the harbour town of Port Solmere with its lighthouse and sailboats,
Whisperpine Forest, the Crystal Shrine, Mirror Lake, the Old Stone Bridge, a trapper's
camp, the snowy Frostpeak Shrine, the Amber Oasis and the Sunken Crown Ruins, all joined
by dirt roads and named on the map.

**Play it:** WASD or arrow keys move, Shift sprints, E rides a horse or the dune cart
(and talks to villagers), Space or a mouse click swings your sword, M opens the full
parchment map, P pauses. A golden route of animated dashes always points to your current
quest on screen, on the circular minimap and across the full map. Eight quests lead from
a letter for the miller to a final fight with the Stone Warden; along the way there are
coins on every road, shrine gems, moss slimes, pine wolves and dune scorpions, a
day–night cycle with fireflies and a sweeping lighthouse beam, and a victory screen —
then free roam. Every sound, from coin chimes to the plucked melody, is synthesised live
with WebAudio.

The code is split by job under `game/src/`: `config.js` holds the landmarks, roads and
quests, `world.js` generates the biomes, town, creatures and villagers with no DOM in it,
`render.js` pre-paints the ground and draws the world in depth order, `hud.js` draws the
minimap, quest panel and maps, `input.js` and `audio.js` handle devices, and `shots.js`
stages the deterministic `?shot=` scenes the screenshots were taken from.

## Run it

```sh
node serve.ts          # serves game/ on http://localhost:8080
# or hand the entry in (Node 22):
MAKEFUN_OUTPUT_DIR=out node main.ts   # copies game/ + screenshots/ and writes out/dossier.json
```

---
<sub>Entered on [make.fun](https://make.fun/?ref=veri-husaeni&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
