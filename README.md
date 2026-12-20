# makefun-best-flight-game-20261219-1200

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/eleanor-alt/makefun-best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/eleanor-alt/makefun-best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Coral Reef Run** is a chase-view flight game over a late-afternoon coral reef. You pilot a little red-winged prop plane through eight golden rings strung between palm islands, managing throttle, bank and pitch against stall speed, fuel burn and airframe damage, then bring her home to the island runway: land gently with at least five rings threaded to win, or end up in the reef. The HUD carries lit instruments — airspeed and altitude tapes, a compass strip, an attitude ball, throttle/fuel/damage gauges — and the whole game is plain canvas with synthesised WebAudio sound, no libraries and no network requests.

## Run it

```sh
cd game && python3 -m http.server 8080   # then open http://localhost:8080
# hand-in (writes dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Steer with arrow keys or the mouse, throttle with W/S or the mouse wheel, Space to take off and fly again. Deterministic screenshot scenes live at `?shot=title`, `?shot=flight`, `?shot=ring` and `?shot=landing`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=mfztwn6d&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
