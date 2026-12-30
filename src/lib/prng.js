// Générateur pseudo-aléatoire déterministe (Loi 5 : zéro Math.random)
export function mulberry32(seed = 120150) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededRange(seed, min, max) {
  const r = mulberry32(seed)();
  return min + r * (max - min);
}
