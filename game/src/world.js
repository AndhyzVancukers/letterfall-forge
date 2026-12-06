// Letterfall Forge — the world: falling letters, the tray, slag, lives, level
// and score. Pure state plus one fixed step; drawing and input live elsewhere.
import {
  BASE_FALL_SPEED, BASE_SPAWN_SECONDS, FALL_SPEED_PER_LEVEL, FIELD,
  FLOOR_Y, GOLDEN_BONUS, GOLDEN_CHANCE, MIN_SPAWN_SECONDS,
  MIN_WORD, SLAG_LIMIT, SPAWN_FASTER_PER_LEVEL, START_LIVES,
  TRAY_SLOTS, WORDS_PER_LEVEL,
} from './config.js';
import { drawLetter, drawSpawnX } from './letters.js';
import { chainAfter, findWordFromLetters, isWord, scoreForWord } from './forge.js';

export const EVENT_NONE = 0;
export const EVENT_CATCH = 1 << 0; // a letter landed in the tray
export const EVENT_GOLDEN = 1 << 1; // a golden letter was caught
export const EVENT_FORGE = 1 << 2; // a word was forged
export const EVENT_INVALID = 1 << 3; // the word was not a word
export const EVENT_CLOG = 1 << 4; // slag clogged the forge: a life lost
export const EVENT_LEVEL = 1 << 5; // the level rose
export const EVENT_OVER = 1 << 6; // the last life is gone

const TILE_HALF = 24;
const CLOG_PAUSE = 1.1; // seconds the world freezes after a clog
const MESSAGE_LIFE = 1.6; // seconds a feedback message stays up

let nextLetterId = 1;

/** A fresh world for `random` (a seeded () => [0, 1) function). */
export function createWorld(random) {
  const state = freshState();
  return {
    state,
    reset() {
      Object.assign(state, freshState());
    },
    step(dt, paused) {
      return stepWorld(state, random, dt, paused);
    },
    catchFalling(id) {
      return catchFalling(state, id);
    },
    catchByLetter(letter) {
      return catchByLetter(state, letter);
    },
    selectTray(index) {
      return selectTray(state, index);
    },
    typeLetter(letter) {
      return typeLetter(state, letter);
    },
    backspace() {
      if (state.word.length > 0) state.word.pop();
    },
    clearWord() {
      state.word.length = 0;
    },
    forge() {
      return forgeWord(state);
    },
    autoWord() {
      return findWordFromLetters(trayLetters(state), state.chainLetter);
    },
  };
}

function freshState() {
  return {
    falling: [], // { id, letter, x, y, speed, golden, wobble }
    tray: Array.from({ length: TRAY_SLOTS }, () => null), // letters or null
    word: [], // tray indexes, in the order the player picked them
    score: 0,
    chain: 1,
    chainLetter: null, // last letter of the last forged word
    bestChain: 0,
    lives: START_LIVES,
    slag: 0,
    level: 1,
    wordsForged: 0,
    longestWord: '',
    forgedWords: [], // newest first, for the game-over screen
    spawnIn: 0.6,
    clogIn: 0, // counts down while the world is frozen after a clog
    time: 0,
    messages: [], // { text, tone, life } floating feedback
    sparks: [], // { x, y, vx, vy, life, color } forge burst particles
    embers: [], // ambient rising embers, drawn behind the letters
    shake: 0, // screen shake left, seconds
  };
}

function trayLetters(state) {
  return state.tray.filter((letter) => letter !== null);
}

function trayIsFull(state) {
  return state.tray.every((letter) => letter !== null);
}

function addMessage(state, text, tone) {
  state.messages.push({ text, tone, life: MESSAGE_LIFE });
  if (state.messages.length > 4) state.messages.shift();
}

function burst(state, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 160;
    state.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.5 + Math.random() * 0.4,
      color,
    });
  }
}

