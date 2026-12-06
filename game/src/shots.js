// Letterfall Forge — the screenshot scenes behind ?shot=start|play|end.
// Each one plays the real rules forward from a fresh world for a fixed time,
// steered by a simple autopilot (catch letters, forge the best word the tray
// can build), so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/**
 * One autopilot move: if the tray can build a word, forge it; otherwise
 * catch the lowest falling letter that has dropped a little way already, so
 * the field keeps letters visibly falling instead of vanishing at the top.
 * Returns true when it did something.
 */
function autopilot(world) {
  const state = world.state;
  if (state.word.length > 0) return false; // the tray word is built by hand below
  const word = world.autoWord();
  if (word !== null) {
    // Pick the tray letters of the word, in order, then forge.
    const pool = state.tray.map((letter, index) => ({ letter, index })).filter((t) => t.letter !== null);
    for (const letter of word) {
      const tile = pool.find((t) => t.letter === letter);
      if (!tile) return false;
      world.selectTray(tile.index);
      pool.splice(pool.indexOf(tile), 1);
    }
    world.forge();
    return true;
  }
  // No word yet: catch the lowest falling letter that is past the top of the
  // field (a human-paced catch, about three a second at most).
  let best = null;
  for (const falling of state.falling) {
    if (falling.y < 120) continue;
    if (best === null || falling.y > best.y) best = falling;
  }
  if (best === null) return false;
  world.catchFalling(best.id);
  return true;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    // Title: let a little rain fall behind the panel, then stop.
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  // The autopilot acts about once every two seconds, like a human player, so
  // letters stay visible mid-field instead of being snatched as soon as they
  // drop — and a few reach the floor, as they do in a real game.
  const ACT_EVERY = 120;
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  // The end scene is a game that was played well and then lost: forge words
  // for a while first, then stop catching and let the slag take the forge.
  const goodSeconds = name === 'end' ? 30 : limit;
  let over = false;
  let tick = 0;
  for (let index = 0; index < limit / STEP; index += 1) {
    tick += 1;
    if (tick % ACT_EVERY === 0 && index < goodSeconds / STEP) autopilot(world);
    if (world.step(STEP, false) & EVENT_OVER) {
      over = true;
      break;
    }
  }
  // The play scene should show a word mid-build: catch two letters and pick
  // them, so the tray and the word line are visibly in use.
  if (!over && name === 'play') {
    const state = world.state;
    state.word.length = 0;
    let picked = 0;
    for (let index = 0; index < state.tray.length && picked < 2; index += 1) {
      if (state.tray[index] !== null) {
        world.selectTray(index);
        picked += 1;
      }
    }
  }
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: over ? world.state.score : 0 };
}
