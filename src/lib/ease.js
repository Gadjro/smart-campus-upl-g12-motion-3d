// Bibliothèque d'accélération physique — Loi 1 (Zéro mouvement linéaire)
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const P = (t, t0, t1) => (t1 <= t0 ? (t >= t0 ? 1 : 0) : clamp((t - t0) / (t1 - t0)));

export const easeOutExpo = (x) => (x >= 1 ? 1 : x <= 0 ? 0 : 1 - 2 ** (-10 * x));
export const easeInExpo = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 2 ** (10 * x - 10));
export const easeOutCubic = (x) => 1 - (1 - clamp(x)) ** 3;
export const easeInCubic = (x) => clamp(x) ** 3;
export const easeInOutCubic = (x) => {
  const k = clamp(x);
  return k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
};
export const easeOutBack = (x, s = 1.45) => {
  const k = clamp(x);
  return 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2;
};
export const spring = (x) => {
  const k = clamp(x);
  return 1 - Math.exp(-6.5 * k) * Math.cos(9.5 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;
export const stagger = (t, t0, dur, i, gap = 0.1) => P(t, t0 + i * gap, t0 + i * gap + dur);
export const smoothPulse = (t, freq = 1, phase = 0) => 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * freq + phase);
export const beatProg = (t, beat) => (!beat ? 0 : P(t, beat.t0, beat.t1));
