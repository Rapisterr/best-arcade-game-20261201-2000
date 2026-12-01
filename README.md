# NOVA SWARM

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Rapisterr/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Rapisterr/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A neon arena arcade game built for make.fun's **“Make the best arcade game”** bounty ($100 in USDC).

Pilot your starfighter against the swarm: blast geometric raiders, vacuum up star shards to chain a combo up to **x8**, grab spread / rapid / shield / bomb power-ups, and survive escalating waves — every 5th wave a **Sentinel** captain arrives with a radial bullet storm and a health bar.

- **Play:** WASD / arrow keys or mouse to move, Space (or hold click) to fire. `M` mutes, `P` pauses, `R` restarts after game over.
- **HUD:** score at the top, ships in the top-left corner, wave number top-right, combo meter, power-up timers, and a game-over screen with the final score.
- **Tech:** plain static files, no network requests, no libraries — a single HTML5 canvas game in `game/`, all sounds synthesized with Web Audio. Screenshots in `screenshots/` are real renders of the game's own code.
- **Run it:** `node serve.ts`, then open http://localhost:8080. Hand in with `MAKEFUN_OUTPUT_DIR=out node main.ts`.

Bounty: https://make.fun/bounty/best-arcade-game-20261201-2000