function spawnLetter(state, random) {
  const golden = random() < GOLDEN_CHANCE;
  state.falling.push({
    id: nextLetterId,
    letter: drawLetter(random),
    x: drawSpawnX(random, FIELD.width, TILE_HALF + 8),
    y: -30,
    speed: BASE_FALL_SPEED + (state.level - 1) * FALL_SPEED_PER_LEVEL,
    golden,
    wobble: random() * Math.PI * 2,
  });
  nextLetterId += 1;
}

function stepWorld(state, random, dt, paused) {
  state.time += dt;
  let events = EVENT_NONE;

  // Ambient embers drift up whether the game runs or waits.
  if (state.embers.length < 26 && Math.random() < dt * 8) {
    state.embers.push({
      x: Math.random() * FIELD.width,
      y: FIELD.height + 6,
      vy: -(14 + Math.random() * 26),
      life: 6 + Math.random() * 4,
      size: 1 + Math.random() * 2,
    });
  }
  for (const ember of state.embers) {
    ember.y += ember.vy * dt;
    ember.life -= dt;
  }
  state.embers = state.embers.filter((e) => e.life > 0 && e.y > -10);

  // Sparks fade on their own clock.
  for (const spark of state.sparks) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vy += 260 * dt;
    spark.life -= dt;
  }
  state.sparks = state.sparks.filter((s) => s.life > 0);
  for (const message of state.messages) message.life -= dt;
  state.messages = state.messages.filter((m) => m.life > 0);
  if (state.shake > 0) state.shake -= dt;

  // While paused (title screen, game over) the rain still falls behind the
  // panel, but letters that reach the floor simply fade away: no slag, no
  // clog, no lives lost while nobody is playing.
  if (paused) {
    state.spawnIn -= dt;
    if (state.spawnIn <= 0) {
      spawnLetter(state, random);
      state.spawnIn = BASE_SPAWN_SECONDS * (0.9 + random() * 0.4);
    }
    for (const letter of state.falling) {
      letter.y += letter.speed * dt;
      letter.wobble += dt * 2;
      letter.x += Math.sin(letter.wobble) * 12 * dt;
    }
    state.falling = state.falling.filter((letter) => letter.y < FLOOR_Y + 60);
    return events;
  }
  if (state.clogIn > 0) {
    state.clogIn -= dt;
    return events;
  }

  // New letters rain in faster as the level rises.
  state.spawnIn -= dt;
  if (state.spawnIn <= 0) {
    spawnLetter(state, random);
    const gap = Math.max(
      MIN_SPAWN_SECONDS,
      BASE_SPAWN_SECONDS - (state.level - 1) * SPAWN_FASTER_PER_LEVEL,
    );
    state.spawnIn = gap * (0.75 + random() * 0.5);
  }

  // Falling letters drift down (and wobble a little, like hot air).
  for (const letter of state.falling) {
    letter.y += letter.speed * dt;
    letter.wobble += dt * 2;
    letter.x += Math.sin(letter.wobble) * 12 * dt;
  }

  // A letter that reaches the floor uncaught becomes slag.
  const kept = [];
  for (const letter of state.falling) {
    if (letter.y >= FLOOR_Y) {
      state.slag += 1;
      addMessage(state, 'SLAG! A letter hit the floor.', 'bad');
      if (state.slag >= SLAG_LIMIT) {
        state.lives -= 1;
        state.slag = 0;
        state.clogIn = CLOG_PAUSE;
        state.shake = 0.45;
        addMessage(state, state.lives > 0 ? 'FORGE CLOGGED! A life lost.' : 'FORGE CLOGGED!', 'bad');
        events |= EVENT_CLOG;
        if (state.lives <= 0) events |= EVENT_OVER;
      }
    } else {
      kept.push(letter);
    }
  }
  state.falling = kept;
  return events;
}

