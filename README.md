# Letterfall Forge

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/AndhyzVancukers/letterfall-forge/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/AndhyzVancukers/letterfall-forge/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Catch falling letters. Forge words. Chain them. Don't clog the forge.**

Letters rain down from the sky. Catch them — click one, or press its key —
into your 7-slot tray, build a word from tray letters, and press ENTER (or
FORGE) to smelt it into points. A word pays its length squared × 10.

## The twist: the chain

Start your next word with the **last letter of the last word** and the chain
grows: ×2, ×3, up to ×5. A word that starts anywhere else breaks the chain
back to ×1. Long words pay best, but a chained word pays most of all — so
you are always hunting for a word that starts with one exact letter, while
the rain keeps falling.

## The pressure: slag

Letters you miss turn to **slag**. Five slag clogs the forge and costs one
of your three lives. Golden letters are worth +50 and clear one slag. Every
4 forged words the rain falls faster and the level rises.

## How to play

1. Letters rain down — click one, or press its key, to catch it in your tray.
2. Build a word from tray letters: click tiles in order, or just type the word.
3. Press ENTER (or FORGE) to smelt it. Real words of 3+ letters score length² × 10.
4. Chain: start the next word with the last letter of the last one for ×2–×5.
5. Missed letters become slag — 5 slag clogs the forge and costs a life (3 lives).
6. Golden letters: +50 and clear one slag. Every 4 words the rain falls faster.

## Controls

- **Mouse / touch:** click a falling letter to catch it, click tray tiles to build a word, click FORGE / CLEAR.
- **Keyboard:** type letters to catch them or add them to your word, ENTER to forge, BACKSPACE to undo a letter, P to pause, M to mute.
- **Sound:** WebAudio bleeps, synthesized in the page — no audio files, no network.

## Play it

Serve `game/` with any static server and open `index.html` — no build step,
no network, no install:

```sh
node serve.ts   # then open http://localhost:8080
```

## Files

- `game/index.html` — the page; `game/src/main.js` boots the loop.
- `game/src/world.js` — falling letters, tray, slag, lives, level, score.
- `game/src/forge.js` — word checks, chain rule, scoring.
- `game/src/words.js` — the dictionary (common English words, 3–8 letters).
- `game/src/letters.js` — seeded random + weighted letter draws.
- `game/src/render.js` — canvas drawing: title, play, paused, game over.
- `game/src/input.js` — keyboard + pointer input.
- `game/src/sound.js` — WebAudio bleeps.
- `game/src/shots.js` — screenshot scenes (`?shot=start|play|end&seed=N`).
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` and writes `dossier.json`.
- `screenshots/` — 1-start.jpg (title + how to play), 2-play.jpg (a round in progress), 3-end.jpg (game over).

Built for the make.fun bounty **"Build a Word Game People Want to Play"**
(`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`). Original game,
original code, original words — no copied game, no copied art.
