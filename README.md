# Floodlight Derby

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/shenxianlaodie/floodlight-derby/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/shenxianlaodie/floodlight-derby/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

An original top-down 2D soccer game, built for the make.fun
"Make the best soccer game" bounty.

## The game

A derby under floodlights: **Ember United** (you, red, attacking right)
against **Harbor City** (blue), seven a side, the whole marked pitch on one
screen — four floodlight towers throwing beams over the grass, tifo
banners and flag rows in the stands, ad boards top and bottom. Two minutes
on the clock. Passing (with the open lane drawn for you), pressing markers
on the men closing you down, tackles, sprinting on a stamina bar, charged
shots with a power meter and aim arrow, keepers who dive and parry, posts,
corners, throw-ins — and a crowd that goes up with confetti when the ball
crosses the line. The match ends at full time.

A broadcast HUD tracks the game as it really happens: a scoreboard with a
momentum bar that swings on chances, tackles, saves and goals; live match
stats (possession, shots and on target, passes, tackles, saves); a
commentary ticker calling every big moment; and a form rating on the ball
carrier that rises with goals, tackles and saves. Every number is counted
from play — nothing is decoration.

- **Move** — WASD / arrow keys (you drive the ringed player)
- **Pass / tackle** — Z (or left click); aim passes and shots with the mouse
- **Shoot** — hold X to charge the power meter, release to strike
- **Sprint** — SHIFT, drains stamina; tired legs slow down
- **Pause** — P · **Restart** — R · **Mute** — M

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only — `game/index.html` opens in desktop Chrome with no
network request.
