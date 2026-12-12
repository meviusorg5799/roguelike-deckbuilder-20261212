# TIDELEDGER — a salvage deckbuilder on a flooded clockwork harbour

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/meviusorg5799/roguelike-deckbuilder-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/meviusorg5799/roguelike-deckbuilder-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

You are the **tide-clerk**, the last bookkeeper of a harbour the sea took
back. The harbour automata still stamp, toll and dredge — and they collect
debts in blood. Duel them with **ledger-cards**, chart a branching course
through three flooded acts, and sink **THE HARBOUR HEART**, the clockwork
boss whose two phases end every run one way or the other.

![Mid-combat: fanned hand, energy counter, enemy intents](screenshots/1-cover.jpg)

## The run

- **12 floors, 3 acts** — a branching harbour chart of battles, elites,
  rests, shops and events, ending at the boss. Your path stays highlighted;
  the next rooms pulse.
- **28 distinct cards** in three synergy families:
  - **Ink** marks amplify every hit (+Ink damage); *The Audit* cashes a
    mark in for 4× its stacks, *Final Ledger* cashes in the whole board.
  - **Ballast** is Block that fights back — *Drop Anchor* deals damage
    equal to your Block, *Iron Tide* stops Block expiring.
  - **Undertow** draw/discard cycling, plus a **Tide meter** that rises
    every turn and empowers Tide cards: stall early, flood late.
- **Readable intents** — every automaton shows its next move above its head
  (⚔ Attack 10, 🛡 Defend, ⬆ Strength, ☠ Weaken, ✚ Summon). Block the big
  hit, punish the buff turn.
- **Draft and build** — 1-of-3 card rewards after every battle, gold,
  a salvage-exchange shop (cards, relic, potion, card removal), rest sites
  to heal / upgrade (+) / remove, and story events with real trade-offs.
- **10 relics, 4 potions, 13 enemy types** (2 elites, a summoning ghost, a
  two-phase boss), status effects — Weak, Vulnerable, and **Rust**, poison
  for machines.
- Seeded runs (seed shown in the top bar), deck viewer, pause/help,
  win/lose screens with full run stats, generated WebAudio sound with mute,
  floating damage numbers and turn banners. No network, no assets, no
  dependencies — plain HTML/CSS/ES modules.

## Controls

| Input | Action |
|---|---|
| Click a card / keys `1`–`5` | Play that card |
| Click an enemy / `Tab` | Choose target |
| `E` / `Space` / END TURN | End turn |
| `D` | Deck viewer |
| `M` | Mute |
| `Esc` | Pause / close overlay |

## Play / build

```sh
python3 -m http.server -d game 8080   # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in bundle + dossier.json
```

Screenshot staging is deterministic: `game/index.html?shot=cover|map|reward|boss&seed=20261212`.

## Layout

```
game/index.html      page shell
game/src/main.js     run flow: title → chart → combat → reward/shop/rest/event → boss
game/src/cards.js    the 28-card pool, rarities, upgrades, synergies
game/src/enemies.js  13 automata, intent patterns, elites, two-phase boss
game/src/combat.js   turn engine: energy, piles, Ink/Ballast/Undertow, Tide, statuses
game/src/map-gen.js  12-floor branching chart across 3 acts
game/src/relics.js   10 relics + 4 potions
game/src/render.js   every screen as HTML (arena, fanned hand, chart, panels)
game/src/input.js    mouse delegation + keyboard
game/src/audio.js    WebAudio synth (no audio files)
game/src/state.js    seeded RNG + run state
game/src/style.css   deep-navy / coral / brass / cream look
main.ts              copies game/ + screenshots/ to the output dir, writes dossier.json
vendor/              make.fun dossier library (vendored unchanged)
screenshots/         4 staged 1280×720 renders (first is the cover)
```

## License

MIT — see [LICENSE](LICENSE).
