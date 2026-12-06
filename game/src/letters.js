// Letterfall Forge — randomness and letter draws. A tiny seeded generator
// (mulberry32) so a screenshot seed replays the same rain, and a weighted
// letter bag shaped like English so vowels and common consonants fall often
// and rare letters (J, Q, X, Z) feel like a lucky catch.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// English letter frequency, percent-ish weights; the bag is built from these.
const LETTER_WEIGHTS = {
  e: 12.0, t: 9.1, a: 8.2, o: 7.5, i: 7.0, n: 6.7, s: 6.3, h: 6.1, r: 6.0,
  d: 4.3, l: 4.0, u: 2.8, c: 2.8, m: 2.4, w: 2.4, f: 2.2, g: 2.0, y: 2.0,
  p: 1.9, b: 1.5, v: 1.0, k: 0.8, j: 0.15, x: 0.15, q: 0.1, z: 0.07,
};

const LETTER_BAG = [];
for (const [letter, weight] of Object.entries(LETTER_WEIGHTS)) {
  const count = Math.max(1, Math.round(weight * 10));
  for (let i = 0; i < count; i += 1) LETTER_BAG.push(letter);
}

/** Draw one letter from the weighted bag using `random()`. */
export function drawLetter(random) {
  return LETTER_BAG[Math.floor(random() * LETTER_BAG.length)];
}

/** A random x inside the field, keeping a tile's half-width from the edges. */
export function drawSpawnX(random, fieldWidth, tileHalf) {
  return tileHalf + random() * (fieldWidth - tileHalf * 2);
}
