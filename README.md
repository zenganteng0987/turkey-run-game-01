# Turkey Run — The Great Thanksgiving Escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/zenganteng0987/turkey-run-game-01/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/zenganteng0987/turkey-run-game-01/reward.svg)](https://make.fun/c/turkey-run-game-01)

A top-down stealth-escape game for the make.fun bounty **turkey-run-game-01**.
Thanksgiving is coming and you are the dinner: sneak the turkey past the farmer,
eat the corn, and reach the gate — first across the farmyard, then through the
kitchen, where the oven burns and the farmer throws carving knives.

## How to play

- **Move:** WASD or arrow keys, or click anywhere on the field to walk there.
- **Flap-dash:** Shift for a short burst of speed (watch the DASH pip).
- **Hide:** stand inside a haystack (farmyard) or under the kitchen table — the
  farmer's vision cone cannot spot you there.
- **Goal:** eat all 5 corn cobs to unlock the gate, then reach it. Lose all 3
  lives to the farmer's hands, his thrown knives, or the oven and you are caught
  for dinner.
- **Pause:** P · **Mute:** M · **Restart:** Space on the end screen.

The farmer patrols his waypoints, chases when he spots you, throws a carving
knife when you are far, and searches the last place he saw you when you slip
away. Score grows with corn eaten and distance run; the best score is kept in
your browser.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request, no library: plain static files under `game/`
(vanilla canvas + WebAudio sounds, all synthesized).

## Layout

- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library.
- `game/index.html` — the page; `game/src/main.js` — boot and the game loop.
- `game/src/config.js` — tuning numbers, palette, stages.
- `game/src/world.js` — rules, stages, score, lives.
- `game/src/turkey.js` — the player: steering, click-to-move, dash, hiding.
- `game/src/farmer.js` — patrol / chase / search AI and the vision cone.
- `game/src/hazards.js` — corn, oven, thrown knives, the exit gate.
- `game/src/render.js` — all the canvas drawing.
- `game/src/audio.js` — synthesized WebAudio sounds and the title tune.
- `game/src/input.js` — keyboard and pointer.
- `game/src/random.js` — seeded random for repeatable screenshot scenes.
- `game/src/shots.js` — the staged screenshot scenes (`?shot=title|play|kitchen|end`).
- `serve.ts` — a tiny static server for local play.
- `shots.json` — the four screenshots and their scene queries.

## License

MIT — see `LICENSE`.
