// LUMEN DRIFT — deterministic randomness. Every spawn, drift and wobble in
// the game draws from one seeded generator, so a screenshot scene can be
// replayed exactly from its seed.
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A small helper object around one generator: ranges, integers, picks and
// angles, so the game code never touches Math.random directly.
export function makeRandom(seed) {
  const next = mulberry32(seed);
  return {
    next,
    // A fresh generator forked from this one, for a subsystem that wants
    // its own stream without disturbing the main sequence.
    fork(salt) {
      return makeRandom((seed ^ Math.imul(salt + 1, 2654435761)) >>> 0);
    },
    range(min, max) {
      return min + next() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    angle() {
      return next() * Math.PI * 2;
    },
    chance(p) {
      return next() < p;
    },
  };
}
