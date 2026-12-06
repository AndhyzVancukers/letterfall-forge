// Letterfall Forge — tuning constants. One place for every number the game
// balances on, so a level or a speed change is a single edit here.
export const FIELD = { width: 960, height: 640 };
export const FLOOR_Y = 516; // a falling letter that passes this line becomes slag
export const TRAY_Y = 556; // top of the letter tray
export const TRAY_SLOTS = 7; // letters the tray holds at once
export const MIN_WORD = 3; // a forged word must be at least this long
export const START_LIVES = 3; // clogs the forge survives
export const SLAG_LIMIT = 5; // slag that clogs the forge and costs a life
export const WORDS_PER_LEVEL = 4; // forged words that raise the level
export const BASE_FALL_SPEED = 52; // pixels per second, level 1
export const FALL_SPEED_PER_LEVEL = 13; // extra fall speed each level
export const BASE_SPAWN_SECONDS = 1.15; // seconds between falling letters, level 1
export const SPAWN_FASTER_PER_LEVEL = 0.06; // seconds shaved off each level
export const MIN_SPAWN_SECONDS = 0.45;
export const GOLDEN_CHANCE = 0.07; // a falling letter that is golden
export const GOLDEN_BONUS = 50; // points for catching a golden letter
export const MAX_CHAIN = 5; // the chain multiplier never passes x5
export const BEST_KEY = 'letterfall-forge-best';
export const STEP = 1 / 60; // fixed world step, seconds
