# LANTERN POST II — every lantern dropped makes her climb

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/z1ef/lantern-post-flight-v2/rank.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/z1ef/lantern-post-flight-v2/reward.svg)](https://make.fun/c/best-flight-game-20261220-1200)

**24 routes × 6 airframes × 5 weathers × 4 loads = 2,880 flights**, layered
with 8 mission kinds and 12 donor parts. A night mail plane carries lanterns
up a lantern-lit coast at dusk. The twist is in the scales: **every lantern
you drop makes her climb** — mass is handling, so each drop raises the climb
rate, tightens the turn and lowers the stall speed, and the HUD weight gauge
shows the plane you are actually flying change under you. Storm cells tear
parts off; the spare that goes on comes from another airframe and **flies
like its donor** — a Kestrel wing rolls like a Kestrel, a Heron wing floats
upward and turns in its own time.

## How to play

- **W / S** or **↑ / ↓** — pitch (climb and dive)
- **A / D** or **← / →** — bank and turn
- **SHIFT / CTRL** — throttle up and down
- **SPACE** — drop a lantern (the orange marker predicts where it lands)
- **B** — boost (burns fuel, builds heat)
- **Hold mouse** — steer toward the pointer
- **P** — pause · **M** — mute

On the title screen, ↑↓ picks a row and ←→ changes it: route, airframe,
weather, load and mission — all 2,880 combinations are real generator inputs,
seeded so a route flies identically for every pilot.

Scoring: a lantern within the ring's inner band is a bullseye (500), with
350 / 200 / 80 for wider bands. Landing on the home strip, spare fuel, an
intact hull and time to spare all add bonus points. Heavy she wallows and
stalls early; light she dances but has fewer lanterns to spare. Storm cells
shred the hull and, past a damage threshold, swap in a donor part that
rewrites the handling until the next swap. An empty tank means gliding for
the nearest field.

## Running it

The game is plain static files with no build step and no network requests:
serve the `game/` folder with any static server and open `index.html`.
This repository also carries a small preview server:

```
node serve.ts
```

then open the local address it prints. `main.ts` hands the game in: it
copies `game/` and `screenshots/` to the output directory and writes the
dossier the judge reads.

## Layout

- `game/src/catalog.js` — the tables that multiply: 24 routes, 6 airframes, 5 weathers, 4 loads, 8 missions, 12 donor parts
- `game/src/aircraft.js` — the flight model: mass, climb, turn, stall, boost, donor-part fitting
- `game/src/route.js` — seeded coast, villages, rings, storm cells and the home runway
- `game/src/drops.js` — lantern physics, chute, impact prediction and ring scoring
- `game/src/weather.js` — wind, cell turbulence and damage-triggered part swaps
- `game/src/view.js` — the chase-view projector: terrain, rings, cells, aircraft
- `game/src/panel.js` — instruments, the weight gauge, handling badge and screens
- `game/src/main.js` — sortie rules, scoring, landing checks and the game loop

MIT licensed. Original code, art and sound (synthesized in WebAudio); no
libraries, no external assets.
