// Letterfall Forge — the forge itself: is a word real, what does it pay, and
// can the tray build anything at all (the autopilot's question).
import { FORGEABLE_WORDS, WORD_SET } from './words.js';
import { MAX_CHAIN, MIN_WORD } from './config.js';

/** True when `word` is a forgeable dictionary word (3 letters or more). */
export function isWord(word) {
  return word.length >= MIN_WORD && WORD_SET.has(word);
}

/**
 * The chain rule, the game's twist: a word that starts with the last letter
 * of the word before it keeps the chain alive and raises the multiplier by
 * one (capped at x5). A word that starts anywhere else breaks the chain.
 * Returns the new chain count.
 */
export function chainAfter(word, lastLetter, chain) {
  if (lastLetter !== null && word[0] === lastLetter) return Math.min(chain + 1, MAX_CHAIN);
  return 1;
}

/**
 * Points for forging `word` at `chain` (1 = no chain). A word pays its
 * length squared, times ten, times the chain multiplier (capped at x5):
 * long words pay far more than short ones, and chaining pays most of all.
 */
export function scoreForWord(word, chain) {
  const multiplier = Math.min(chain, MAX_CHAIN);
  return word.length * word.length * 10 * multiplier;
}

/** Can the multiset `letters` spell `word` (each tray letter used once)? */
export function canSpell(letters, word) {
  const pool = [...letters];
  for (const letter of word) {
    const at = pool.indexOf(letter);
    if (at === -1) return false;
    pool.splice(at, 1);
  }
  return true;
}

/**
 * The best word the tray can build right now: the word that would pay the
 * most if forged next (length squared times ten, doubled when it chains from
 * `lastLetter`), so a short chained word can beat a longer plain one. Null
 * when the tray holds no word at all. The screenshot autopilot plays
 * through this.
 */
export function findWordFromLetters(letters, lastLetter) {
  let best = null;
  for (const word of FORGEABLE_WORDS) {
    if (word.length > letters.length) continue;
    if (!canSpell(letters, word)) continue;
    const chains = lastLetter !== null && word[0] === lastLetter;
    const pays = word.length * word.length * 10 * (chains ? 2 : 1);
    if (best === null || pays > best.pays) best = { word, pays };
  }
  return best === null ? null : best.word;
}