/** Catch falling letter `id` into the first empty tray slot. False when full. */
function catchFalling(state, id) {
  const at = state.falling.findIndex((letter) => letter.id === id);
  if (at === -1 || trayIsFull(state)) return false;
  const letter = state.falling[at];
  state.falling.splice(at, 1);
  const slot = state.tray.indexOf(null);
  state.tray[slot] = letter.letter;
  burst(state, letter.x, letter.y, letter.golden ? '#ffd34d' : '#7fd4ff', letter.golden ? 14 : 6);
  if (letter.golden) {
    state.score += GOLDEN_BONUS;
    state.slag = Math.max(0, state.slag - 1);
    addMessage(state, `GOLDEN! +${GOLDEN_BONUS} and one slag cleared.`, 'good');
    return 'golden';
  }
  return true;
}

/** Catch the lowest falling letter spelled `letter`. False when none falls. */
function catchByLetter(state, letter) {
  let best = null;
  for (const falling of state.falling) {
    if (falling.letter === letter && (best === null || falling.y > best.y)) best = falling;
  }
  if (best === null) return false;
  return catchFalling(state, best.id);
}

/** Pick (or unpick) tray slot `index` as the next letter of the word. */
function selectTray(state, index) {
  if (index < 0 || index >= TRAY_SLOTS || state.tray[index] === null) return false;
  const at = state.word.indexOf(index);
  if (at !== -1) {
    // Unpicking a letter also unpicks everything after it.
    state.word.length = at;
    return true;
  }
  if (state.word.length >= TRAY_SLOTS) return false;
  state.word.push(index);
  return true;
}

/**
 * Type a letter: first from the tray (it joins the word), else catch the
 * lowest falling one of that letter. False when neither has it.
 */
function typeLetter(state, letter) {
  for (let index = 0; index < TRAY_SLOTS; index += 1) {
    if (state.tray[index] === letter && !state.word.includes(index)) {
      state.word.push(index);
      return true;
    }
  }
  return catchByLetter(state, letter);
}

/** The word the player has picked, as a string. */
function pickedWord(state) {
  return state.word.map((index) => state.tray[index]).join('');
}

/** Forge the picked word: score it, eat its letters, and maybe raise the level. */
function forgeWord(state) {
  const word = pickedWord(state);
  if (word.length < MIN_WORD) {
    state.shake = 0.25;
    addMessage(state, `Too short — words need ${MIN_WORD} letters.`, 'bad');
    return { ok: false, word, reason: 'short' };
  }
  if (!isWord(word)) {
    state.shake = 0.25;
    addMessage(state, `"${word.toUpperCase()}" is not a word.`, 'bad');
    return { ok: false, word, reason: 'not-a-word' };
  }
  const chained = state.chainLetter !== null && word[0] === state.chainLetter;
  const chain = chainAfter(word, state.chainLetter, state.chain);
  const points = scoreForWord(word, chain);
  state.score += points;
  state.chain = chain;
  state.bestChain = Math.max(state.bestChain, chain);
  state.chainLetter = word[word.length - 1];
  state.wordsForged += 1;
  if (word.length > state.longestWord.length) state.longestWord = word;
  state.forgedWords.unshift(word);
  if (state.forgedWords.length > 6) state.forgedWords.pop();

  // The forged letters leave the tray; the rest slide left to close the gap.
  const used = new Set(state.word);
  state.tray = state.tray.filter((letter, index) => letter !== null && !used.has(index));
  while (state.tray.length < TRAY_SLOTS) state.tray.push(null);
  state.word.length = 0;

  burst(state, FIELD.width / 2, 470, '#ffb347', 10 + word.length * 4);
  addMessage(
    state,
    chained ? `CHAIN x${chain}! ${word.toUpperCase()} +${points}` : `${word.toUpperCase()} +${points}`,
    'good',
  );

  let leveled = false;
  if (state.wordsForged % WORDS_PER_LEVEL === 0) {
    state.level += 1;
    leveled = true;
    addMessage(state, `LEVEL ${state.level} — the rain falls faster!`, 'level');
  }
  return { ok: true, word, points, chain, leveled };
}
