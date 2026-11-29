// RNG ber-seed (mulberry32) supaya adegan screenshot selalu sama
// untuk seed yang sama, dan supaya dunia bisa diulang persis.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bilangan bulat acak dalam [min, max] dari rng. */
export function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Pilih satu elemen dari daftar dengan rng. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
