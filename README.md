# makefun-twin-scenes

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/MomodKASKUS/makefun-twin-scenes/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/MomodKASKUS/makefun-twin-scenes/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Double Take — Twin Postcards**: a spot-the-difference game with three hand-drawn procedural postcard scenes (Harbor Dawn, Night Market, Alpine Village). Each scene is shown twice side by side with exactly eight sneaky changes hidden in the copy — colours swapped, bits missing, an extra bird, a vanished cat. Click either panel to claim a difference (found ones are ringed on both sides), or drive the reticle with the keyboard (arrows/WASD + Enter, Tab swaps side, H for a hint). Remaining counter, progress dots, timer, score, misses and three hints per scene; finish fast for a time bonus. Plain static files, no network, no libraries — every picture is drawn with canvas paths at load.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Handing in (writes the dossier the judge reads):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
